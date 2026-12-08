/**
 * T094 — MARKS ARE NEVER SELECTIONS (spec 155, US3; F155-FR-034, -004;
 * F153-FR-020, F105-FR-005), on FX-155-TAP with the stub engine: the run
 * with the marks on (`loop.digest.marks`, `loop.digest.markerNotOk`) against
 * the same run with them off, read from the engine's own event stream, the
 * control plane's records and the prompts the stub agents received.
 *
 *  - every failure COUNTS, marked or not: the red gate of attempt 1 is one
 *    red gate on the red-gate budget (`redGateCountOf` over the gate result
 *    records of the control plane gives the same count on and off, this one
 *    included), one rejection on the reject limit (the attempt ledger holds
 *    the same attempts, each ended as off), and no mark replaces an exit
 *    result: the gate result record's code and the notice's command sections
 *    are the same, with every failing test still named by the notice;
 *  - the capture record is no gate result: `phase1.base.json` is not among
 *    the records the budget counts;
 *  - NO MARK REACHES A CRITIC INPUT: every prompt the critic stub received
 *    holds none of the marks' words (`marks:`, `baseline:`, `out-of-scope`,
 *    the capture record's name), nor the notice, nor a count or a history
 *    (the governance of T036, F155-FR-004).
 *
 * No model is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";

import { redGateCountOf } from "../../../core/src/gate/red-gate-budget.ts";
import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import type { Fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { NOTICE_PATH, baselineOf } from "../../../../tests/inertness/155/baseline.ts";
import { normalise } from "../../../../tests/inertness/155/normalise.ts";
import {
  BASE,
  FLAKY,
  IN_SCOPE,
  OUTSIDE,
  firstNoticeOf,
  marksFixture,
} from "./marks-155-helpers.ts";

/** The words of a mark, as the notice spells them (data-model.md D4). */
const MARK_WORDS: readonly (readonly [string, RegExp])[] = [
  ["a mark list", /\bmarks: /u],
  ["the baseline line", /\bbaseline: /u],
  ["the baseline word", /\bbaseline\b/iu],
  ["an out-of-scope mark", /out-of-scope/u],
  ["a scope mark", /scope not derivable/u],
  ["the capture record", /\.base\.json/u],
  ["a capture line", /baseline captured|not captured/iu],
];

/** What the budget and the limit count, read from the control plane and the events. */
function countsOf(f: Fixture155): {
  readonly gateRecords: readonly string[];
  readonly redGates: number;
  readonly attempts: readonly string[];
} {
  // The gate result records of the control plane: the hashed `phase<N>.<k>.json`
  // records of `verification/`, which the red-gate budget counts — and NOT the
  // capture record `phase<N>.base.json` beside them.
  const records = f
    .records()
    .filter((record) => /\/verification\/phase\d/u.test(record.path))
    .map((record) => record.path.replace(/^.*\/verification\//u, ""));
  const gateRecords = records.filter((name) => !/\.base\.json$/u.test(name));
  // The count the engine derives (`redGateRecordsOfThePhase`, run-feature.ts):
  // each record's `exit_code` as its code.
  const held = f
    .records()
    .filter((record) => /\/verification\/phase\d+\.\d+\.json$/u.test(record.path))
    .map((record) => ({
      code: Number((JSON.parse(record.text) as { exit_code?: unknown }).exit_code),
    }));
  return {
    gateRecords,
    redGates: redGateCountOf(held),
    attempts: f
      .events()
      .filter((event) => event.type === "attempt.ended")
      .map((event) =>
        normalise(
          `${String(event.data.phase)}:${String(event.data.kind ?? event.data.outcome ?? "")}`,
        ),
      ),
  };
}

test("T094 every failure counts toward the budget or the reject limit, marked or not, and no mark reaches a critic input", async () => {
  const off = fixture155("tap");
  let offCounts: ReturnType<typeof countsOf>;
  let offExit: number;
  try {
    offExit = await off.run();
    offCounts = countsOf(off);
  } finally {
    off.restore();
  }
  const on = marksFixture();
  try {
    const exit = await on.run({ rulingsRoot: on.rulings });
    assert.equal(exit, offExit, "the run's exit code is the one with the marks off");
    assert.equal(exit, baselineOf("tap", "default").exit);
    assert.ok(
      on.records().some((r) => /verification\/phase1\.base\.json$/u.test(r.path)),
      "the capture exists",
    );

    // The marks stood: the notice carries them, and still every failing test.
    const notice = firstNoticeOf(on);
    assert.ok(notice.includes("marks: baseline "), "the baseline mark");
    assert.ok(notice.includes(`marks: out-of-scope ${OUTSIDE}`), "the out-of-scope mark");
    for (const id of [...IN_SCOPE, OUTSIDE, BASE, FLAKY])
      assert.ok(notice.includes(id), `${id} is still named`);

    // Every failure counts: the same gate result records, the same red-gate
    // count over them (the budget of F153-FR-020), the same attempts on the
    // reject limit of F105-FR-005.
    const onCounts = countsOf(on);
    assert.deepEqual(onCounts.gateRecords, offCounts.gateRecords, "the gate result records");
    assert.ok(onCounts.gateRecords.length > 0);
    assert.ok(
      !onCounts.gateRecords.some((name) => /\.base\.json$/u.test(name)),
      "the capture is no gate result",
    );
    assert.equal(
      onCounts.redGates,
      offCounts.redGates,
      "the red-gate budget counts the red gate, marked or not",
    );
    assert.ok(onCounts.redGates >= 1, "the red gate of attempt 1 is counted");
    assert.deepEqual(onCounts.attempts, offCounts.attempts, "the attempts on the reject limit");

    // No mark reaches a critic input: what the critic stub received.
    const criticPrompts = on.prompts().filter((prompt) => prompt.role === "critic");
    assert.equal(criticPrompts.length, 1, "one critic call, the passed gate's");
    for (const prompt of criticPrompts) {
      for (const [what, pattern] of MARK_WORDS) {
        assert.ok(!pattern.test(prompt.prompt), `the critic input holds no ${what}`);
      }
      assert.ok(!NOTICE_PATH.test(prompt.prompt), "no notice path");
      assert.ok(!/Failing assertions \/ tests:/u.test(prompt.prompt), "no marker list");
      assert.ok(!/^not ok /mu.test(prompt.prompt), "no TAP failure line");
      assert.ok(!/stdout \(last \d+ lines\)/u.test(prompt.prompt), "no tail of a notice");
    }
    // The records of the control plane a critic reads hold no mark either:
    // the critic input bundle, where the run wrote one.
    const criticInputs = on.records().filter((record) => /critic-input/u.test(record.path));
    for (const record of criticInputs) {
      for (const [what, pattern] of MARK_WORDS) {
        assert.ok(
          !pattern.test(record.text),
          `the critic input record ${record.path} holds no ${what}`,
        );
      }
    }
  } finally {
    on.restore();
  }
});
