import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkRepo, pathProblem } from "./rules.ts";

let root: string;

function write(path: string, content: string) {
  const full = join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}

const validConfig = `paths:
  allowed:
    - "examples/notes/app/**"
  blocked: ["**/auth/**", ".github/**", ".env*", "examples/notes/lib/db/**"]
flags:
  file: examples/notes/flags/totalmod.flags.json
`;

function writeValidRepo() {
  write(
    "examples/notes/package.json",
    JSON.stringify({
      name: "@totalmod-examples/notes",
      scripts: { dev: "next dev", build: "next build", typecheck: "tsc", test: "vitest run" },
    }),
  );
  write("examples/notes/totalmod.config.yaml", validConfig);
  write("examples/notes/flags/totalmod.flags.json", "{}");
  write("examples/notes/README.md", "# notes\n");
  write("README.md", "| Example | What |\n| --- | --- |\n| [notes](examples/notes) | Notes |\n");
  write(".github/workflows/totalmod-build.yml", "    with:\n      config_dir: examples/notes\n");
}

function messages() {
  return checkRepo(root).map((problem) => `${problem.where}: ${problem.message}`);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "check-examples-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("checkRepo", () => {
  it("passes a repo that follows the conventions", () => {
    writeValidRepo();
    expect(messages()).toEqual([]);
  });

  it("reports a wrong package name and missing scripts", () => {
    writeValidRepo();
    write("examples/notes/package.json", JSON.stringify({ name: "notes", scripts: { dev: "x" } }));
    expect(messages()).toEqual([
      'examples/notes/package.json: name is "notes", expected "@totalmod-examples/notes"',
      'examples/notes/package.json: missing the "build" script',
      'examples/notes/package.json: missing the "typecheck" script',
      'examples/notes/package.json: missing the "test" script',
    ]);
  });

  it("reports config paths written from the example folder or into another example", () => {
    writeValidRepo();
    write(
      "examples/notes/totalmod.config.yaml",
      validConfig
        .replace('"examples/notes/app/**"', '"app/**"')
        .replace('"examples/notes/lib/db/**"', '"examples/other/lib/**"'),
    );
    expect(messages()).toEqual([
      'examples/notes/totalmod.config.yaml: paths.allowed "app/**" is not written from the repository root; expected "examples/notes/app/**"',
      'examples/notes/totalmod.config.yaml: paths.blocked "examples/other/lib/**" points into another example; expected the "examples/notes/" prefix',
    ]);
  });

  it("reports a flags file outside the example or missing on disk", () => {
    writeValidRepo();
    write(
      "examples/notes/totalmod.config.yaml",
      validConfig.replace("examples/notes/flags/", "flags/"),
    );
    expect(messages()).toEqual([
      'examples/notes/totalmod.config.yaml: flags.file "flags/totalmod.flags.json" must start with "examples/notes/"',
    ]);
    write(
      "examples/notes/totalmod.config.yaml",
      validConfig.replace("totalmod.flags.json", "missing.json"),
    );
    expect(messages()).toEqual([
      'examples/notes/totalmod.config.yaml: flags.file "examples/notes/flags/missing.json" does not exist',
    ]);
  });

  it("reports missing files", () => {
    write("examples/empty/.keep", "");
    write("README.md", "| [empty](examples/empty) | x |\n");
    expect(messages()).toEqual([
      "examples/empty/package.json: missing",
      "examples/empty/totalmod.config.yaml: missing",
      "examples/empty/README.md: missing",
    ]);
  });

  it("reports invalid YAML", () => {
    writeValidRepo();
    write("examples/notes/totalmod.config.yaml", "paths: [unclosed\n");
    expect(messages()[0]).toMatch(/^examples\/notes\/totalmod\.config\.yaml: not valid YAML/);
  });

  it("reports an example missing from the root table, and a row for a folder that is gone", () => {
    writeValidRepo();
    write("README.md", "| [old](examples/old) | Gone |\n");
    expect(messages()).toEqual([
      "README.md: the Examples table has no row for examples/notes",
      "README.md: the Examples table links examples/old, which does not exist",
    ]);
  });

  it("reports a workflow config_dir that is not an example", () => {
    writeValidRepo();
    write(".github/workflows/totalmod-release.yml", "      config_dir: examples/maintenance\n");
    expect(messages()).toEqual([
      '.github/workflows/totalmod-release.yml: config_dir "examples/maintenance" is not an example folder',
    ]);
  });

  it("reports a repo with no examples", () => {
    expect(messages()).toEqual(["examples/: no examples found"]);
  });
});

describe("pathProblem", () => {
  it.each([
    ["examples/notes/app/**", null],
    ["**/admin/**", null],
    [".github/**", null],
    [".env*", null],
  ])("accepts %s", (glob, expected) => {
    expect(pathProblem(glob, "notes")).toBe(expected);
  });

  it.each(["app/**", "lib/auth.ts", "examples/notes-v2/app/**"])("flags %s", (glob) => {
    expect(pathProblem(glob, "notes")).not.toBeNull();
  });
});
