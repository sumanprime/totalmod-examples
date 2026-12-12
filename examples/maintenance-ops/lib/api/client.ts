// The UI's only way to data: server components call /api/v1 over HTTP with the caller's cookies.
import "server-only";
import { headers } from "next/headers";
import type { ErrorBody } from "./errors";

export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    readonly body: ErrorBody | null,
  ) {
    super(body?.error.message ?? `API request failed with ${status}.`);
    this.name = "ApiClientError";
  }
}

async function baseUrl(): Promise<string> {
  if (process.env.API_BASE_URL) return process.env.API_BASE_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "127.0.0.1:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function apiGet<T>(
  path: string,
  params?: Record<string, string | undefined>,
): Promise<T> {
  const url = new URL(`/api/v1${path}`, await baseUrl());
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value) url.searchParams.set(key, value);
  }
  const response = await fetch(url, {
    headers: { cookie: (await headers()).get("cookie") ?? "", accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new ApiClientError(
      response.status,
      (await response.json().catch(() => null)) as ErrorBody | null,
    );
  }
  return (await response.json()) as T;
}
