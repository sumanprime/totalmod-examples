// The service layer behind /api/v1, against the seeded in-memory database.
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { requireFeature } from "../lib/api/context";
import { ApiError, errorResponse } from "../lib/api/errors";
import {
  getAsset,
  getTenantSettings,
  listMaintenancePlans,
  listSites,
  listWorkOrders,
} from "../lib/api/services";
import { parse, WorkOrderQuery } from "../lib/api/validation";
import type { Db } from "../lib/db";
import * as schema from "../lib/db/schema";
import { seed, TENANT_ID } from "../seed/mock";

const now = new Date();
let db: Db;

beforeAll(async () => {
  const pglite = drizzle({ client: new PGlite(), schema, casing: "snake_case" });
  await migrate(pglite, { migrationsFolder: "migrations" });
  await seed(pglite, now);
  db = pglite;
});

const query = (input: Record<string, string> = {}) => parse(WorkOrderQuery, input);

describe("work orders", () => {
  it("pages through all 120", async () => {
    const page = await listWorkOrders(db, TENANT_ID, query({ pageSize: "50", page: "3" }), now);
    expect(page.total).toBe(120);
    expect(page.items).toHaveLength(20);
  });

  it("filters by status and asset type", async () => {
    const page = await listWorkOrders(
      db,
      TENANT_ID,
      query({ status: "open", assetType: "vehicle", pageSize: "100" }),
      now,
    );
    expect(page.items.length).toBeGreaterThan(0);
    for (const wo of page.items) {
      expect(wo.status).toBe("open");
      expect(wo.assetType).toBe("vehicle");
    }
  });

  it("sorts by priority, most urgent first", async () => {
    const page = await listWorkOrders(
      db,
      TENANT_ID,
      query({ sort: "priority", order: "desc", pageSize: "100" }),
      now,
    );
    const rank = { low: 1, medium: 2, high: 3, urgent: 4 };
    const ranks = page.items.map((wo) => rank[wo.priority]);
    expect(ranks).toEqual([...ranks].sort((a, b) => b - a));
  });

  it("marks overdue orders and filters to them", async () => {
    const page = await listWorkOrders(
      db,
      TENANT_ID,
      query({ overdue: "true", pageSize: "100" }),
      now,
    );
    for (const wo of page.items) {
      expect(wo.overdue).toBe(true);
      expect(wo.status).not.toBe("done");
    }
  });

  it("returns a technician's name but never their contact details", async () => {
    const page = await listWorkOrders(db, TENANT_ID, query({ pageSize: "100" }), now);
    const json = JSON.stringify(page);
    expect(json).not.toContain("@northwind.example");
    expect(json).not.toContain("+1 555");
  });

  it("sees nothing from another tenant", async () => {
    const page = await listWorkOrders(db, "someone-else", query(), now);
    expect(page.total).toBe(0);
  });
});

describe("maintenance plans and assets", () => {
  it("lists overdue vehicle tasks", async () => {
    const plans = await listMaintenancePlans(
      db,
      TENANT_ID,
      { assetType: "vehicle", overdue: "true" },
      now,
    );
    expect(plans.length).toBeGreaterThanOrEqual(3);
    for (const plan of plans) expect(plan.overdue).toBe(true);
  });

  it("returns an asset with its plan and history", async () => {
    const asset = await getAsset(db, TENANT_ID, "vehicle-01", now);
    expect(asset.type).toBe("vehicle");
    expect(asset.maintenancePlans.length).toBeGreaterThan(0);
    await expect(getAsset(db, TENANT_ID, "nope", now)).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
  });

  it("counts open work per site", async () => {
    const sites = await listSites(db, TENANT_ID, now);
    expect(sites).toHaveLength(3);
    const open = sites.reduce((sum, s) => sum + s.openWorkOrders, 0);
    const page = await listWorkOrders(db, TENANT_ID, query({ status: "open" }), now);
    expect(open).toBe(page.total);
  });
});

describe("errors and flags", () => {
  it("maps bad query fields to 422 validation_failed", async () => {
    let caught: unknown;
    try {
      query({ status: "lost", pageSize: "1000" });
    } catch (error) {
      caught = error;
    }
    const response = errorResponse(caught);
    expect(response.status).toBe(422);
    const body = await response.json();
    expect(body.error.code).toBe("validation_failed");
    expect(Object.keys(body.error.details).sort()).toEqual(["pageSize", "status"]);
  });

  it("refuses a feature that is off with 403 feature_disabled", async () => {
    const tenant = await getTenantSettings(db, TENANT_ID);
    expect(() => requireFeature(tenant, "sitesOverview")).not.toThrow();
    const off = { ...tenant, features: { ...tenant.features, sitesOverview: false } };
    let caught: unknown;
    try {
      requireFeature(off, "sitesOverview");
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(ApiError);
    const response = errorResponse(caught);
    expect(response.status).toBe(403);
    expect((await response.json()).error).toEqual({
      code: "feature_disabled",
      message: "The sitesOverview feature is turned off for this tenant.",
      details: { feature: "sitesOverview" },
    });
  });

  it("hides internal errors behind one shape", async () => {
    const original = console.error;
    console.error = () => {};
    const response = errorResponse(new Error("db exploded"));
    console.error = original;
    expect(response.status).toBe(500);
    expect((await response.json()).error.code).toBe("internal_error");
  });
});
