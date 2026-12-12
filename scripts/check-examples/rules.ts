// The "Adding an example" rules from the root README, as checks that CI can run.
// Each check returns problems instead of throwing, so one run reports everything at once.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

export type Problem = { where: string; message: string };

export const REQUIRED_SCRIPTS = ["dev", "build", "typecheck", "test"] as const;

/** Folder names under examples/ that hold an app. */
export function listExamples(root: string): string[] {
  const dir = join(root, "examples");
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort();
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8"));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Rule 1: package.json named @totalmod-examples/<name>, with dev, build, typecheck and test scripts. */
export function checkPackageJson(root: string, name: string): Problem[] {
  const where = `examples/${name}/package.json`;
  const path = join(root, where);
  if (!existsSync(path)) return [{ where, message: "missing" }];
  let pkg: unknown;
  try {
    pkg = readJson(path);
  } catch (error) {
    return [{ where, message: `not valid JSON: ${(error as Error).message}` }];
  }
  if (!isRecord(pkg)) return [{ where, message: "must be a JSON object" }];
  const problems: Problem[] = [];
  const expected = `@totalmod-examples/${name}`;
  if (pkg.name !== expected) {
    problems.push({
      where,
      message: `name is ${JSON.stringify(pkg.name)}, expected "${expected}"`,
    });
  }
  const scripts = isRecord(pkg.scripts) ? pkg.scripts : {};
  for (const script of REQUIRED_SCRIPTS) {
    if (typeof scripts[script] !== "string") {
      problems.push({ where, message: `missing the "${script}" script` });
    }
  }
  return problems;
}

/**
 * Whether a glob from totalmod.config.yaml is written from the repository root for this example.
 * Allowed: the example's own prefix, globs that match anywhere (`**`), and root dotfiles or
 * folders such as `.github/**` and `.env*`. Anything else, like `app/**`, was written from the
 * example folder and would match nothing when the GitHub Actions run from the root.
 */
export function pathProblem(glob: string, name: string): string | null {
  const own = `examples/${name}/`;
  if (glob.startsWith(own)) return null;
  if (glob.startsWith("examples/"))
    return `points into another example; expected the "${own}" prefix`;
  if (glob.startsWith("**") || glob.startsWith(".")) return null;
  return `is not written from the repository root; expected "${own}${glob}"`;
}

/** Rule 3: config paths and the flags file are written from the repository root. */
export function checkConfig(root: string, name: string): Problem[] {
  const where = `examples/${name}/totalmod.config.yaml`;
  const path = join(root, where);
  if (!existsSync(path)) return [{ where, message: "missing" }];
  let config: unknown;
  try {
    config = parse(readFileSync(path, "utf8"));
  } catch (error) {
    return [{ where, message: `not valid YAML: ${(error as Error).message}` }];
  }
  if (!isRecord(config)) return [{ where, message: "must be a YAML mapping" }];
  const problems: Problem[] = [];
  const paths = isRecord(config.paths) ? config.paths : {};
  for (const list of ["allowed", "blocked"] as const) {
    const globs = paths[list];
    if (globs === undefined) {
      if (list === "allowed") problems.push({ where, message: "paths.allowed is missing" });
      continue;
    }
    if (!Array.isArray(globs)) {
      problems.push({ where, message: `paths.${list} must be a list` });
      continue;
    }
    for (const glob of globs) {
      if (typeof glob !== "string") {
        problems.push({ where, message: `paths.${list} has a non-string entry` });
        continue;
      }
      const problem = pathProblem(glob, name);
      if (problem) problems.push({ where, message: `paths.${list} "${glob}" ${problem}` });
    }
  }
  const flags = isRecord(config.flags) ? config.flags : {};
  const flagsFile = flags.file;
  if (typeof flagsFile === "string") {
    const own = `examples/${name}/`;
    if (!flagsFile.startsWith(own)) {
      problems.push({ where, message: `flags.file "${flagsFile}" must start with "${own}"` });
    } else if (!existsSync(join(root, flagsFile))) {
      problems.push({ where, message: `flags.file "${flagsFile}" does not exist` });
    }
  }
  return problems;
}

/** Rule 4: every example has a README. */
export function checkReadme(root: string, name: string): Problem[] {
  const where = `examples/${name}/README.md`;
  return existsSync(join(root, where)) ? [] : [{ where, message: "missing" }];
}

/** Rule 5: the root README's table has a row linking to each example, and no row for a missing one. */
export function checkRootTable(root: string, examples: string[]): Problem[] {
  const where = "README.md";
  const path = join(root, where);
  if (!existsSync(path)) return [{ where, message: "missing" }];
  const readme = readFileSync(path, "utf8");
  const linked = new Set(
    [...readme.matchAll(/^\|\s*\[[^\]]+\]\(examples\/([^)/]+)\/?\)/gm)].map((match) => match[1]),
  );
  const problems: Problem[] = [];
  for (const name of examples) {
    if (!linked.has(name)) {
      problems.push({ where, message: `the Examples table has no row for examples/${name}` });
    }
  }
  for (const name of linked) {
    if (name && !examples.includes(name)) {
      problems.push({
        where,
        message: `the Examples table links examples/${name}, which does not exist`,
      });
    }
  }
  return problems;
}

/** The totalmod workflows' config_dir must name an example that exists. */
export function checkWorkflows(root: string, examples: string[]): Problem[] {
  const dir = join(root, ".github", "workflows");
  if (!existsSync(dir)) return [];
  const problems: Problem[] = [];
  for (const file of readdirSync(dir).sort()) {
    if (!/\.ya?ml$/.test(file)) continue;
    const where = `.github/workflows/${file}`;
    const text = readFileSync(join(dir, file), "utf8");
    for (const match of text.matchAll(/^\s*config_dir:\s*["']?([^"'#\s]+)/gm)) {
      const value = match[1] ?? "";
      const name = value.replace(/^examples\//, "").replace(/\/$/, "");
      if (!value.startsWith("examples/") || !examples.includes(name)) {
        problems.push({ where, message: `config_dir "${value}" is not an example folder` });
      }
    }
  }
  return problems;
}

export function checkRepo(root: string): Problem[] {
  const examples = listExamples(root);
  if (examples.length === 0) return [{ where: "examples/", message: "no examples found" }];
  return [
    ...examples.flatMap((name) => [
      ...checkPackageJson(root, name),
      ...checkConfig(root, name),
      ...checkReadme(root, name),
    ]),
    ...checkRootTable(root, examples),
    ...checkWorkflows(root, examples),
  ];
}
