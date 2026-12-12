import { describe, expect, it } from "vitest";
import { buildMockData, TENANT_ID } from "../seed/mock";

const now = new Date("2026-12-12T15:00:00Z");
const data = buildMockData(now);

describe("seed data", () => {
  it("has the volumes the handoff asks for", () => {
    expect(data.sites).toHaveLength(3);
    expect(data.assets.length).toBeGreaterThanOrEqual(28);
    expect(data.assets.length).toBeLessThanOrEqual(32);
    expect(data.workOrders).toHaveLength(120);
    expect(data.technicians).toHaveLength(8);
    expect(data.users.map((u) => u.role).sort()).toEqual([
      "admin",
      "facility_manager",
      "technician",
    ]);
  });

  it("puts every row in the tenant", () => {
    const rows = [
      data.tenant,
      ...data.sites,
      ...data.assets,
      ...data.plans,
      ...data.workOrders,
      ...data.technicians,
      ...data.users,
    ];
    for (const row of rows) expect(row.tenantId).toBe(TENANT_ID);
  });

  it("always has overdue preventive tasks on vehicles", () => {
    const vehicles = new Set(data.assets.filter((a) => a.type === "vehicle").map((a) => a.id));
    const overdue = data.plans.filter((p) => vehicles.has(p.assetId) && p.nextDueAt < now);
    expect(overdue.length).toBeGreaterThanOrEqual(3);
  });

  it("gives only vehicles an odometer", () => {
    for (const asset of data.assets) {
      expect(asset.odometerKm === null).toBe(asset.type !== "vehicle");
    }
  });

  it("mixes work order statuses, and closes only done ones", () => {
    const statuses = new Set(data.workOrders.map((w) => w.status));
    expect(statuses).toEqual(new Set(["open", "in_progress", "done"]));
    for (const wo of data.workOrders) {
      expect(wo.closedAt === null).toBe(wo.status !== "done");
      if (wo.closedAt) expect(wo.closedAt.getTime()).toBeLessThanOrEqual(now.getTime());
    }
  });

  it("moves dates with the calendar, so recordings never look stale", () => {
    const later = buildMockData(new Date("2027-03-01T15:00:00Z"));
    const [first] = data.workOrders;
    const [laterFirst] = later.workOrders;
    const shift = (laterFirst?.createdAt.getTime() ?? 0) - (first?.createdAt.getTime() ?? 0);
    expect(shift).toBe(Date.UTC(2027, 2, 1) - Date.UTC(2026, 11, 12));
  });

  it("uses fictional contact details only", () => {
    for (const tech of data.technicians) {
      expect(tech.email).toMatch(/@northwind\.example$/);
      expect(tech.phone).toMatch(/^\+1 555 01\d\d$/);
    }
  });
});
