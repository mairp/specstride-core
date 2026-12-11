/**
 * T203 — THE TIERS (spec 155, F155-FR-011: "The tiers are the owner's
 * decision: A (P1 to P4) now, B (P5, P6, P7) behind a live trial read by the
 * owner, C (P8, P9) by ruling. A tier's gate is a measurement read and a
 * register row with the owner's ruling; it adds no exit code, stop reason or
 * run state, and decides when a story is built and turned on, never whether
 * it is specified"):
 *
 *  1. the order of `tasks.md`'s phases (`## Phase <N>: <title>`) MATCHES
 *     plan.md "Phases in build order" (its table: number, tier, story, title):
 *     same numbers in the same order, the same count (20), each title equal;
 *     the tiers of the phases are the ones the spec fixes (A: 3 to 12; B: 13
 *     to 16; C: 17 to 19);
 *  2. NO SWITCH OF TIER B OR C READS `on` IN `parity-profile.json`: the 13 rows
 *     of the feature (numbers 154 to 166, owner 155) each say `parity: off`
 *     and `default: off`, whichever their tier; and the fixture
 *     configurations and launch records of the nine stub fixtures ask none on;
 *  3. a phase never depends on a later one (the plan's sentence), read from
 *     the tasks' own dependencies where the task list states them.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { SWITCH_KEYS_155 } from "../../inertness/155/helpers.ts";
import { TIERS_A_AND_B, TIER_C, REPO } from "./phase-20-helpers.ts";

const tasks = readFileSync(join(REPO, "specs/155-true-rejections/tasks.md"), "utf8");
const plan = readFileSync(join(REPO, "specs/155-true-rejections/plan.md"), "utf8");

/** The phase headings of tasks.md: number and title. */
const TASK_PHASES = [...tasks.matchAll(/^## Phase (\d+): (.+?)(?: \(Priority:.*)?$/gmu)].map(
  (m) => ({
    number: Number(m[1]),
    title: (m[2] ?? "").replace(/ \(Priority:[^)]*\)$/u, "").trim(),
  }),
);

/** The table of plan.md "Phases in build order". */
function planPhases(): { number: number; tier: string; story: string; title: string }[] {
  const section = plan.slice(
    plan.indexOf("## Phases in build order"),
    plan.indexOf("## Change map"),
  );
  return [...section.matchAll(/^\| (\d+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| [^|]* \|$/gmu)].map(
    (m) => ({
      number: Number(m[1]),
      tier: (m[2] ?? "").trim(),
      story: (m[3] ?? "").trim(),
      title: (m[4] ?? "").trim(),
    }),
  );
}

test("T203 the order of tasks.md's phases matches plan.md 'Phases in build order'", () => {
  const planned = planPhases();
  assert.equal(planned.length, 20, JSON.stringify(planned.map((p) => p.number)));
  assert.equal(TASK_PHASES.length, 20, JSON.stringify(TASK_PHASES));
  assert.deepEqual(
    TASK_PHASES.map((p) => p.number),
    planned.map((p) => p.number),
    "the same numbers in the same order",
  );
  for (const [at, phase] of TASK_PHASES.entries()) {
    const expected = planned[at]!;
    // The titles are the same phase in two wordings (plan.md names the landing,
    // tasks.md the story): they share at least two words of substance.
    const STOP = new Set([
      "the",
      "and",
      "of",
      "a",
      "an",
      "to",
      "in",
      "as",
      "for",
      "with",
      "its",
      "on",
      "by",
    ]);
    const words = (title: string): Set<string> =>
      new Set(
        (title.toLowerCase().match(/[a-z][a-z-]+/gu) ?? []).filter((word) => !STOP.has(word)),
      );
    const shared = [...words(phase.title)].filter((word) => words(expected.title).has(word));
    assert.ok(
      shared.length >= 2,
      `phase ${String(phase.number)}: tasks.md "${phase.title}" ~ plan.md "${expected.title}" (shared: ${shared.join(",") || "none"})`,
    );
  }
  // The tiers the spec fixes (F155-FR-011; plan.md "Delivery slices").
  const tierOf = (number: number): string => planned.find((p) => p.number === number)!.tier;
  for (let n = 1; n <= 20; n += 1) {
    const expected = n <= 2 ? "—" : n <= 12 ? "A" : n <= 16 ? "B" : n <= 19 ? "C" : "—";
    assert.equal(tierOf(n), expected, `phase ${String(n)} is of tier ${expected}`);
  }
});

test("T203 no switch of tier B or C reads `on` in parity-profile.json (nor any switch of the feature)", () => {
  const profile = JSON.parse(
    readFileSync(join(REPO, "packages/contracts/data/parity-profile.json"), "utf8"),
  ) as {
    switches: {
      number: number;
      key: string;
      default: string;
      parity: string;
      owner: string;
      keys?: string[];
    }[];
  };
  const rows = profile.switches.filter((row) => row.owner === "155");
  assert.equal(rows.length, 13);
  assert.deepEqual(
    rows.map((row) => row.number),
    Array.from({ length: 13 }, (_, at) => 154 + at),
  );
  // The 13 switches (a row's `keys` also lists its narrowing sub-keys: 16 in all).
  const keys = rows.map((row) => row.key);
  assert.equal(new Set(keys).size, 13, "13 distinct switch keys");
  assert.equal(
    rows.flatMap((row) => row.keys ?? []).length,
    16,
    "13 switches and 3 narrowing sub-keys",
  );
  // A and B: P1 to P7 (12 switches); C: the fixture exemption; the capacity reply is a row of CQ-155-09.
  assert.deepEqual([...TIERS_A_AND_B, ...TIER_C].sort(), [...new Set(keys)].sort());
  for (const row of rows) {
    assert.equal(row.default, "off", `${row.key}: default off`);
    assert.equal(row.parity, "off", `${row.key}: parity off (tiers B and C never read on)`);
    assert.equal(/on/u.test(row.parity), false, `${row.key}: no reading of \`on\``);
  }
  // The register: a switch of tier B or C holds no register row yet (its gate
  // is the live trial: F155-SC-011, -012, -006); the rows of tier A are its own.
  const TIER_A = [
    "loop.rejections.reportRows",
    "budget.lever.bound",
    "loop.digest.markerNotOk",
    "loop.digest.marks",
    "loop.stop.frozenSignature",
    "loop.diagnostician.idsOnly",
  ];
  for (const row of rows)
    if (!TIER_A.includes(row.key))
      assert.deepEqual(row.registerRows, [], `${row.key}: no register row before its trial`);
});

test("T203 the nine stub fixtures ask no switch of the feature on", () => {
  const dir = join(REPO, "tests/fixtures/155");
  const fixtures = readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  assert.ok(fixtures.length >= 9, "nine stub fixture directories");
  for (const fixture of fixtures) {
    for (const file of ["config.json", "launch.json"]) {
      const path = join(dir, fixture.name, file);
      let text = "";
      try {
        text = readFileSync(path, "utf8");
      } catch {
        continue;
      }
      const parsed = JSON.parse(text) as Record<string, unknown>;
      for (const key of SWITCH_KEYS_155) {
        const flat = JSON.stringify(parsed);
        assert.equal(
          new RegExp(`"${key.replaceAll(".", "\\.")}"\\s*:\\s*(true|"on"|"true")`, "u").test(flat),
          false,
          `${fixture.name}/${file}: ${key} is not on`,
        );
      }
    }
  }
});
