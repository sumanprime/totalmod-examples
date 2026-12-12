import { handle } from "@/lib/api/errors";
import { listUsers } from "@/lib/api/services";
import { defaultTenantId } from "@/lib/auth";
import { getDb } from "@/lib/db";

/** The demo users the sign-in picker offers. */
export const GET = handle(async () => {
  const db = await getDb();
  return Response.json({ items: await listUsers(db, defaultTenantId()) });
});
