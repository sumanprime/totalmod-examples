// The whole data model, fields for all three demos included. totalmod declines specs that touch
// migrations, so a demo must never need a new table or column. Columns are snake_case in
// Postgres (see `casing` in drizzle.config.ts and lib/db/index.ts). Every table has tenant_id.
import type { RequestRecord } from "@totalmod/core";
import {
  type AnyPgColumn,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const ASSET_TYPES = ["vehicle", "hvac", "elevator", "generator"] as const;
export const WORK_ORDER_STATUSES = ["open", "in_progress", "done"] as const;
export const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export const USER_ROLES = ["facility_manager", "technician", "admin"] as const;

export type AssetType = (typeof ASSET_TYPES)[number];
export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type UserRole = (typeof USER_ROLES)[number];

/** Feature switches per tenant. The UI hides a feature that is off, and the API refuses it. */
export interface TenantFeatures {
  sitesOverview: boolean;
}

export interface TenantBranding {
  productName: string;
  /** Short text mark shown in place of a logo image. */
  logoText: string;
  logoUrl: string | null;
  primaryColor: string;
  accentColor: string;
}

/** Display labels for every picklist value, so wording is per tenant, not in the frontend. */
export interface TenantLabels {
  assetType: Record<AssetType, string>;
  workOrderStatus: Record<WorkOrderStatus, string>;
  priority: Record<Priority, string>;
  userRole: Record<UserRole, string>;
}

const ts = () => timestamp({ withTimezone: true });

export const tenants = pgTable("tenants", {
  id: text().primaryKey(),
  /** Equal to id: kept so that every table, this one included, has tenant_id. */
  tenantId: text().notNull(),
  name: text().notNull(),
  branding: jsonb().$type<TenantBranding>().notNull(),
  features: jsonb().$type<TenantFeatures>().notNull(),
  labels: jsonb().$type<TenantLabels>().notNull(),
});

export const sites = pgTable(
  "sites",
  {
    id: text().primaryKey(),
    tenantId: text()
      .notNull()
      .references(() => tenants.id),
    name: text().notNull(),
    city: text().notNull(),
  },
  (t) => [index("sites_tenant").on(t.tenantId)],
);

export const assets = pgTable(
  "assets",
  {
    id: text().primaryKey(),
    tenantId: text()
      .notNull()
      .references(() => tenants.id),
    siteId: text()
      .notNull()
      .references(() => sites.id),
    name: text().notNull(),
    type: text().$type<AssetType>().notNull(),
    serialNumber: text().notNull(),
    /** Vehicles only. */
    odometerKm: integer(),
  },
  (t) => [index("assets_tenant_site").on(t.tenantId, t.siteId)],
);

export const maintenancePlans = pgTable(
  "maintenance_plans",
  {
    id: text().primaryKey(),
    tenantId: text()
      .notNull()
      .references(() => tenants.id),
    assetId: text()
      .notNull()
      .references(() => assets.id),
    task: text().notNull(),
    intervalDays: integer().notNull(),
    lastDoneAt: ts().notNull(),
    nextDueAt: ts().notNull(),
  },
  (t) => [index("maintenance_plans_tenant_due").on(t.tenantId, t.nextDueAt)],
);

export const technicians = pgTable(
  "technicians",
  {
    id: text().primaryKey(),
    tenantId: text()
      .notNull()
      .references(() => tenants.id),
    name: text().notNull(),
    /** Personal contact details: no API route returns these. */
    email: text().notNull(),
    phone: text().notNull(),
    siteId: text()
      .notNull()
      .references(() => sites.id),
  },
  (t) => [index("technicians_tenant").on(t.tenantId)],
);

export const workOrders = pgTable(
  "work_orders",
  {
    id: text().primaryKey(),
    tenantId: text()
      .notNull()
      .references(() => tenants.id),
    assetId: text()
      .notNull()
      .references(() => assets.id),
    title: text().notNull(),
    status: text().$type<WorkOrderStatus>().notNull(),
    priority: text().$type<Priority>().notNull(),
    assignedTechId: text().references((): AnyPgColumn => technicians.id),
    createdAt: ts().notNull(),
    dueAt: ts().notNull(),
    closedAt: ts(),
  },
  (t) => [
    index("work_orders_tenant_status").on(t.tenantId, t.status),
    index("work_orders_asset").on(t.assetId),
  ],
);

export const users = pgTable(
  "users",
  {
    id: text().primaryKey(),
    tenantId: text()
      .notNull()
      .references(() => tenants.id),
    name: text().notNull(),
    role: text().$type<UserRole>().notNull(),
    siteId: text().references(() => sites.id),
  },
  (t) => [index("users_tenant").on(t.tenantId)],
);

/** Feature requests, raw text included. This is the only place the requester's words live. */
export const totalmodRequests = pgTable(
  "totalmod_requests",
  {
    id: text().primaryKey(),
    tenantId: text().notNull(),
    userId: text().notNull(),
    status: text().notNull(),
    data: jsonb().$type<RequestRecord>().notNull(),
    createdAt: ts().notNull(),
  },
  (t) => [index("totalmod_requests_user_created").on(t.userId, t.createdAt)],
);

export type Tenant = typeof tenants.$inferSelect;
export type Site = typeof sites.$inferSelect;
export type Asset = typeof assets.$inferSelect;
export type MaintenancePlan = typeof maintenancePlans.$inferSelect;
export type Technician = typeof technicians.$inferSelect;
export type WorkOrder = typeof workOrders.$inferSelect;
export type User = typeof users.$inferSelect;
