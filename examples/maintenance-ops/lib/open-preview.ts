// Opens a preview deployment as the requester: verifies the signed link from the widget and signs
// in as the seeded user with the same role. In mock mode the database is in-memory PGlite, so no
// real user record is involved.
import { verifyPreviewToken } from "@totalmod/core";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { defaultTenantId, startSession } from "./auth";
import { getDb } from "./db";
import { users } from "./db/schema";
import { getMode } from "./mode";
import { ROUND_COOKIE } from "./scripted-feature";

const MESSAGES = {
  expired: "This preview link has expired. Open the latest one from the request panel in the app.",
  "bad-signature": "This preview link is not valid.",
  malformed: "This preview link is not valid.",
};

/** `round` is the fix round the link was built for (the scripted demo puts it in the path). */
export async function openPreview(request: Request, round = 0): Promise<Response> {
  if (getMode() !== "mock") return new Response("Not found.", { status: 404 });

  const token = new URL(request.url).searchParams.get("token") ?? "";
  const result = verifyPreviewToken(token, process.env.TOTALMOD_PREVIEW_SECRET ?? "");
  if (!result.ok) {
    return new Response(MESSAGES[result.error], {
      status: 401,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const db = await getDb();
  const tenantId = defaultTenantId();
  const role = result.payload.role ?? "facility_manager";
  const [match] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.tenantId, tenantId), eq(users.role, role as never)));
  const [fallback] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.tenantId, tenantId));
  const user = match ?? fallback;
  if (!user) return new Response("No mock users are seeded.", { status: 500 });
  await startSession(user.id);
  (await cookies()).set(ROUND_COOKIE, String(round), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  redirect("/work-orders");
}
