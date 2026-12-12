import { requireUser } from "@/lib/api/context";
import { handle } from "@/lib/api/errors";
import { listMaintenancePlans } from "@/lib/api/services";
import { MaintenancePlanQuery, parseQuery } from "@/lib/api/validation";

/** The preventive schedule, soonest due first. */
export const GET = handle(async (request: Request) => {
  const { db, user, now } = await requireUser();
  const query = parseQuery(MaintenancePlanQuery, request);
  return Response.json({ items: await listMaintenancePlans(db, user.tenantId, query, now) });
});
