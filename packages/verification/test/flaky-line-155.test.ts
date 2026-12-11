/**
 * T072 of spec 155, US3 — the `flaky` line (F155-FR-031), on
 * `renderFailureSummary` of `packages/verification/src/summary/failure-summary.ts`:
 * a failed command whose check result carries F148-FR-016's `flaky`
 * condition — the two observed results, in the batch and alone — prints
 * `flaky: [<batch>, <alone>]` in its section; a command without the
 * condition prints no such line.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { flakyLineOf, renderFailureSummary } from "../src/summary/failure-summary.ts";

const command = (over: Record<string, unknown>): Record<string, unknown> => ({
  commandId: "cmd-1",
  executable: "node",
  args: ["--test"],
  cwd: "/w",
  exitCode: 1,
  stdout: "",
  stderr: "",
  passed: false,
  ...over,
});

test("T072 a flaky command prints `flaky: [<batch>, <alone>]` in its section", () => {
  const text = renderFailureSummary({
    commands: [
      command({
        commandId: "flaky-one",
        flaky: true,
        rerun: { at: "alone", exitCode: 0, signal: null, passed: true },
        observedResults: [
          { at: "in the batch", exitCode: 1, signal: null, passed: false },
          { at: "alone", exitCode: 0, signal: null, passed: true },
        ],
      }),
      command({ commandId: "plain-one", stdout: "FAILED a\n" }),
    ],
  });
  const flakySection = text.slice(text.indexOf("### flaky-one"), text.indexOf("### plain-one"));
  const plainSection = text.slice(text.indexOf("### plain-one"));
  assert.match(flakySection, /^flaky: \[exit 1, exit 0\]$/mu, `the flaky line: ${flakySection}`);
  // The line stands in the command's section, after its argument line.
  assert.ok(
    flakySection.indexOf("`node --test`") < flakySection.indexOf("flaky: [exit 1, exit 0]"),
    "after the argument line",
  );
  assert.ok(!plainSection.includes("flaky:"), `a command without the condition: ${plainSection}`);
  assert.equal(
    flakyLineOf(command({ commandId: "c" })),
    undefined,
    "no line without the condition",
  );
  assert.equal(
    flakyLineOf(command({ flaky: false, rerun: { at: "alone", exitCode: 0, passed: true } })),
    undefined,
    "a rerun alone that agreed carries no line",
  );
  // A command ended at its limit alone: the signal is the observed result.
  assert.equal(
    flakyLineOf(
      command({
        flaky: true,
        observedResults: [
          { at: "in the batch", exitCode: 1, signal: null, passed: false },
          { at: "alone", exitCode: null, signal: "TIMEOUT", passed: false },
        ],
      }),
    ),
    "flaky: [exit 1, signal TIMEOUT]",
  );
});
