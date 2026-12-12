// Query and body schemas for the API. A failed parse becomes 422 validation_failed, with one
// message per field.
import { z } from "zod";
import { ASSET_TYPES, PRIORITIES, WORK_ORDER_STATUSES } from "../db/schema";
import { ApiError } from "./errors";

const optionalText = z
  .string()
  .trim()
  .max(100)
  .transform((v) => v || undefined)
  .optional();

export const WorkOrderQuery = z.object({
  status: z.enum(WORK_ORDER_STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  siteId: optionalText,
  assetType: z.enum(ASSET_TYPES).optional(),
  q: optionalText,
  overdue: z.enum(["true", "false"]).optional(),
  sort: z.enum(["id", "title", "status", "priority", "createdAt", "dueAt"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export type WorkOrderQuery = z.infer<typeof WorkOrderQuery>;

export const AssetQuery = z.object({
  siteId: optionalText,
  type: z.enum(ASSET_TYPES).optional(),
});
export type AssetQuery = z.infer<typeof AssetQuery>;

export const MaintenancePlanQuery = z.object({
  siteId: optionalText,
  assetType: z.enum(ASSET_TYPES).optional(),
  assetId: optionalText,
  dueBefore: z.iso.datetime({ offset: true }).optional(),
  overdue: z.enum(["true", "false"]).optional(),
});
export type MaintenancePlanQuery = z.infer<typeof MaintenancePlanQuery>;

export const SignInBody = z.object({ userId: z.string().trim().min(1).max(100) });

function toDetails(error: z.ZodError): Record<string, string> {
  const details: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path.join(".") || "body";
    details[field] ??= issue.message;
  }
  return details;
}

export function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ApiError(
      422,
      "validation_failed",
      "Some fields are not valid.",
      toDetails(result.error),
    );
  }
  return result.data;
}

export function parseQuery<T extends z.ZodType>(schema: T, request: Request): z.infer<T> {
  return parse(schema, Object.fromEntries(new URL(request.url).searchParams));
}

export async function parseJson<T extends z.ZodType>(
  schema: T,
  request: Request,
): Promise<z.infer<T>> {
  const body = await request.json().catch(() => {
    throw new ApiError(422, "validation_failed", "The body must be JSON.", {
      body: "Invalid JSON.",
    });
  });
  return parse(schema, body);
}
