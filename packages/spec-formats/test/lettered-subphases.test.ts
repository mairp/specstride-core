/**
 * A lettered sub-phase (`## Phase 3b:`) belongs to the phase of its number.
 * Before, `3`, `3b` and `3c` were three phases all numbered 3: the engine ran
 * "phase 3" three times, the first approval ticked all three sections, and the
 * critic judged phase 3's own tasks every time while 3b and 3c went unjudged.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { LETTERED_SUBPHASE_HEADING, findingsOf, phasesOf } from "../src/adapters/speckit-tasks.ts";

const TASKS = [
  "# Tasks",
  "",
  "## Phase 1: Setup",
  "",
  "- [ ] T001 Baseline",
  "",
  "## Phase 2: Ring floor",
  "",
  "- [ ] T010 Ring rows need 7",
  "",
  "## Phase 2b: Colour values",
  "",
  "- [ ] T020 Token file values",
  "- [ ] T021 Colour pins",
  "",
  "## Phase 2c — Fonts",
  "",
  "- [ ] T030 Vendor fonts",
  "",
  "## Phase 3: Recipes",
  "",
  "- [ ] T040 Paper recipes",
  "",
].join("\n");

test("a lettered sub-phase joins the phase of its number", () => {
  const phases = phasesOf(TASKS, "tasks.md");
  assert.deepEqual(
    phases.map((phase) => phase.number),
    [1, 2, 3],
  );
  const two = phases[1]!;
  assert.equal(two.title, "Ring floor");
  assert.deepEqual(
    two.tasks.map((task) => task.id),
    ["T010", "T020", "T021", "T030"],
  );
  assert.equal(two.criteria.length, 4);
  assert.match(two.section, /^## Phase 2: Ring floor/);
  assert.match(two.section, /## Phase 2b: Colour values/);
  assert.match(two.section, /## Phase 2c — Fonts/);
  assert.doesNotMatch(two.section, /## Phase 3: Recipes/);
});

test("the merged list carries no duplicate-number finding", () => {
  const findings = findingsOf(phasesOf(TASKS, "tasks.md"), TASKS);
  assert.deepEqual(findings, []);
});

test("a plain repeated number stays two phases, so validate still reports it", () => {
  const text = "## Phase 1: A\n\n- [ ] T001 a\n\n## Phase 1: B\n\n- [ ] T002 b\n";
  const phases = phasesOf(text, "tasks.md");
  assert.equal(phases.length, 2);
  assert.ok(findingsOf(phases, text).length > 0);
});

test("the lettered heading rule", () => {
  assert.ok(LETTERED_SUBPHASE_HEADING.test("## Phase 3b: Foundation"));
  assert.ok(LETTERED_SUBPHASE_HEADING.test("## Phase 12c — Fonts"));
  assert.ok(!LETTERED_SUBPHASE_HEADING.test("## Phase 3: Foundation"));
  assert.ok(!LETTERED_SUBPHASE_HEADING.test("## Phase 3 Bootstrap"));
  assert.ok(!LETTERED_SUBPHASE_HEADING.test("## Phase 12th: Twelfth"));
});
