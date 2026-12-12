import { requireUser } from "@/lib/api/context";
import { handle } from "@/lib/api/errors";
import { getAsset } from "@/lib/api/services";

/** One asset with its maintenance plan and work order history. */
export const GET = handle(
  async (_request: Request, { params }: RouteContext<"/api/v1/assets/[id]">) => {
    const { db, user, now } = await requireUser();
    return Response.json(await getAsset(db, user.tenantId, (await params).id, now));
  },
);
