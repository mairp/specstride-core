/**
 * T123 — the engine replay of the recorded workspace of feature 153 under the
 * rule "the phase ends at the attempt on which the K-th consecutive identical
 * rejected notice is recorded" (spec 155, F155-SC-001; the ledger's M1a).
 *
 * FX-155-REPLAY (`packages/cli/test/fixtures/rejections/recorded-153-workspace/`,
 * T019) is copied into a temporary root and replayed by
 * `tests/rejections/155/replay-155-helpers.ts`: the post-rejection order of
 * every phase over its frozen notices, the frozen-signature stop asked after
 * every rejected attempt through `frozenSignatureOf` (the FS table) and the
 * key `keyOf` makes over the KY table, K = 3. The record holds bare notices,
 * the form M1 was measured in, so the trial ruling CQ-155-20 = A is written
 * into a TEMPORARY ruling record under the temporary root and read through
 * `rulingOf`'s root: the shipped `packages/contracts/data/rulings-155.json`
 * is never written.
 *
 * What is asserted, each as a count under the stated rule and never a
 * forecast (F155-FR-009):
 * - the rule ends phases 4 and 12 at attempt 3;
 * - it ends no phase that approved within 3 attempts;
 * - 8 phases end by it (1, 3, 4, 11, 12, 15, 16, 23);
 * - 117 attempts against the 319 the record holds;
 * - under answer B of CQ-155-20 the count is NOT reproduced (the record says
 *   so: 319 against 319, no phase ends).
 *
 * The witness is durable: the replay document is written under the temporary
 * root and read back from the file; the shipped ruling record's sha256 is the
 * same before and after.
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
  type ReplayRecord,
} from "./replay-155-helpers.ts";

/** The count of the ledger's row M1a: a count, never a forecast. */
const M1A_153 = Object.freeze({ attemptsUnderRule: 117, attemptsRecorded: 319, phasesEnded: 8 });

test("T123 the replay of 153 under the rule, K = 3, CQ-155-20 = A: 117 attempts against 319", (t) => {
  const shippedBefore = shippedRulingsSha256();
  const workspace = recordedWorkspace155("153");
  t.after(() => workspace.cleanup());
  // The trial ruling: a copy under the temporary root, read through rulingOf's root.
  workspace.rule({ "CQ-155-20": "A" });
  const record = replayOf(workspace, { switchOn: true, k: 3 });
  const written = writeReplay(record, join(workspace.root, "replay", "replay-153.json"));

  // The durable witness: the file holds the document, read back byte for byte.
  const bytes = readFileSync(written.path);
  assert.ok(bytes.length > 0, "the replay document is written under the temporary root");
  assert.match(written.sha256, /^[0-9a-f]{64}$/);
  const read = JSON.parse(bytes.toString("utf8")) as ReplayRecord;
  assert.equal(read.attemptsUnderRule, record.attemptsUnderRule);
  assert.equal(read.feature, "153-loop-feedback-speed");

  // The shipped ruling record is never written (F155-FR-011).
  assert.equal(shippedRulingsSha256(), shippedBefore, "the shipped rulings-155.json is unchanged");

  // The count under the stated rule (M1a; F155-SC-001).
  assert.equal(record.k, 3);
  assert.equal(
    record.rulings["CQ-155-20"],
    "A",
    "the trial ruling is read through rulingOf's root",
  );
  assert.equal(record.switchOn, true);
  assert.equal(record.phasesEndedByTheRule, M1A_153.phasesEnded, "8 phases end by the rule");
  assert.equal(record.attemptsRecorded, M1A_153.attemptsRecorded, "the record holds 319 attempts");
  assert.equal(
    record.attemptsUnderRule,
    M1A_153.attemptsUnderRule,
    "117 attempts under the rule: a count under the stated rule, never a forecast",
  );

  // The rule fires on phases 4 and 12 at attempt 3.
  const phaseOf = (phase: number) => record.phases.find((row) => row.phase === phase)!;
  for (const phase of [4, 12]) {
    const row = phaseOf(phase);
    assert.equal(row.endedBy, "frozen-signature", `phase ${phase} ends by the rule`);
    assert.equal(row.stop?.ordinal, 3, `phase ${phase} ends at attempt 3`);
    assert.equal(row.stop?.ruleId, "FS-2");
    assert.equal(row.stop?.k, 3);
    assert.equal(row.stop?.firstOrdinal, 1);
    assert.equal(row.stop?.lastOrdinal, 3);
    assert.equal(row.attemptsUnderRule, 3);
    assert.deepEqual(
      row.attempts.map((attempt) => attempt.class),
      ["gate-death", "gate-death", "gate-death"],
    );
  }
  assert.equal(phaseOf(4).recordedAttempts, 93, "phase 4 spent 93 on record");
  assert.equal(phaseOf(12).recordedAttempts, 71, "phase 12 spent 71 on record");

  // It fires on no phase that approved within 3 attempts.
  const approvedEarly = record.phases.filter((row) => row.recordedAttempts <= 3);
  assert.ok(approvedEarly.length > 0, "the record holds phases that approved within 3 attempts");
  for (const row of approvedEarly) {
    assert.equal(row.endedBy, "approved", `phase ${row.phase} approved at ${row.recordedAttempts}`);
    assert.equal(row.stop, null, `the rule did not fire on phase ${row.phase}`);
    assert.equal(row.attemptsUnderRule, row.recordedAttempts);
  }
  // Every phase the rule did not end is approved where the record approves it.
  for (const row of record.phases) {
    if (row.endedBy === "frozen-signature") continue;
    assert.equal(row.endedBy, "approved", `phase ${row.phase}`);
    assert.equal(row.attemptsUnderRule, row.recordedAttempts);
  }

  // The 8 phases, by number and ordinal of the stop.
  const ended = record.phases.filter((row) => row.endedBy === "frozen-signature");
  assert.deepEqual(
    ended.map((row) => row.phase),
    [1, 3, 4, 11, 12, 15, 16, 23],
  );
  assert.deepEqual(
    ended.map((row) => [row.phase, row.stop?.ordinal, row.recordedAttempts, row.attemptsUnderRule]),
    [
      [1, 3, 7, 3],
      [3, 3, 8, 3],
      [4, 3, 93, 3],
      [11, 15, 27, 15],
      [12, 3, 71, 3],
      [15, 5, 7, 5],
      [16, 4, 7, 4],
      [23, 3, 21, 3],
    ],
  );

  // An independent read path: the sums over the document's own rows.
  assert.equal(
    record.phases.reduce((sum, row) => sum + row.attemptsUnderRule, 0),
    117,
  );
  assert.equal(
    record.phases.reduce((sum, row) => sum + row.recordedAttempts, 0),
    319,
  );
  assert.equal(record.phases.length, 29, "29 phases, one per approval of the record");

  // The record holds bare notices: the key of every stop is the bytes of the
  // notice (KY-3A, CQ-155-20 A), the form M1 was measured in.
  for (const row of ended) {
    assert.equal(row.stop?.keyRuleId, "KY-3A", `phase ${row.phase}`);
    assert.match(row.stop?.key ?? "", /^bytes:[0-9a-f]{64}$/);
  }
  // A phase whose gate deaths are cut by a critic rejection does not reach 3
  // before its run does (the streak is consecutive: phase 12's critic notice
  // at 12.51 is never reached; phase 11 ends at 15, after its run of 3).
  const eleven = phaseOf(11).attempts;
  assert.ok(
    eleven.some((attempt) => attempt.class !== "gate-death"),
    "phase 11's record holds other classes",
  );
});

test("T123 under answer B of CQ-155-20 the count is not reproduced: the record says so", (t) => {
  const workspace = recordedWorkspace155("153");
  t.after(() => workspace.cleanup());
  workspace.rule({ "CQ-155-20": "B" });
  const record = replayOf(workspace, { switchOn: true, k: 3 });
  // A bare notice has no key under B (KY-3B): the streak never grows, so the
  // rule ends no phase and every attempt of the record is spent.
  assert.equal(record.rulings["CQ-155-20"], "B");
  assert.equal(record.phasesEndedByTheRule, 0, "under B no phase ends by the rule");
  assert.equal(record.attemptsUnderRule, 319, "under B the rule spends the record's 319 attempts");
  assert.notEqual(
    record.attemptsUnderRule,
    M1A_153.attemptsUnderRule,
    "117 is not reproduced under B",
  );
  assert.ok(record.phases.every((row) => row.stop === null && row.endedBy === "approved"));
});

test("T123 with the ruling open (a trial copy, CQ-155-20 null) no bare notice has a key", (t) => {
  const workspace = recordedWorkspace155("153");
  t.after(() => workspace.cleanup());
  // The shipped record answers CQ-155-20 A (2026-12-10); a trial copy opens the row, as the
  // shipped record once did, so a bare notice has no key.
  workspace.rule({ "CQ-155-20": null, "CQ-155-21": null });
  const record = replayOf(workspace, { switchOn: true, k: 3 });
  assert.equal(record.rulings["CQ-155-20"], null);
  assert.equal(record.phasesEndedByTheRule, 0);
  assert.equal(record.attemptsUnderRule, 319);
});
