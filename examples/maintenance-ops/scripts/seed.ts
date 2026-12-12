// Seeds the production database at DATABASE_URL with the fictional Northwind Facilities data.
// Run once after `pnpm db:migrate`, for a hosted demo. Refuses to run twice.
import { count } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../lib/db/schema.ts";
import { seed } from "../seed/mock.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const client = postgres(url, { max: 1 });
const db = drizzle({ client, schema, casing: "snake_case" });
const [row] = await db.select({ n: count() }).from(schema.tenants);
if ((row?.n ?? 0) > 0) {
  console.error("The database already has tenants. Nothing was seeded.");
} else {
  await seed(db);
  console.log("Seeded Northwind Facilities.");
}
await client.end();
