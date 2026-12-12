import { handle } from "@/lib/api/errors";
import { getTenantSettings } from "@/lib/api/services";
import { defaultTenantId, getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

/** Branding, feature flags and picklist labels for the caller's tenant. Public: the sign-in page needs it. */
export const GET = handle(async () => {
  const user = await getCurrentUser();
  const db = await getDb();
  return Response.json(await getTenantSettings(db, user?.tenantId ?? defaultTenantId()));
});
