// Who is calling, and for which tenant. Used by every /api/v1 route.
import { getCurrentUser } from "../auth";
import { type Db, getDb } from "../db";
import type { TenantFeatures, User } from "../db/schema";
import { featureDisabled, unauthenticated } from "./errors";
import { getTenantSettings } from "./services";
import type { TenantSettings } from "./types";

export interface ApiContext {
  db: Db;
  user: User;
  tenant: TenantSettings;
  now: Date;
}

export async function requireUser(): Promise<ApiContext> {
  const user = await getCurrentUser();
  if (!user) throw unauthenticated();
  const db = await getDb();
  return { db, user, tenant: await getTenantSettings(db, user.tenantId), now: new Date() };
}

/** The API half of a feature flag: the UI hides the feature, and this refuses the call. */
export function requireFeature(tenant: TenantSettings, feature: keyof TenantFeatures): void {
  if (!tenant.features[feature]) throw featureDisabled(feature);
}
