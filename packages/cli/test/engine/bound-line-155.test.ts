/**
 * T065 — the bound line of spec 155 on FX-155-BOUND (F155-FR-021, -024,
 * F155-SC-013; T063, T064).
 *
 * The stub engine on `tests/fixtures/155/bound/`, through the REAL
 * configuration (`config.yaml` of the fixture's private `HOME`), and the REAL
 * dry run of `launch --dry-run` (`launchCommand` → `dryRun` of
 * `packages/pipeline/src/contract/launch/dry-run.ts`, over a promoted launch
 * contract of the fixture):
 *
 * - with the switch `budget.lever.bound` off (the fixture's default) neither
 *   the launch nor the dry run prints a bound line;
 * - with the switch on, both print the SAME line — the quickstart's line: per
 *   attempt 1 proposer pass, ≤1 critic completion, ≤1 diagnostician call on a
 *   rejected attempt, multiplier 1 — and the launch prints it once;
 * - with a lever on (the pin `budget.lever.bound.diagnosticianCalls` above
 *   its default), the announced multiplier equals the declared count of its
 *   calls, and the record is the `specstride.lever-bound/1` record;
 * - under `parity` neither prints, whatever the switch asks.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";

import { launchCommand } from "../../src/commands/launch.ts";
import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { boundLinesOf, validatedContractOf } from "./bound-155-helpers.ts";

const QUICKSTART_LINE =
  "bound: per attempt 1 proposer pass, ≤1 critic completion, ≤1 diagnostician call on a rejected attempt; " +
  "multiplier 1";

/** The dry run of `launch --dry-run` on the fixture's work dir, through the real dry run. */
async function dryRunLinesOf(work: string): Promise<readonly string[]> {
  const contractFile = validatedContractOf(work, `${work}/specs/001-one/tasks.md`);
  const lines: string[] = [];
  const result = await launchCommand(["--mode", "dry-run"], {
    print: (line) => lines.push(line),
    workspaceRealPath: work,
    dryRunInput: { contractFile, root: work },
  });
  assert.equal(result.exit, 0, lines.join("\n"));
  assert.ok(
    lines.some((line) => line.startsWith("[SPECSTRIDE-DRY-RUN]")),
    lines.join("\n"),
  );
  return lines;
}

test("T065 with the switch off, neither the launch nor the dry run prints a bound line", async () => {
  const f = fixture155("bound", { captureOutput: true });
  try {
    const exit = await f.run();
    assert.equal(exit, 2, "the fixture ends at the reject limit");
    assert.deepEqual(boundLinesOf(f.output()), []);
    assert.deepEqual(boundLinesOf((await dryRunLinesOf(f.work)).join("\n")), []);
  } finally {
    f.restore();
  }
});

test("T065 with the switch on, the launch and the dry run print the same quickstart line", async () => {
  const f = fixture155("bound", {
    captureOutput: true,
    extraConfig: { "budget.lever.bound": true },
  });
  try {
    // The fixture's project configuration lowers the bound to 0 diagnostician
    // calls; the user file here asks the switch on over the fixture's own
    // `config.json`, whose 0 is the user layer too: the line states 0.
    const exit = await f.run();
    assert.equal(exit, 2);
    const launchLines = boundLinesOf(f.output());
    assert.equal(launchLines.length, 1, "printed once at launch");
    const dryLines = boundLinesOf((await dryRunLinesOf(f.work)).join("\n"));
    assert.equal(dryLines.length, 1, dryLines.join("\n"));
    assert.equal(dryLines[0], launchLines[0]);
    assert.match(
      launchLines[0] as string,
      /^bound: per attempt 1 proposer pass, ≤1 critic completion, ≤0 diagnostician calls on a rejected attempt; multiplier 1; run ≤\d+ calls, cost unknown$/,
    );
    assert.doesNotMatch(launchLines[0] as string, /token/i);
  } finally {
    f.restore();
  }
});

test("T065 at the default bound the line is the quickstart's, and with a lever on the multiplier is its declared count", async () => {
  const f = fixture155("bound", {
    captureOutput: true,
    extraConfig: { "budget.lever.bound": true, "budget.lever.bound.diagnosticianCalls": 1 },
  });
  try {
    await f.run();
    const launchLines = boundLinesOf(f.output());
    assert.equal(launchLines.length, 1);
    assert.ok((launchLines[0] as string).startsWith(`${QUICKSTART_LINE};`), launchLines[0]);
    const dryLines = boundLinesOf((await dryRunLinesOf(f.work)).join("\n"));
    assert.deepEqual(dryLines, launchLines);

    // The lever on: the pin raises the diagnostician's calls per attempt to 3.
    const g = fixture155("bound", {
      captureOutput: true,
      extraConfig: { "budget.lever.bound": true, "budget.lever.bound.diagnosticianCalls": 3 },
    });
    try {
      await g.run();
      const lines = boundLinesOf(g.output());
      assert.equal(lines.length, 1);
      assert.match(
        lines[0] as string,
        /≤3 diagnostician calls on a rejected attempt; multiplier 3/,
      );
      // The declared count of the lever's calls IS the multiplier (F155-FR-024).
      assert.match(
        lines[0] as string,
        /; lever budget\.lever\.bound\.diagnosticianCalls: 3 calls per attempt, cost unknown$/,
      );
      assert.deepEqual(boundLinesOf((await dryRunLinesOf(g.work)).join("\n")), lines);
    } finally {
      g.restore();
    }
  } finally {
    f.restore();
  }
});

test("T065 under parity neither prints, with the switch asked on", async () => {
  const f = fixture155("bound", {
    captureOutput: true,
    profile: "parity",
    extraConfig: { "budget.lever.bound": true },
  });
  try {
    await f.run();
    assert.deepEqual(boundLinesOf(f.output()), []);
    const lines = await dryRunLinesOf(f.work);
    assert.deepEqual(boundLinesOf(lines.join("\n")), []);
  } finally {
    f.restore();
  }
});
