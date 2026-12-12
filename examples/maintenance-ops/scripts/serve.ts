// Production-mode server for the scripted demo runs: migrate, seed, then `next start`. Plain node,
// no shell, so pglite-server can run it on any OS.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

await import("./migrate.ts");
await import("./seed.ts");

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const child = spawn(process.execPath, [next, "start"], { stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => child.kill(signal));
}
child.on("exit", (code) => process.exit(code ?? 1));
