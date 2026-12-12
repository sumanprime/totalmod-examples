// One error shape for every API route: { error: { code, message, details } }.
// 422 validation_failed carries details as { field: message }.

export type ErrorCode =
  | "unauthenticated"
  | "forbidden"
  | "feature_disabled"
  | "not_found"
  | "validation_failed"
  | "internal_error";

export interface ErrorBody {
  error: { code: ErrorCode; message: string; details: Record<string, string> | null };
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly details: Record<string, string> | null = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const unauthenticated = () => new ApiError(401, "unauthenticated", "Sign in first.");
export const notFound = (what: string) => new ApiError(404, "not_found", `${what} was not found.`);
export const featureDisabled = (feature: string) =>
  new ApiError(403, "feature_disabled", `The ${feature} feature is turned off for this tenant.`, {
    feature,
  });

export function errorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    const body: ErrorBody = {
      error: { code: error.code, message: error.message, details: error.details },
    };
    return Response.json(body, { status: error.status });
  }
  console.error(error);
  const body: ErrorBody = {
    error: { code: "internal_error", message: "Something went wrong.", details: null },
  };
  return Response.json(body, { status: 500 });
}

/** Wraps a route handler so that any thrown error becomes the shared error shape. */
export function handle<Args extends unknown[]>(
  fn: (...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return async (...args) => {
    try {
      return await fn(...args);
    } catch (error) {
      return errorResponse(error);
    }
  };
}
