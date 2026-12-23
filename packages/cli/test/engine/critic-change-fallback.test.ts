/**
 * REGRESSION (014 phase 3+3b+3c, 2026-12-23) — the per-task critic evidence
 * renders named files whole, so two 37 KB files filled the 200 KB block and
 * `index.css` plus five changed test files were named NOT-SHOWN; the critic
 * marked every task on them UNMET for "not shown", two attempts in a row.
 * Where the whole diff fits uncut, it now stands in for the per-task view.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { criticChangeTextOf, PER_TASK_FALLBACK_NOTE } from "../../src/engine/run-feature.ts";

test("every path shown: the per-task view stands, with the spec docs after it", () => {
  let called = false;
  const text = criticChangeTextOf({ text: "## Task T1\n", notShown: [] }, "DOCS", () => {
    called = true;
    return "diff";
  });
  assert.equal(text, "## Task T1\nDOCS");
  assert.equal(called, false, "the whole change is not even computed");
});

test("paths left out and the whole change fits: the whole change is shown", () => {
  const text = criticChangeTextOf(
    { text: "## Task T1\n## NOT-SHOWN\n- ui/src/index.css\n", notShown: ["ui/src/index.css"] },
    "DOCS",
    () => "DOCS\ndiff --git a/ui/src/index.css b/ui/src/index.css\n",
  );
  assert.ok(text.startsWith(PER_TASK_FALLBACK_NOTE));
  assert.ok(text.includes("diff --git a/ui/src/index.css"));
  assert.ok(!text.includes("NOT-SHOWN"));
});

test("paths left out but the whole change is cut too: the per-task view stands", () => {
  const big = `${"x".repeat(200_001)}\n[the change was cut here at 200000 bytes]`;
  const text = criticChangeTextOf({ text: "PER-TASK", notShown: ["a"] }, "DOCS", () => big);
  assert.equal(text, "PER-TASKDOCS");
});
