import { ApiError, handle } from "@/lib/api/errors";
import type { Session, UserSummary } from "@/lib/api/types";
import { parseJson, SignInBody } from "@/lib/api/validation";
import { defaultTenantId, endSession, findUser, getCurrentUser, startSession } from "@/lib/auth";
import type { User } from "@/lib/db/schema";

function summary(user: User): UserSummary {
  return { id: user.id, name: user.name, role: user.role, siteId: user.siteId };
}

export const GET = handle(async () => {
  const user = await getCurrentUser();
  const body: Session = { user: user ? summary(user) : null };
  return Response.json(body);
});

/** Demo sign-in: pick one of the seeded users. */
export const POST = handle(async (request: Request) => {
  const { userId } = await parseJson(SignInBody, request);
  const user = await findUser(userId);
  if (!user || user.tenantId !== defaultTenantId()) {
    throw new ApiError(422, "validation_failed", "Pick one of the listed users.", {
      userId: "Unknown user.",
    });
  }
  await startSession(user.id);
  const body: Session = { user: summary(user) };
  return Response.json(body);
});

export const DELETE = handle(async () => {
  await endSession();
  return new Response(null, { status: 204 });
});
