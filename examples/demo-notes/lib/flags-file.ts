import { join } from "node:path";

/**
 * totalmod.config.yaml names the flags file from the repository root, for the GitHub Actions. The
 * app runs from this folder, so point the flag evaluator at the same file from here.
 */
export function pointAtExampleFlagsFile(): void {
  process.env.TOTALMOD_FLAGS_FILE ??= join(process.cwd(), "flags", "totalmod.flags.json");
}
