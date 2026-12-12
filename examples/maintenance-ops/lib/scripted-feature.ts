// The scripted demo's "built" feature: the weekly preventive maintenance view. The simulated build
// writes no code, so the page is already in the app behind this switch. Off unless DEMO_SCRIPTED=1:
//   - Mock mode (the preview the "Try it" link opens): on, as built for the latest fix round.
//   - Production: on when the flags file turns on the merged request for this user, through the same
//     isRequestEnabled(userId, reqId) check the build agent wraps around real code.
import "server-only";
import { isRequestEnabled } from "@totalmod/flags";
import { and, desc, eq, inArray } from "drizzle-orm";
import { cookies } from "next/headers";
import { defaultTenantId, findUser } from "./auth";
import { getDb } from "./db";
import { totalmodRequests } from "./db/schema";
import { getMode, isScriptedDemo } from "./mode";
import { weeklySpec } from "./scripted-answers";

/** Set by the preview route from the fix-round number in the try-it link's path. */
export const ROUND_COOKIE = "demo_round";

export interface WeeklyViewFeature {
  /** Fix rounds behind this build. From round 1 on, overdue plans sort by most days overdue. */
  round: number;
}

export function parseRound(value: string | undefined): number {
  const round = Number(value);
  return Number.isInteger(round) && round >= 0 && round <= 100 ? round : 0;
}

export async function weeklyViewFeature(user: { id: string }): Promise<WeeklyViewFeature | null> {
  if (!isScriptedDemo()) return null;
  if (getMode() === "mock") {
    return { round: parseRound((await cookies()).get(ROUND_COOKIE)?.value) };
  }
  // The latest merged weekly-view request in the tenant; the flags file decides who sees it.
  const db = await getDb();
  const rows = await db
    .select({ id: totalmodRequests.id, data: totalmodRequests.data })
    .from(totalmodRequests)
    .where(
      and(
        inArray(totalmodRequests.status, ["merged", "ga"]),
        eq(totalmodRequests.tenantId, await tenantOf(user.id)),
      ),
    )
    .orderBy(desc(totalmodRequests.createdAt));
  const built = rows.find((row) => row.data.spec?.title === weeklySpec.spec.title);
  if (!built || !(await isRequestEnabled(user.id, built.id))) return null;
  return { round: built.data.iteration };
}

async function tenantOf(userId: string): Promise<string> {
  return (await findUser(userId))?.tenantId ?? defaultTenantId();
}
