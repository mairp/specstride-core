/**
 * T125 — the replay of the recorded workspace of feature 153 with every switch
 * off writes records byte-identical to today's (spec 155, F155-SC-002;
 * F155-FR-001, -045).
 *
 * The replay (`tests/rejections/155/replay-155-helpers.ts`) is run with the
 * stop off (FS-0: the order continues as before) over the copy of
 * `recorded-153-workspace/` and writes its document under the temporary
 * root. The reference is built by an independent read path from the frozen
 * record the engine kept itself — `features/<slug>/ledger.json` (the reject
 * count and the phase attempt ordinal of every phase) — serialised by the
 * same encoding. The
 * two FILES are read back from disk and compared byte for byte, no field
 * stripped: the same phases, the same number of attempts spent, each ending
 * by its approval; no frozen-signature stop, no trail, no `frozen_signature`
 * anywhere. (`writeReplay` writes the off case in today's schema, without
 * the per-attempt lists of the rule's trial.)
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  REPLAY_SCHEMA_ID,
  recordedWorkspace155,
  replayBytesOf,
  replayOf,
  writeReplay,
  type ReplayRecord,
} from "./replay-155-helpers.ts";
import { rulingOf } from "../../../packages/contracts/src/rulings/rulings-155.ts";

/**
 * The reference document: today's record, read from `features/<slug>/ledger.json`
 * alone — the reject count and the phase attempt ordinal of every phase, the
 * record the engine itself kept (the ledger's row M1a counts the approval as
 * `phaseAttemptOrdinal + 1`). No code of the replay takes part in it.
 */
function todaysRecord(workspace: ReturnType<typeof recordedWorkspace155>): ReplayRecord {
  const ledger = JSON.parse(
    readFileSync(join(workspace.control, "features", workspace.slug, "ledger.json"), "utf8"),
  ) as Record<string, { phaseAttemptOrdinal: number; rejectCount: number }>;
  const phases = Object.keys(ledger)
    .map(Number)
    .sort((left, right) => left - right)
    .map((phase) => {
      const entry = ledger[String(phase)]!;
      // The attempts the record spent: every rejection and the approval.
      assert.equal(entry.rejectCount, entry.phaseAttemptOrdinal, `phase ${phase}`);
      return {
        phase,
        recordedAttempts: entry.phaseAttemptOrdinal + 1,
        attemptsUnderRule: entry.phaseAttemptOrdinal + 1,
        endedBy: "approved" as const,
        stop: null,
        attempts: [],
      };
    });
  return {
    schema: REPLAY_SCHEMA_ID,
    fixture: "FX-155-REPLAY",
    feature: workspace.slug,
    switchOn: false,
    k: 3,
    // The two rows as the record in force answers them: the shipped record, since no copy is written.
    rulings: {
      "CQ-155-20": rulingOf("CQ-155-20")?.answer ?? null,
      "CQ-155-21": rulingOf("CQ-155-21")?.answer ?? null,
    },
    attemptsRecorded: phases.reduce((sum, row) => sum + row.recordedAttempts, 0),
    attemptsUnderRule: phases.reduce((sum, row) => sum + row.attemptsUnderRule, 0),
    phasesEndedByTheRule: 0,
    phases,
  };
}

test("T125 the replay of 153 with every switch off writes records byte-identical to today's", (t) => {
  const workspace = recordedWorkspace155("153");
  t.after(() => workspace.cleanup());
  const record = replayOf(workspace, { switchOn: false, k: 3 });
  const written = writeReplay(record, join(workspace.root, "replay-off", "replay-153.json"));
  const reference = todaysRecord(workspace);
  const referenceFile = join(workspace.root, "reference", "replay-153.json");
  mkdirSync(join(workspace.root, "reference"));
  writeFileSync(referenceFile, replayBytesOf(reference));

  const today = readFileSync(referenceFile);
  const replayed = readFileSync(written.path);

  // Today's phases: the same number, each ending by its approval at the ledger's ordinal.
  assert.equal(reference.phases.length, 29);
  assert.equal(reference.attemptsRecorded, 319);
  assert.equal(reference.attemptsUnderRule, 319);
  assert.equal(reference.phasesEndedByTheRule, 0);

  // The written replay file against today's record file: byte-identical, no field stripped.
  assert.ok(replayed.equals(today), "the written replay equals today's record, byte for byte");
  assert.ok(
    createHash("sha256").update(replayed).digest("hex") === written.sha256,
    "the written file is the document writeReplay hashed",
  );

  // No phase ends by the stop, and nothing of the feature's records appears.
  assert.equal(record.switchOn, false);
  assert.equal(record.phasesEndedByTheRule, 0);
  assert.equal(record.attemptsUnderRule, 319);
  for (const row of record.phases) {
    assert.equal(row.endedBy, "approved", `phase ${row.phase}`);
    assert.equal(row.stop, null);
    assert.equal(row.attemptsUnderRule, row.recordedAttempts);
    assert.equal(
      row.attempts.length,
      row.recordedAttempts,
      `phase ${row.phase}: every attempt spent`,
    );
    assert.equal(row.attempts[row.attempts.length - 1]!.class, "approved");
  }
  const text = replayed.toString("utf8");
  assert.doesNotMatch(text, /frozen-signature/);
  assert.doesNotMatch(text, /frozen_signature/);
  assert.doesNotMatch(text, /FS-2/);
});

test("T125 with the stop asked on but the rulings open, the record is today's", (t) => {
  // The stop is asked on under a trial copy that opens the two rows the key reads,
  // as the shipped record once held them: a bare notice has no key and the phase never ends by it.
  const workspace = recordedWorkspace155("153");
  t.after(() => workspace.cleanup());
  workspace.rule({ "CQ-155-20": null, "CQ-155-21": null });
  const off = replayOf(workspace, { switchOn: false });
  const onOpen = replayOf(workspace, { switchOn: true });
  assert.equal(onOpen.rulings["CQ-155-20"], null);
  assert.equal(
    replayBytesOf({ ...onOpen, switchOn: false }).toString("utf8"),
    replayBytesOf(off).toString("utf8"),
    "with the ruling open the on replay spends exactly the attempts of today's record",
  );
});
