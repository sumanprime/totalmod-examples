// pnpm check:examples: checks every example against the "Adding an example" rules in README.md.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkRepo, listExamples } from "./check-examples/rules.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const problems = checkRepo(root);

if (problems.length > 0) {
  for (const { where, message } of problems) console.error(`${where}: ${message}`);
  console.error(`\n${problems.length} problem(s). See "Adding an example" in README.md.`);
  process.exit(1);
}
console.log(`All ${listExamples(root).length} example(s) follow the conventions.`);
