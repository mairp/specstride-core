/**
 * T124 — the same engine replay over the recorded workspace of feature 152
 * (spec 155, F155-SC-001; FX-155-REPLAY152, T020:
 * `packages/cli/test/fixtures/rejections/recorded-152-workspace/`): under
 * the rule at K = 3, with the trial ruling CQ-155-20 = A in a temporary ruling
 * record, 59 attempts against the 73 the record holds (the ledger's M1a), 3
 * phases ending by it. A count under the stated rule, never a forecast
 * (F155-FR-009). Under answer B the count is not reproduced and the test
 * says so.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  recordedWorkspace155,
  replayOf,
  shippedRulingsSha256,
  writeReplay,
} from "./replay-155-helpers.ts";

test("T124 the replay of 152 under the rule, K = 3, CQ-155-20 = A: 59 attempts against 73", (t) => {
  const shippedBefore = shippedRulingsSha256();
  const workspace = recordedWorkspace155("152");
  t.after(() => workspace.cleanup());
  workspace.rule({ "CQ-155-20": "A" });
  const record = replayOf(workspace, { switchOn: true, k: 3 });
  const written = writeReplay(record, join(workspace.root, "replay", "replay-152.json"));

  // The durable witness.
  const read = JSON.parse(readFileSync(written.path, "utf8")) as typeof record;
  assert.equal(read.attemptsUnderRule, 59);
  assert.equal(read.feature, "152-commit-backpressure");
  assert.equal(shippedRulingsSha256(), shippedBefore, "the shipped rulings-155.json is unchanged");

  // The count under the stated rule (M1a).
  assert.equal(record.k, 3);
  assert.equal(record.rulings["CQ-155-20"], "A");
  assert.equal(record.attemptsRecorded, 73, "the record holds 73 attempts");
  assert.equal(
    record.attemptsUnderRule,
    59,
    "59 attempts under the rule: a count, never a forecast",
  );
  assert.equal(record.phasesEndedByTheRule, 3, "3 phases end by the rule");
  assert.equal(record.phases.length, 7);
  assert.deepEqual(
    record.phases.map((row) => [
      row.phase,
      row.endedBy,
      row.stop?.ordinal ?? null,
      row.recordedAttempts,
      row.attemptsUnderRule,
    ]),
    [
      [1, "frozen-signature", 5, 12, 5],
      [2, "approved", null, 11, 11],
      [3, "frozen-signature", 8, 13, 8],
      [4, "approved", null, 8, 8],
      [5, "approved", null, 3, 3],
      [6, "approved", null, 4, 4],
      [7, "frozen-signature", 20, 22, 20],
    ],
  );
  // The sums over the document's own rows (an independent read path).
  assert.equal(
    record.phases.reduce((sum, row) => sum + row.attemptsUnderRule, 0),
    59,
  );
  assert.equal(
    record.phases.reduce((sum, row) => sum + row.recordedAttempts, 0),
    73,
  );
  // Every stop is on the bytes of a bare notice (KY-3A).
  for (const row of record.phases) {
    if (row.stop !== null) assert.equal(row.stop.keyRuleId, "KY-3A", `phase ${row.phase}`);
  }
  // Phase 1's run is ordinals 3 to 8 (M1): a critic rejection at 2 breaks the streak before it.
  const one = record.phases.find((row) => row.phase === 1)!;
  assert.deepEqual(
    one.attempts.map((attempt) => attempt.class),
    ["gate-death", "critic-rejected", "gate-death", "gate-death", "gate-death"],
  );
  assert.equal(one.stop?.firstOrdinal, 3);
  // Phase 7's first 17 ordinals hold no notice (M1: not comparable): each is an attempt spent,
  // none a gate death the streak counts; the run of 18 to 20 ends the phase.
  const seven = record.phases.find((row) => row.phase === 7)!;
  assert.equal(seven.attempts.filter((attempt) => attempt.class === "unclassified").length, 17);
  assert.equal(seven.stop?.firstOrdinal, 18);
});

test("T124 under answer B of CQ-155-20 the count is not reproduced: the record says so", (t) => {
  const workspace = recordedWorkspace155("152");
  t.after(() => workspace.cleanup());
  workspace.rule({ "CQ-155-20": "B" });
  const record = replayOf(workspace, { switchOn: true, k: 3 });
  assert.equal(record.phasesEndedByTheRule, 0);
  assert.equal(record.attemptsUnderRule, 73, "under B the rule spends the record's 73 attempts");
  assert.notEqual(record.attemptsUnderRule, 59, "59 is not reproduced under B");
});
