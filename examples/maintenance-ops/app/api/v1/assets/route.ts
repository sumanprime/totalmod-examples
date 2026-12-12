import { requireUser } from "@/lib/api/context";
import { handle } from "@/lib/api/errors";
import { listAssets } from "@/lib/api/services";
import { AssetQuery, parseQuery } from "@/lib/api/validation";

export const GET = handle(async (request: Request) => {
  const { db, user } = await requireUser();
  const query = parseQuery(AssetQuery, request);
  return Response.json({ items: await listAssets(db, user.tenantId, query) });
});
