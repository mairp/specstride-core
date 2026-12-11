/**
 * T208 — THE COVERAGE OF THE REQUIREMENTS (spec 155, F155-FR-003: every
 * decision is recorded with its rule id; the plan's "every requirement is
 * built by a task and proven by a test"): every functional requirement
 * **F155-FR-001 to -076** is
 *
 *  1. CITED BY A TASK of `specs/155-true-rejections/tasks.md` (a task line
 *     that names the id), and
 *  2. CITED BY A TEST FILE of this feature: a `.test.ts` under
 *     `tests/rejections/155/` or `tests/inertness/155/`, or a test of a
 *     package whose name carries `155`.
 *
 * Read as text, never asked of a runner: the id must appear in the file, or
 * inside a range or a short form the same line opens (`F155-FR-020 to -024`,
 * `(F155-FR-020, -023)`). A requirement with no task or no test fails this test
 * by name.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { REPO } from "./phase-20-helpers.ts";

/**
 * The ids a text cites, its ranges opened: `F155-FR-020 to -024` is five ids,
 * and `(F155-FR-020, -023, -024)` is three (a bare `-NNN` after a full id of
 * the same line names the requirement it shortens).
 */
export function requirementIdsOf(text: string): readonly string[] {
  const ids = new Set<string>();
  for (const line of text.split("\n")) {
    let seen = false;
    for (const token of line.matchAll(/F155-FR-\d{3}|(?<![A-Za-z0-9-])-\d{3}(?!\d)/gu)) {
      const match = token[0];
      if (/^F155-FR-/u.test(match)) seen = true;
      if (!seen) continue;
      ids.add(match.startsWith("F155-FR-") ? match : `F155-FR-${match.slice(1)}`);
    }
    for (const range of line.matchAll(/F155-FR-(\d{3}) to (?:F155-FR-)?-?(\d{3})/gu))
      for (let n = Number(range[1]); n <= Number(range[2]); n += 1)
        ids.add(`F155-FR-${String(n).padStart(3, "0")}`);
  }
  return [...ids];
}

const REQUIREMENTS = Array.from(
  { length: 76 },
  (_, at) => `F155-FR-${String(at + 1).padStart(3, "0")}`,
);

/** Every `.test.ts` of the feature, by path relative to the repository. */
function testFilesOfFeature(): readonly string[] {
  const out: string[] = [];
  for (const dir of ["tests/rejections/155", "tests/inertness/155"])
    for (const entry of readdirSync(join(REPO, dir)))
      if (entry.endsWith(".test.ts")) out.push(`${dir}/${entry}`);
  const walk = (dir: string, base: string): void => {
    let entries;
    try {
      entries = readdirSync(join(REPO, dir), { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) {
        if (entry.name !== "node_modules" && entry.name !== "fixtures") walk(path, base);
      } else if (/155[^\n]*\.test\.ts$/u.test(entry.name) || /-155\.test\.ts$/u.test(entry.name))
        out.push(path);
    }
  };
  for (const pkg of readdirSync(join(REPO, "packages"))) walk(`packages/${pkg}/test`, pkg);
  return out.sort();
}

test("T208 every F155-FR-001 to -076 is cited by a task of tasks.md and by a test file of this feature", () => {
  const tasks = readFileSync(join(REPO, "specs/155-true-rejections/tasks.md"), "utf8");
  const taskLines = tasks.split("\n").filter((line) => /^- \[[ x]\] T\d{3}/u.test(line));
  const taskIds = new Set(requirementIdsOf(taskLines.join("\n")));
  assert.ok(taskLines.length >= 208, `${String(taskLines.length)} task lines`);
  const files = testFilesOfFeature();
  assert.ok(files.length >= 60, `${String(files.length)} test files of the feature`);
  const citing = new Map<string, readonly string[]>();
  for (const file of files)
    citing.set(file, requirementIdsOf(readFileSync(join(REPO, file), "utf8")));
  const noTask: string[] = [];
  const noTest: string[] = [];
  for (const id of REQUIREMENTS) {
    if (!taskIds.has(id)) noTask.push(id);
    if (![...citing.values()].some((ids) => ids.includes(id))) noTest.push(id);
  }
  assert.deepEqual(noTask, [], `cited by no task: ${noTask.join(", ")}`);
  assert.deepEqual(noTest, [], `cited by no test file: ${noTest.join(", ")}`);
  // Each id is a requirement of the spec (the count is the spec's).
  const spec = readFileSync(join(REPO, "specs/155-true-rejections/spec.md"), "utf8");
  for (const id of REQUIREMENTS)
    assert.match(spec, new RegExp(`\\*\\*${id}\\*\\*`, "u"), `${id} is a requirement of the spec`);
});

test("T208 the test files of this feature that the coverage reads are the ones on disk", () => {
  const files = testFilesOfFeature();
  for (const expected of [
    "tests/rejections/155/coverage.test.ts",
    "tests/rejections/155/fixtures-index.test.ts",
    "tests/rejections/155/schemas-boundary.test.ts",
    "tests/rejections/155/degrade.test.ts",
    "tests/rejections/155/pure-tables.test.ts",
    "tests/rejections/155/narrowing.test.ts",
    "tests/rejections/155/governance-final.test.ts",
    "tests/rejections/155/no-new-exit-code.test.ts",
    "tests/rejections/155/tiers.test.ts",
    "tests/inertness/155/governance.test.ts",
    "tests/inertness/155/parity.test.ts",
    "tests/inertness/155/one-critic.test.ts",
    "packages/cli/test/engine/switches-155.test.ts",
    "packages/contracts/test/parity-155.test.ts",
    "packages/pipeline/test/contract/slice-red-suite-155.test.ts",
    "packages/kernel/test/commit-gate-exempt-155.test.ts",
  ])
    assert.ok(files.includes(expected), `${expected} is a test file of the feature`);
});
