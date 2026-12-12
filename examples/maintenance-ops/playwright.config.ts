import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

// The scripted demo runs (`pnpm demo:run`): one build, two servers. Production mode with
// DEMO_SCRIPTED=1 (scripted interviewer, in-process GitHub, simulated build) on an in-memory
// pglite-server, and the mock-data preview that the "Try it" links open. No real keys anywhere.
const RUN_DIR = join(import.meta.dirname, ".demo-run");
export const FLAGS_FILE = join(RUN_DIR, "flags.json");
mkdirSync(RUN_DIR, { recursive: true });
// A fresh flags file per run, written before the servers start: the release steps edit it.
writeFileSync(
  FLAGS_FILE,
  `${JSON.stringify({ $schema: "https://flagd.dev/schema/v0/flags.json", flags: {} }, null, 2)}\n`,
);

// E2E_DATABASE_URL: an empty Postgres database (recommended). Without it, pglite-server stands in,
// which works for a quick look but can garble queries under load.
const prodDb = process.env.E2E_DATABASE_URL;
const startProd = "node scripts/serve.ts";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  timeout: 180_000,
  use: {
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
    // Optional: a Chromium already on the machine instead of `playwright install chromium`.
    ...(process.env.CHROMIUM_PATH
      ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH } }
      : {}),
  },
  projects: [{ name: "production", use: { baseURL: "http://127.0.0.1:3201" } }],
  webServer: [
    {
      command: "pnpm start",
      url: "http://127.0.0.1:3101/signin",
      reuseExistingServer: false,
      env: {
        ...process.env,
        TOTALMOD_MODE: "mock",
        DEMO_SCRIPTED: "1",
        PORT: "3101",
        TOTALMOD_PREVIEW_SECRET: "demo-preview-secret",
      } as Record<string, string>,
    },
    {
      command: prodDb
        ? startProd
        : `pnpm exec pglite-server --db=memory:// --port=54330 --max-connections=10 --include-database-url --run "${startProd}"`,
      url: "http://127.0.0.1:3201/signin",
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "pipe",
      env: {
        ...process.env,
        TOTALMOD_MODE: "production",
        DEMO_SCRIPTED: "1",
        DEMO_PREVIEW_URL: "http://127.0.0.1:3101",
        ...(prodDb ? { DATABASE_URL: prodDb } : { DATABASE_POOL_MAX: "1" }),
        PORT: "3201",
        DEMO_SESSION_SECRET: "demo-session-secret",
        TOTALMOD_PREVIEW_SECRET: "demo-preview-secret",
        TOTALMOD_WEBHOOK_SECRET: "demo-webhook-secret",
        TOTALMOD_FLAGS_FILE: FLAGS_FILE,
        // No telemetry from demo runs.
        DO_NOT_TRACK: "1",
      } as Record<string, string>,
    },
  ],
});
