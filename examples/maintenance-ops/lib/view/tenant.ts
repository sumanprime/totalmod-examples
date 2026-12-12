import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { apiGet } from "../api/client";
import type { Session, TenantSettings } from "../api/types";

/** Tenant settings and the session, fetched once per request. */
export const getTenant = cache(() => apiGet<TenantSettings>("/tenant"));
export const getSession = cache(() => apiGet<Session>("/session"));

/** For pages that need a signed-in user: sends everyone else to the sign-in picker. */
export async function requireSignedIn() {
  const { user } = await getSession();
  if (!user) redirect("/signin");
  return user;
}
