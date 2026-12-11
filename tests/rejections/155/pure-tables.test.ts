/**
 * T199 — CORE PURITY (spec 155, F155-FR-003: "Every decision of this feature
 * … MUST be a pure table with a rule id, MUST live in core with the CLI as
 * wiring … and MUST give the same decision on the same durable inputs";
 * plan.md "Core purity"): "every table file (`attribution.ts`,
 * `rejection-classes.ts`, `notice-rows.ts`, `bound.ts`, `diagnostician-cap.ts`,
 * `baseline-mark.ts`, `scope-mark.ts`, `frozen-signature.ts`, `slice-check.ts`,
 * `failing-test-ids.ts`, `diagnostician-input.ts`) imports neither a
 * file-system module nor a process. The composition roots (`run-feature.ts`,
 * `baseline-capture.ts`, `select.ts`, `complete.ts`) read through ports, call
 * the table, record the decision and act."
 *
 * Read, never asked of a function's answer:
 *
 *  1. the list of modules is READ FROM plan.md's sentence, so a module added
 *     there is a module checked here; each is found in the tree by its name;
 *  2. the import declarations of each module name neither `node:fs` (nor
 *     `fs`), `node:child_process` (nor `child_process`), nor any other
 *     `node:` built-in that reaches a file or a process (`fs/*`, `os`,
 *     `path` excluded: `path` is pure) — direct AND through the repository
 *     files they import, to any depth;
 *  3. the four composition roots are NOT in the list and DO import a
 *     file-system module (the reading is theirs: the purity is a division,
 *     not an absence);
 *  4. the composition roots exist and are not in the list.
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { REPO } from "./phase-20-helpers.ts";

const plan = readFileSync(join(REPO, "specs/155-true-rejections/plan.md"), "utf8");
const sentence = /^Core purity: (.*)$/mu.exec(plan)?.[1] ?? "";
const listed = [...sentence.matchAll(/`([a-z-]+\.ts)`/gu)].map((m) => m[1]!);
const TABLES = listed.filter(
  (name) => !["run-feature.ts", "baseline-capture.ts", "select.ts", "complete.ts"].includes(name),
);
const ROOTS = ["run-feature.ts", "baseline-capture.ts", "select.ts", "complete.ts"];

/** Every `.ts` file of the packages' sources, by basename. */
function sourcesByBasename(): Map<string, string[]> {
  const found = new Map<string, string[]>();
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name === "generated") continue;
        walk(path);
      } else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".d.ts")) {
        found.set(entry.name, [...(found.get(entry.name) ?? []), path]);
      }
    }
  };
  for (const pkg of ["kernel", "contracts", "core", "verification", "cli", "pipeline", "policy"])
    walk(join(REPO, "packages", pkg, "src"));
  return found;
}
/** The code of a module with its comments removed. */
function codeOf(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//gu, "").replace(/(^|[^:`\\])\/\/.*$/gmu, "$1");
}

/** The import specifiers of a module's code. */
function importsOf(source: string): readonly string[] {
  const code = codeOf(source);
  const out: string[] = [];
  for (const m of code.matchAll(/^\s*import\s+(?:type\s+)?[^;]*?\sfrom\s+["']([^"']+)["']/gmu))
    out.push(m[1]!);
  for (const m of code.matchAll(
    /^\s*(?:export\s+)?(?:import|export)\s+\*\s+from\s+["']([^"']+)["']/gmu,
  ))
    out.push(m[1]!);
  for (const m of code.matchAll(/^\s*import\s+["']([^"']+)["']/gmu)) out.push(m[1]!);
  return out;
}

/** A module that reaches a file or a process. `node:path` is pure; `node:os`, `node:fs/*`, `node:child_process` are not. */
const IMPURE =
  /^(?:node:)?(?:fs(?:\/.*)?|child_process(?:\/.*)?|os|process|worker_threads|node:os|node:process|node:worker_threads)$/u;
const IMPURE_PREFIX = /^(?:node:)?(?:fs\/|child_process\/|node:fs\/|node:child_process\/)/u;

/** Resolve a relative import to a file under the repository. */
function resolveRelative(fromFile: string, specifier: string): string | undefined {
  if (!specifier.startsWith(".")) return undefined;
  const base = join(fromFile, "..", specifier);
  for (const candidate of [base, `${base}.ts`, join(base, "index.ts")]) {
    if (existsSync(candidate) && !candidate.endsWith("/")) return candidate;
  }
  return undefined;
}

test("T199 plan.md's sentence names the eleven table files and the four composition roots this test reads", () => {
  assert.equal(TABLES.length, 11, TABLES.join(", "));
  assert.deepEqual([...TABLES].sort(), [
    "attribution.ts",
    "baseline-mark.ts",
    "bound.ts",
    "diagnostician-cap.ts",
    "diagnostician-input.ts",
    "failing-test-ids.ts",
    "frozen-signature.ts",
    "notice-rows.ts",
    "rejection-classes.ts",
    "scope-mark.ts",
    "slice-check.ts",
  ]);
  for (const root of ROOTS)
    assert.ok(sentence.includes(`\`${root}\``), `${root} is named a composition root`);
});

const byName = sourcesByBasename();

for (const name of TABLES) {
  test(`T199 ${name} imports neither \`node:fs\` nor \`node:child_process\`, directly or through what it imports`, () => {
    const files = byName.get(name) ?? [];
    assert.equal(
      files.length,
      1,
      `${name} is one module of the packages' sources: ${JSON.stringify(files)}`,
    );
    const file = files[0]!;
    const source = readFileSync(file, "utf8");
    // Direct.
    for (const specifier of importsOf(source))
      assert.equal(
        IMPURE.test(specifier) || IMPURE_PREFIX.test(specifier),
        false,
        `${name} imports ${specifier}`,
      );
    // Through the repository files it imports, to any depth.
    const seen = new Set<string>([file]);
    let frontier = [file];
    let depth = 0;
    while (frontier.length > 0 && depth < 12) {
      depth += 1;
      const next: string[] = [];
      for (const current of frontier) {
        for (const specifier of importsOf(readFileSync(current, "utf8"))) {
          const target = resolveRelative(current, specifier);
          if (target === undefined || seen.has(target)) continue;
          seen.add(target);
          for (const spec of importsOf(readFileSync(target, "utf8")))
            assert.equal(
              IMPURE.test(spec) || IMPURE_PREFIX.test(spec),
              false,
              `${name} → ${current.slice(REPO.length + 1)} imports ${spec}`,
            );
          next.push(target);
        }
      }
      frontier = next;
    }
  });
}

test("T199 the composition roots exist and are not table files: the reading is theirs", () => {
  for (const root of ROOTS) {
    const files = (byName.get(root) ?? []).filter((file) => !/\/test\//u.test(file));
    assert.ok(files.length >= 1, `${root} exists in the packages' sources`);
    assert.equal(TABLES.includes(root), false, `${root} is not a table file`);
  }
  // The three engine roots read the file system directly.
  for (const root of ["run-feature.ts", "baseline-capture.ts", "select.ts"]) {
    const files = (byName.get(root) ?? []).filter((file) => !/\/test\//u.test(file));
    assert.ok(
      files.some((file) =>
        importsOf(readFileSync(file, "utf8")).some(
          (specifier) => /(?:^|\/)fs$/u.test(specifier) || /node:fs/u.test(specifier),
        ),
      ),
      `${root} imports a file-system module`,
    );
  }
});
