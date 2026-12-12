import { requireUser } from "@/lib/api/context";
import { handle } from "@/lib/api/errors";
import { listWorkOrders } from "@/lib/api/services";
import { parseQuery, WorkOrderQuery } from "@/lib/api/validation";

/** Filterable, sortable, paged work orders. */
export const GET = handle(async (request: Request) => {
  const { db, user, now } = await requireUser();
  const query = parseQuery(WorkOrderQuery, request);
  return Response.json(await listWorkOrders(db, user.tenantId, query, now));
});
