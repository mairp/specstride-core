/**
 * T068 — a project file narrows the bound and never raises it
 * (F155-FR-010, -022; T063, T064).
 *
 * On FX-155-BOUND with the switch `budget.lever.bound` on and the bound at its
 * default (1 diagnostician call per rejected attempt), a project file
 * `specstride.yaml` of the workspace that sets
 * `budget.lever.bound.diagnosticianCalls` ABOVE the default is not used — the
 * launch says so with a configuration warning and the bound line still states
 * the default — and one that sets it BELOW the default is used: the bound line
 * states the lowered count, the diagnostician's call is refused (LB-3) and no
 * diagnostician is called. The dry run reads the same value from the same
 * reader, so its line is the launch's in both cases.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { launchCommand } from "../../src/commands/launch.ts";
import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { boundLinesOf, leverRecordsOf, validatedContractOf } from "./bound-155-helpers.ts";

/** The project file of the workspace (feature 110: `specstride.yaml`, one quoted dotted key per line). */
function projectFileOf(work: string, value: number): void {
  writeFileSync(
    join(work, "specstride.yaml"),
    `schema: 1\n"budget.lever.bound.diagnosticianCalls": ${String(value)}\n`,
  );
}

async function dryRunBoundLinesOf(work: string): Promise<readonly string[]> {
  const contractFile = validatedContractOf(work, `${work}/specs/001-one/tasks.md`);
  const lines: string[] = [];
  const result = await launchCommand(["--mode", "dry-run"], {
    print: (line) => lines.push(line),
    workspaceRealPath: work,
    dryRunInput: { contractFile, root: work },
  });
  assert.equal(result.exit, 0, lines.join("\n"));
  return boundLinesOf(lines.join("\n"));
}

test("T068 a project file that raises the bound is not used; one that lowers it is", async () => {
  // --- raises: from the default 1 to 5 ------------------------------------
  const raised = fixture155("bound", {
    captureOutput: true,
    extraConfig: { "budget.lever.bound": true, "budget.lever.bound.diagnosticianCalls": 1 },
  });
  try {
    projectFileOf(raised.work, 5);
    const exit = await raised.run();
    assert.equal(exit, 2);
    const lines = boundLinesOf(raised.output());
    assert.equal(lines.length, 1);
    assert.match(lines[0] as string, /≤1 diagnostician call on a rejected attempt; multiplier 1/);
    assert.doesNotMatch(lines[0] as string, /≤5|multiplier 5/);
    // The raise is refused by the narrowing rule, with its configuration
    // warning: the trust filter of feature 110 names the project value and
    // the lower value that applies (F110-FR-018), and the line ends with the
    // rule of spec 155.
    assert.match(
      raised.output(),
      /configuration: .*`budget\.lever\.bound\.diagnosticianCalls` is set to 5, which is not stricter than .*\(1\); it was ignored and the lower value applies .*a project file lowers `budget\.lever\.bound\.diagnosticianCalls` and never raises it \(F155-FR-010\)/,
    );
    // The default held: the one diagnostician call of the run was made.
    assert.equal(raised.prompts().filter((p) => p.role === "diagnostician").length, 1);
    assert.deepEqual(
      leverRecordsOf(raised.records()).map((r) => [r.outcome, r.countsAgainst.bound]),
      [["called", 1]],
    );
    assert.deepEqual(await dryRunBoundLinesOf(raised.work), lines);
  } finally {
    raised.restore();
  }

  // --- lowers: from the default 1 to 0 ------------------------------------
  const lowered = fixture155("bound", {
    captureOutput: true,
    extraConfig: { "budget.lever.bound": true, "budget.lever.bound.diagnosticianCalls": 1 },
  });
  try {
    projectFileOf(lowered.work, 0);
    const exit = await lowered.run();
    assert.equal(exit, 2);
    const lines = boundLinesOf(lowered.output());
    assert.equal(lines.length, 1);
    assert.match(lines[0] as string, /≤0 diagnostician calls on a rejected attempt; multiplier 1/);
    assert.doesNotMatch(lines[0] as string, /≤1 diagnostician call/);
    // The lowered value is in force: every diagnostician call is refused.
    assert.equal(lowered.prompts().filter((p) => p.role === "diagnostician").length, 0);
    const records = leverRecordsOf(lowered.records());
    assert.equal(records.length, 3);
    for (const record of records) {
      assert.equal(record.outcome, "refused-bound");
      assert.equal(record.ruleId, "LB-3");
      assert.equal(record.countsAgainst.bound, 0);
    }
    assert.deepEqual(await dryRunBoundLinesOf(lowered.work), lines);
  } finally {
    lowered.restore();
  }
});
