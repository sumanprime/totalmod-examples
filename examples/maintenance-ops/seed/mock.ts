// Mock data for local runs and preview deployments (TOTALMOD_MODE=mock). Northwind Facilities and
// everyone in it are fictional. Values come from a fixed-seed PRNG, and dates are relative to
// today, so every preview gets the same data and a recording never looks stale. Some preventive
// tasks on vehicles are always overdue, so demo 1 has red rows to show.
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type { AssetType, Priority, WorkOrderStatus } from "../lib/db/schema.ts";
import * as schema from "../lib/db/schema.ts";

export const TENANT_ID = "northwind";
const DAY = 24 * 60 * 60 * 1000;

export const mockUsers = [
  { id: "user-fm", name: "Maya Chen", role: "facility_manager", siteId: null },
  { id: "user-tech", name: "Tomas Reyes", role: "technician", siteId: "site-riverside" },
  { id: "user-admin", name: "Priya Nair", role: "admin", siteId: null },
] as const;

const sites = [
  { id: "site-riverside", name: "Riverside Depot", city: "Lakeport" },
  { id: "site-north", name: "North Campus", city: "Millbrook" },
  { id: "site-harbor", name: "Harbor Yard", city: "Bayview" },
];

const technicianNames = [
  "Tomas Reyes",
  "Hana Kowalski",
  "Dev Patel",
  "Ines Moreau",
  "Kofi Mensah",
  "Lena Fischer",
  "Omar Haddad",
  "Rosa Lindqvist",
];

const assetNames: Record<AssetType, string[]> = {
  vehicle: [
    "Service van 01",
    "Service van 02",
    "Service van 03",
    "Service van 04",
    "Box truck 01",
    "Box truck 02",
    "Pickup 01",
    "Pickup 02",
    "Pickup 03",
    "Utility truck 01",
    "Utility truck 02",
    "Forklift 01",
  ],
  hvac: [
    "Rooftop unit A",
    "Rooftop unit B",
    "Rooftop unit C",
    "Chiller 1",
    "Chiller 2",
    "Air handler 1",
    "Air handler 2",
    "Boiler 1",
  ],
  elevator: ["Passenger lift 1", "Passenger lift 2", "Freight lift 1", "Freight lift 2", "Lift 3"],
  generator: [
    "Standby generator 1",
    "Standby generator 2",
    "Standby generator 3",
    "Portable gen 1",
  ],
};

const planTasks: Record<AssetType, { task: string; intervalDays: number }[]> = {
  vehicle: [
    { task: "Oil and filter change", intervalDays: 90 },
    { task: "Brake inspection", intervalDays: 180 },
    { task: "Tire rotation", intervalDays: 120 },
  ],
  hvac: [
    { task: "Filter replacement", intervalDays: 30 },
    { task: "Coil cleaning", intervalDays: 180 },
  ],
  elevator: [{ task: "Monthly safety inspection", intervalDays: 30 }],
  generator: [
    { task: "Load test", intervalDays: 30 },
    { task: "Fuel system check", intervalDays: 90 },
  ],
};

const workOrderTitles: Record<AssetType, string[]> = {
  vehicle: [
    "Check engine light on",
    "Replace worn wiper blades",
    "Brake noise when stopping",
    "Flat tire, rear left",
    "Annual registration inspection",
    "Battery not holding charge",
  ],
  hvac: [
    "Zone too warm on floor 2",
    "Unusual rattling noise",
    "Thermostat not responding",
    "Condensate leak",
    "Replace belt",
  ],
  elevator: [
    "Door closes too fast",
    "Stuck between floors",
    "Emergency phone check",
    "Floor indicator out",
  ],
  generator: [
    "Failed weekly self-test",
    "Low coolant warning",
    "Transfer switch fault",
    "Fuel top-up",
  ],
};

/** Small deterministic PRNG so every preview gets the same data. */
function random(seedValue: number) {
  let s = seedValue;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Start of today in UTC: data is stable for a day, then moves with the calendar. */
export function startOfToday(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function buildMockData(now = new Date()) {
  const next = random(7);
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  const pick = <T>(items: readonly T[]) => items[Math.floor(next() * items.length)] as T;
  const today = startOfToday(now).getTime();
  const at = (offsetDays: number, hour = 9) => new Date(today + offsetDays * DAY + hour * 3600_000);

  const tenant: typeof schema.tenants.$inferInsert = {
    id: TENANT_ID,
    tenantId: TENANT_ID,
    name: "Northwind Facilities",
    branding: {
      productName: "Northwind Maintenance",
      logoText: "NW",
      logoUrl: null,
      primaryColor: "#1f6f5c",
      accentColor: "#e0a526",
    },
    features: { sitesOverview: true },
    labels: {
      assetType: { vehicle: "Vehicle", hvac: "HVAC", elevator: "Elevator", generator: "Generator" },
      workOrderStatus: { open: "Open", in_progress: "In progress", done: "Done" },
      priority: { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" },
      userRole: { facility_manager: "Facility manager", technician: "Technician", admin: "Admin" },
    },
  };

  const siteRows = sites.map((site) => ({ ...site, tenantId: TENANT_ID }));

  const technicianRows = technicianNames.map((name, i) => {
    const slug = name.toLowerCase().replace(/[^a-z]+/g, ".");
    return {
      id: `tech-${i + 1}`,
      tenantId: TENANT_ID,
      name,
      email: `${slug}@northwind.example`,
      phone: `+1 555 01${String(10 + i * 7).padStart(2, "0")}`,
      siteId: (sites[i % sites.length] as (typeof sites)[number]).id,
    };
  });

  const assetRows = (Object.keys(assetNames) as AssetType[]).flatMap((type) =>
    (assetNames[type] as string[]).map((name, i) => ({
      id: `${type}-${String(i + 1).padStart(2, "0")}`,
      tenantId: TENANT_ID,
      siteId: (sites[i % sites.length] as (typeof sites)[number]).id,
      name,
      type,
      serialNumber: `${type.slice(0, 3).toUpperCase()}-${int(10000, 99999)}`,
      odometerKm: type === "vehicle" ? int(8_000, 180_000) : null,
    })),
  );

  let overdueVehicles = 0;
  const planRows = assetRows.flatMap((asset) =>
    planTasks[asset.type].map((plan, i) => {
      // Every third vehicle plan, up to six, is overdue by 3 to 25 days.
      const overdue =
        asset.type === "vehicle" && overdueVehicles < 6 && (assetRows.indexOf(asset) + i) % 3 === 0;
      if (overdue) overdueVehicles++;
      const lastDoneDaysAgo = overdue
        ? plan.intervalDays + int(3, 25)
        : int(1, plan.intervalDays - 1);
      const lastDoneAt = at(-lastDoneDaysAgo);
      return {
        id: `plan-${asset.id}-${i + 1}`,
        tenantId: TENANT_ID,
        assetId: asset.id,
        task: plan.task,
        intervalDays: plan.intervalDays,
        lastDoneAt,
        nextDueAt: new Date(lastDoneAt.getTime() + plan.intervalDays * DAY),
      };
    }),
  );

  const statuses: WorkOrderStatus[] = ["open", "open", "open", "in_progress", "in_progress"];
  const priorities: Priority[] = ["low", "medium", "medium", "medium", "high", "high", "urgent"];
  const workOrderRows = Array.from({ length: 120 }, (_, i) => {
    const asset = pick(assetRows);
    const status: WorkOrderStatus = next() < 0.5 ? "done" : pick(statuses);
    // Done orders were due 2 to 14 days after they came in. About a quarter of the open ones
    // are past due, and the rest fall due over the next two weeks.
    const dueOffset = status === "done" ? 0 : next() < 0.25 ? -int(1, 10) : int(0, 14);
    const createdDaysAgo = status === "done" ? int(5, 90) : Math.max(0, -dueOffset) + int(2, 12);
    const createdAt = at(-createdDaysAgo, int(7, 17));
    const dueAt =
      status === "done" ? new Date(createdAt.getTime() + int(2, 14) * DAY) : at(dueOffset, 17);
    const siteTechs = technicianRows.filter((t) => t.siteId === asset.siteId);
    const unassigned = status === "open" && next() < 0.3;
    return {
      id: `WO-${1001 + i}`,
      tenantId: TENANT_ID,
      assetId: asset.id,
      title: pick(workOrderTitles[asset.type]),
      status,
      priority: pick(priorities),
      assignedTechId: unassigned ? null : pick(siteTechs).id,
      createdAt,
      dueAt,
      closedAt:
        status === "done"
          ? new Date(createdAt.getTime() + int(4, (createdDaysAgo - 1) * 24) * 3600_000)
          : null,
    };
  });

  const userRows = mockUsers.map((user) => ({ ...user, tenantId: TENANT_ID }));

  return {
    tenant,
    sites: siteRows,
    technicians: technicianRows,
    assets: assetRows,
    plans: planRows,
    workOrders: workOrderRows,
    users: userRows,
  };
}

export async function seed(
  db: PgDatabase<PgQueryResultHKT, typeof schema>,
  now = new Date(),
): Promise<void> {
  const data = buildMockData(now);
  await db.insert(schema.tenants).values(data.tenant);
  await db.insert(schema.sites).values(data.sites);
  await db.insert(schema.technicians).values(data.technicians);
  await db.insert(schema.assets).values(data.assets);
  await db.insert(schema.maintenancePlans).values(data.plans);
  await db.insert(schema.workOrders).values(data.workOrders);
  await db.insert(schema.users).values(data.users);
}
