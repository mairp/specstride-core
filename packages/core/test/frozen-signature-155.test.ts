/**
 * T102, T104 — THE FROZEN SIGNATURE (spec 155, US4; F155-FR-036, -037, -003):
 * the streak of a phase over durable records, and the rows of
 * `FROZEN_SIGNATURE_TABLE` (FS-0…FS-3).
 *
 *  - FS-0: the switch off → continue, whatever the records hold;
 *  - FS-1: the newest attempt is not a gate death (a critic rejection, a
 *    MALFORMED verdict, a commit block), or its notice has no key → continue;
 *  - FS-2: the last K gate deaths stand at consecutive ordinals with one key
 *    → `end-phase`, naming the key, K and the first and last ordinal;
 *  - FS-3: fewer than K consecutive equal gate deaths → continue.
 *
 * T104: a critic rejection or a commit-blocked attempt between two gate
 * deaths breaks the streak; a renamed failing test is another key, so the
 * streak breaks with it; a gap in the ordinals breaks it too.
 *
 * `keyOf` of the verification package is not importable from core (the
 * package graph), so the tests hand the keys the notices would carry — the
 * key strings `keyOf` gives under KY-1 and KY-2: the ids with the exit codes.
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  FROZEN_SIGNATURE_POINT,
  frozenSignatureOf,
  kIsWellFormed,
  noticeOrdinalsOf,
  streakOf,
  type StreakRecord,
} from "../src/stop/frozen-signature.ts";
import { FROZEN_SIGNATURE_TABLE } from "../src/stop/tables.ts";
import { REJECTION_CLASS_TABLE } from "../src/report/tables-155.ts";

/** A gate-death record of phase 1 at `ordinal`. */
const gate = (ordinal: number): StreakRecord => ({
  ordinal,
  kind: "gate-failed",
  text: `# Phase 1 deterministic verification gate rejected (attempt ${String(ordinal)})\n`,
});

/** The keys of the records, as a reader over the notices would give them. */
const keysOf =
  (
    keys: Readonly<Record<number, string | null>>,
  ): ((record: StreakRecord) => {
    readonly key: string | null;
  }) =>
  (record) => ({ key: keys[record.ordinal] ?? null });

const KEY_A = 'ids:{"ids":["src/frozen/stuck.test.ts > never passes"],"exitCodes":[1]}';
const KEY_B = 'ids:{"ids":["src/frozen/renamed.test.ts > never passes"],"exitCodes":[1]}';
const KEY_EMPTY = 'ids:{"ids":[],"exitCodes":[1]}';

test("T102 FS-0: with the switch off the stop continues, whatever the records hold", () => {
  const records = [gate(1), gate(2), gate(3)];
  const verdict = frozenSignatureOf({ switchOn: false, records, k: 3, keyOf: keysOf({}) });
  assert.deepEqual(verdict, { choice: "continue", ruleId: "FS-0" });
});

test("T102 FS-1: a newest attempt that is not a gate death, or has no key, continues", () => {
  // A critic rejection as the newest attempt.
  const rejected: StreakRecord = {
    ordinal: 4,
    kind: "critic-rejected",
    text: "# Phase 1 — critic feedback (REJECTED)",
  };
  assert.equal(streakOf([gate(1), gate(2), gate(3), rejected], 3, keysOf({})), null);
  assert.deepEqual(
    frozenSignatureOf({
      switchOn: true,
      records: [gate(1), gate(2), gate(3), rejected],
      k: 3,
      keyOf: keysOf({ 1: KEY_A, 2: KEY_A, 3: KEY_A }),
    }),
    { choice: "continue", ruleId: "FS-1" },
  );
  // A MALFORMED verdict as the newest attempt.
  const malformed: StreakRecord = { ordinal: 4, kind: "malformed" };
  assert.equal(
    frozenSignatureOf({
      switchOn: true,
      records: [gate(1), gate(2), gate(3), malformed],
      k: 3,
      keyOf: keysOf({ 1: KEY_A, 2: KEY_A, 3: KEY_A }),
    }).ruleId,
    "FS-1",
  );
  // The newest gate death has no key (KY-3B, KY-4, an open ruling).
  const noKey = frozenSignatureOf({
    switchOn: true,
    records: [gate(1), gate(2), gate(3)],
    k: 3,
    keyOf: keysOf({ 1: KEY_A, 2: KEY_A, 3: null }),
  });
  assert.deepEqual(noKey, { choice: "continue", ruleId: "FS-1" });
  // No record at all.
  assert.deepEqual(frozenSignatureOf({ switchOn: true, records: [], k: 3, keyOf: keysOf({}) }), {
    choice: "continue",
    ruleId: "FS-1",
  });
});

test("T102 FS-2: the last K gate deaths at consecutive ordinals with one key end the phase", () => {
  const records = [gate(1), gate(2), gate(3)];
  assert.deepEqual(streakOf(records, 3, keysOf({ 1: KEY_A, 2: KEY_A, 3: KEY_A })), {
    length: 3,
    key: KEY_A,
    firstOrdinal: 1,
    lastOrdinal: 3,
  });
  assert.deepEqual(
    frozenSignatureOf({
      switchOn: true,
      records,
      k: 3,
      keyOf: keysOf({ 1: KEY_A, 2: KEY_A, 3: KEY_A }),
    }),
    { choice: "end-phase", ruleId: "FS-2", key: KEY_A, k: 3, firstOrdinal: 1, lastOrdinal: 3 },
  );
  // The streak is read from the newest backwards: four equal gate deaths
  // name the last three; the order of the records is the reader's, not the streak's.
  const four = [gate(4), gate(2), gate(3), gate(1)];
  assert.deepEqual(
    frozenSignatureOf({
      switchOn: true,
      records: four,
      k: 3,
      keyOf: keysOf({ 1: KEY_A, 2: KEY_A, 3: KEY_A, 4: KEY_A }),
    }),
    { choice: "end-phase", ruleId: "FS-2", key: KEY_A, k: 3, firstOrdinal: 2, lastOrdinal: 4 },
  );
  // K = 2 fires at the second equal gate death; equal EMPTY lists with equal
  // exit codes are equal keys (KY-2, F155-FR-037 read literally).
  assert.equal(
    frozenSignatureOf({
      switchOn: true,
      records: [gate(1), gate(2)],
      k: 2,
      keyOf: keysOf({ 1: KEY_A, 2: KEY_A }),
    }).choice,
    "end-phase",
  );
  assert.equal(
    frozenSignatureOf({
      switchOn: true,
      records: [gate(1), gate(2), gate(3)],
      k: 3,
      keyOf: keysOf({ 1: KEY_EMPTY, 2: KEY_EMPTY, 3: KEY_EMPTY }),
    }).choice,
    "end-phase",
  );
});

test("T102 FS-3: fewer than K consecutive equal gate deaths continue", () => {
  const two = [gate(1), gate(2)];
  assert.deepEqual(streakOf(two, 3, keysOf({ 1: KEY_A, 2: KEY_A })), {
    length: 2,
    key: KEY_A,
    firstOrdinal: 1,
    lastOrdinal: 2,
  });
  assert.deepEqual(
    frozenSignatureOf({
      switchOn: true,
      records: two,
      k: 3,
      keyOf: keysOf({ 1: KEY_A, 2: KEY_A }),
    }),
    { choice: "continue", ruleId: "FS-3" },
  );
  // Three gate deaths whose keys differ: A, A, B — the newest's streak is one.
  const mixed = [gate(1), gate(2), gate(3)];
  assert.deepEqual(streakOf(mixed, 3, keysOf({ 1: KEY_A, 2: KEY_A, 3: KEY_B })), {
    length: 1,
    key: KEY_B,
    firstOrdinal: 3,
    lastOrdinal: 3,
  });
  assert.deepEqual(
    frozenSignatureOf({
      switchOn: true,
      records: mixed,
      k: 3,
      keyOf: keysOf({ 1: KEY_A, 2: KEY_A, 3: KEY_B }),
    }),
    { choice: "continue", ruleId: "FS-3" },
  );
  // A K that is not a whole number of at least 1 never ends a phase (F155-FR-036).
  assert.equal(kIsWellFormed(3), true);
  for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(kIsWellFormed(bad), false, `k=${String(bad)}`);
    assert.equal(streakOf([gate(1), gate(2), gate(3)], bad, keysOf({})), null);
  }
});

test("T102 the decision is the pure table's: every row is a member of the FS set, and the point is the table's", () => {
  const rows = (
    FROZEN_SIGNATURE_TABLE as unknown as {
      rows: Record<string, readonly { readonly ruleId: string; readonly choice: string }[]>;
    }
  ).rows[FROZEN_SIGNATURE_POINT];
  assert.deepEqual(
    rows.map((row) => row.ruleId),
    ["FS-0", "FS-1", "FS-2", "FS-3"],
  );
  assert.deepEqual([...new Set(rows.map((row) => row.choice))].sort(), ["continue", "end-phase"]);
  // The RC table names the gate death the streak counts (RC-1); the kinds
  // here are its notice kinds.
  assert.match(JSON.stringify(REJECTION_CLASS_TABLE), /gate-death/u);
});

test("T104 a critic rejection or a commit-blocked attempt between gate deaths breaks the streak", () => {
  const keys = keysOf({ 1: KEY_A, 2: KEY_A, 3: KEY_A, 4: KEY_A });
  // Gate deaths at 1 and 2, a critic rejection at 3, a gate death at 4: the
  // newest streak is the one gate death at 4.
  const criticBetween: StreakRecord = {
    ordinal: 3,
    kind: "critic-rejected",
    text: "# Phase 1 — critic feedback (REJECTED)",
  };
  assert.deepEqual(streakOf([gate(1), gate(2), criticBetween, gate(4)], 3, keys), {
    length: 1,
    key: KEY_A,
    firstOrdinal: 4,
    lastOrdinal: 4,
  });
  // A blocked approval commit between gate deaths breaks it the same way.
  const blockedBetween: StreakRecord = { ordinal: 3, kind: "commit-blocked" };
  assert.deepEqual(streakOf([gate(1), gate(2), blockedBetween, gate(4)], 3, keys), {
    length: 1,
    key: KEY_A,
    firstOrdinal: 4,
    lastOrdinal: 4,
  });
  assert.deepEqual(
    frozenSignatureOf({
      switchOn: true,
      records: [gate(1), gate(2), blockedBetween, gate(4)],
      k: 3,
      keyOf: keys,
    }),
    { choice: "continue", ruleId: "FS-3" },
  );
  // Two gate deaths, a rejection, then two gate deaths: K = 2 still fires on
  // the last two — the streak counts the consecutive gate deaths, and the
  // rejection before them is not one.
  const throughFive = keysOf({ 1: KEY_A, 2: KEY_A, 3: KEY_A, 4: KEY_A, 5: KEY_A });
  assert.deepEqual(streakOf([gate(1), gate(2), criticBetween, gate(4), gate(5)], 2, throughFive), {
    length: 2,
    key: KEY_A,
    firstOrdinal: 4,
    lastOrdinal: 5,
  });
});

test("T104 a renamed test makes a new key: the streak breaks with the name", () => {
  // The same test renamed between attempt 2 and 3: the keys differ, so the
  // streak at 3 is one, and the stop continues at K = 3.
  const records = [gate(1), gate(2), gate(3)];
  assert.notEqual(KEY_A, KEY_B);
  assert.deepEqual(streakOf(records, 3, keysOf({ 1: KEY_A, 2: KEY_A, 3: KEY_B })), {
    length: 1,
    key: KEY_B,
    firstOrdinal: 3,
    lastOrdinal: 3,
  });
  // A different exit code is a new key too.
  const otherExit = 'ids:{"ids":["src/frozen/stuck.test.ts > never passes"],"exitCodes":[2]}';
  assert.equal(streakOf([gate(1), gate(2)], 2, keysOf({ 1: KEY_A, 2: otherExit }))?.length, 1);
});

test("T104 a gap in the ordinals breaks the streak: ordinals are never renumbered", () => {
  const keys = keysOf({ 1: KEY_A, 2: KEY_A, 4: KEY_A });
  assert.deepEqual(streakOf([gate(1), gate(2), gate(4)], 3, keys), {
    length: 1,
    key: KEY_A,
    firstOrdinal: 4,
    lastOrdinal: 4,
  });
});

test("noticeOrdinalsOf names the notices of a phase a listing holds at its top level, and nothing else", () => {
  assert.deepEqual(
    noticeOrdinalsOf(
      [
        "phase1.1.md",
        "phase1.2.md",
        "phase2.1.md",
        "reset-2026-12-09T00-00-00-000Z",
        "phase1.10.md",
        "other.md",
      ],
      1,
    ),
    [1, 2, 10],
  );
  // A name with a path separator is not a top-level entry.
  assert.deepEqual(noticeOrdinalsOf(["reset-x/phase1.1.md", "phase1.3.md"], 1), [3]);
});
