// Data access behind /api/v1. Every query is scoped to one tenant. Route handlers call these;
// pages never do: they go through the API (lib/api/client.ts).
import { and, asc, count, desc, eq, ilike, lt, lte, ne, or, type SQL, sql } from "drizzle-orm";
import type { Db } from "../db";
import {
  assets,
  maintenancePlans,
  sites,
  technicians,
  tenants,
  users,
  workOrders,
} from "../db/schema";
import { notFound } from "./errors";
import type {
  AssetDetail,
  AssetSummary,
  MaintenancePlanItem,
  Page,
  SiteSummary,
  TenantSettings,
  UserSummary,
  WorkOrderItem,
} from "./types";
import type { AssetQuery, MaintenancePlanQuery, WorkOrderQuery } from "./validation";

export async function getTenantSettings(db: Db, tenantId: string): Promise<TenantSettings> {
  const [row] = await db.select().from(tenants).where(eq(tenants.id, tenantId));
  if (!row) throw notFound("Tenant");
  return {
    id: row.id,
    name: row.name,
    branding: row.branding,
    features: row.features,
    labels: row.labels,
  };
}

export async function listUsers(db: Db, tenantId: string): Promise<UserSummary[]> {
  return db
    .select({ id: users.id, name: users.name, role: users.role, siteId: users.siteId })
    .from(users)
    .where(eq(users.tenantId, tenantId))
    .orderBy(asc(users.name));
}

export async function listSites(db: Db, tenantId: string, now: Date): Promise<SiteSummary[]> {
  const siteRows = await db
    .select()
    .from(sites)
    .where(eq(sites.tenantId, tenantId))
    .orderBy(asc(sites.name));

  const assetCounts = await db
    .select({ siteId: assets.siteId, n: count() })
    .from(assets)
    .where(eq(assets.tenantId, tenantId))
    .groupBy(assets.siteId);

  const orderCounts = await db
    .select({
      siteId: assets.siteId,
      open: sql<number>`count(*) filter (where ${workOrders.status} = 'open')`.mapWith(Number),
      inProgress: sql<number>`count(*) filter (where ${workOrders.status} = 'in_progress')`.mapWith(
        Number,
      ),
      overdue:
        sql<number>`count(*) filter (where ${workOrders.status} <> 'done' and ${lt(workOrders.dueAt, now)})`.mapWith(
          Number,
        ),
    })
    .from(workOrders)
    .innerJoin(assets, eq(workOrders.assetId, assets.id))
    .where(eq(workOrders.tenantId, tenantId))
    .groupBy(assets.siteId);

  const planCounts = await db
    .select({ siteId: assets.siteId, n: count() })
    .from(maintenancePlans)
    .innerJoin(assets, eq(maintenancePlans.assetId, assets.id))
    .where(and(eq(maintenancePlans.tenantId, tenantId), lt(maintenancePlans.nextDueAt, now)))
    .groupBy(assets.siteId);

  return siteRows.map((site) => {
    const orders = orderCounts.find((r) => r.siteId === site.id);
    return {
      id: site.id,
      name: site.name,
      city: site.city,
      assetCount: assetCounts.find((r) => r.siteId === site.id)?.n ?? 0,
      openWorkOrders: orders?.open ?? 0,
      inProgressWorkOrders: orders?.inProgress ?? 0,
      overdueWorkOrders: orders?.overdue ?? 0,
      overduePlans: planCounts.find((r) => r.siteId === site.id)?.n ?? 0,
    };
  });
}

const assetColumns = {
  id: assets.id,
  siteId: assets.siteId,
  siteName: sites.name,
  name: assets.name,
  type: assets.type,
  serialNumber: assets.serialNumber,
  odometerKm: assets.odometerKm,
};

export async function listAssets(
  db: Db,
  tenantId: string,
  query: AssetQuery,
): Promise<AssetSummary[]> {
  const filters: SQL[] = [eq(assets.tenantId, tenantId)];
  if (query.siteId) filters.push(eq(assets.siteId, query.siteId));
  if (query.type) filters.push(eq(assets.type, query.type));
  return db
    .select(assetColumns)
    .from(assets)
    .innerJoin(sites, eq(assets.siteId, sites.id))
    .where(and(...filters))
    .orderBy(asc(assets.name));
}

export async function getAsset(
  db: Db,
  tenantId: string,
  id: string,
  now: Date,
): Promise<AssetDetail> {
  const [asset] = await db
    .select(assetColumns)
    .from(assets)
    .innerJoin(sites, eq(assets.siteId, sites.id))
    .where(and(eq(assets.tenantId, tenantId), eq(assets.id, id)));
  if (!asset) throw notFound("Asset");
  const plans = await listMaintenancePlans(db, tenantId, { assetId: id }, now);
  const orders = await listWorkOrders(
    db,
    tenantId,
    { sort: "createdAt", order: "desc", page: 1, pageSize: 100 },
    now,
    id,
  );
  return { ...asset, maintenancePlans: plans, workOrders: orders.items };
}

export async function listMaintenancePlans(
  db: Db,
  tenantId: string,
  query: MaintenancePlanQuery,
  now: Date,
): Promise<MaintenancePlanItem[]> {
  const filters: SQL[] = [eq(maintenancePlans.tenantId, tenantId)];
  if (query.siteId) filters.push(eq(assets.siteId, query.siteId));
  if (query.assetType) filters.push(eq(assets.type, query.assetType));
  if (query.assetId) filters.push(eq(maintenancePlans.assetId, query.assetId));
  if (query.dueBefore) filters.push(lte(maintenancePlans.nextDueAt, new Date(query.dueBefore)));
  if (query.overdue === "true") filters.push(lt(maintenancePlans.nextDueAt, now));

  const rows = await db
    .select({
      id: maintenancePlans.id,
      assetId: maintenancePlans.assetId,
      assetName: assets.name,
      assetType: assets.type,
      siteId: assets.siteId,
      siteName: sites.name,
      task: maintenancePlans.task,
      intervalDays: maintenancePlans.intervalDays,
      lastDoneAt: maintenancePlans.lastDoneAt,
      nextDueAt: maintenancePlans.nextDueAt,
    })
    .from(maintenancePlans)
    .innerJoin(assets, eq(maintenancePlans.assetId, assets.id))
    .innerJoin(sites, eq(assets.siteId, sites.id))
    .where(and(...filters))
    .orderBy(asc(maintenancePlans.nextDueAt), asc(maintenancePlans.id));

  return rows.map((row) => ({
    ...row,
    lastDoneAt: row.lastDoneAt.toISOString(),
    nextDueAt: row.nextDueAt.toISOString(),
    overdue: row.nextDueAt < now,
  }));
}

const priorityRank = sql`case ${workOrders.priority} when 'low' then 1 when 'medium' then 2 when 'high' then 3 when 'urgent' then 4 end`;
const statusRank = sql`case ${workOrders.status} when 'open' then 1 when 'in_progress' then 2 when 'done' then 3 end`;

const sortColumns = {
  id: workOrders.id,
  title: workOrders.title,
  status: statusRank,
  priority: priorityRank,
  createdAt: workOrders.createdAt,
  dueAt: workOrders.dueAt,
};

export async function listWorkOrders(
  db: Db,
  tenantId: string,
  query: WorkOrderQuery,
  now: Date,
  assetId?: string,
): Promise<Page<WorkOrderItem>> {
  const filters: SQL[] = [eq(workOrders.tenantId, tenantId)];
  if (assetId) filters.push(eq(workOrders.assetId, assetId));
  if (query.status) filters.push(eq(workOrders.status, query.status));
  if (query.priority) filters.push(eq(workOrders.priority, query.priority));
  if (query.siteId) filters.push(eq(assets.siteId, query.siteId));
  if (query.assetType) filters.push(eq(assets.type, query.assetType));
  if (query.overdue === "true") {
    filters.push(ne(workOrders.status, "done"), lt(workOrders.dueAt, now));
  }
  if (query.q) {
    const term = `%${query.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const match = or(
      ilike(workOrders.title, term),
      ilike(workOrders.id, term),
      ilike(assets.name, term),
    );
    if (match) filters.push(match);
  }
  const where = and(...filters);
  const direction = query.order === "desc" ? desc : asc;

  const [totalRow] = await db
    .select({ n: count() })
    .from(workOrders)
    .innerJoin(assets, eq(workOrders.assetId, assets.id))
    .where(where);

  const rows = await db
    .select({
      id: workOrders.id,
      title: workOrders.title,
      status: workOrders.status,
      priority: workOrders.priority,
      assetId: workOrders.assetId,
      assetName: assets.name,
      assetType: assets.type,
      siteId: assets.siteId,
      siteName: sites.name,
      assignedTechName: technicians.name,
      createdAt: workOrders.createdAt,
      dueAt: workOrders.dueAt,
      closedAt: workOrders.closedAt,
    })
    .from(workOrders)
    .innerJoin(assets, eq(workOrders.assetId, assets.id))
    .innerJoin(sites, eq(assets.siteId, sites.id))
    .leftJoin(technicians, eq(workOrders.assignedTechId, technicians.id))
    .where(where)
    .orderBy(direction(sortColumns[query.sort]), asc(workOrders.id))
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize);

  return {
    items: rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
      dueAt: row.dueAt.toISOString(),
      closedAt: row.closedAt?.toISOString() ?? null,
      overdue: row.status !== "done" && row.dueAt < now,
    })),
    total: totalRow?.n ?? 0,
    page: query.page,
    pageSize: query.pageSize,
  };
}
