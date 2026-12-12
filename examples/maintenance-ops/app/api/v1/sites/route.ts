import { requireFeature, requireUser } from "@/lib/api/context";
import { handle } from "@/lib/api/errors";
import { listSites } from "@/lib/api/services";

/** Sites with open, in-progress and overdue counts. Behind the sitesOverview feature. */
export const GET = handle(async () => {
  const { db, user, tenant, now } = await requireUser();
  requireFeature(tenant, "sitesOverview");
  return Response.json({ items: await listSites(db, user.tenantId, now) });
});
