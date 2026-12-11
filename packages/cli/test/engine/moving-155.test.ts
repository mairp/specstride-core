/**
 * T146 — the independent test of US5 (spec 155; F155-SC-005, F155-FR-048;
 * quickstart.md tier B): "on FX-155-MOVING the diagnostician is called twice;
 * on FX-155-FROZEN once".
 *
 * With `loop.diagnostician.signatureSource` on and `loop.digest.markerNotOk`
 * on (so a `node --test` notice lists its `not ok` lines and its digest names
 * the failing tests):
 *
 * - FX-155-MOVING: the failing set changes once (`a`, then `b`, then `b`).
 *   The diagnostician is called TWICE — once per signature — and not on the
 *   third gate death, where the set holds (T138). Two call records stand in
 *   the ledger, `test-ids`, with two different hashes: the hashes of the two
 *   lists this test derives from the control plane's notices.
 * - FX-155-FROZEN: the failing set holds on every attempt. ONE call, one
 *   record, one hint.
 * - With the cap on too (trial ruling CQ-155-24 = A, 3): the same counts —
 *   the cap of 3 is not reached on either fixture.
 * - Under `v1` (`markerNotOk` off) a `node --test` notice names no failing
 *   test (research.md L-5), so every gate death falls back to `all-tasks`
 *   and the diagnostician is called ONCE on each fixture: the fallback and
 *   its event stand on every gate death. The two switches are one decision.
 *
 * The counts are the stub's own trace of the prompts it answered (an
 * independent read path) and the ledger on the control plane.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { contentHash } from "@specstride/kernel/hasher";

import { failingTestIdsOf } from "../../../verification/src/summary/failing-test-ids.ts";
import {
  capLinesOf,
  eventsOf,
  leverRecordsOf,
  noticesOf,
  phase13Fixture,
  promptsOf,
} from "./signature-155-helpers.ts";

/** The distinct test-id signatures of a phase's notices, in order of first appearance, each with the ordinals that carry it. */
const signaturesOf = (
  f: ReturnType<typeof phase13Fixture>,
): readonly { readonly signature: string; readonly ordinals: readonly number[] }[] => {
  const out: { signature: string; ordinals: number[] }[] = [];
  for (const notice of noticesOf(f, 1)) {
    const signature = [...new Set(failingTestIdsOf(notice.text).failingTestIds)].sort().join(",");
    if (signature === "") continue;
    const held = out.find((entry) => entry.signature === signature);
    if (held === undefined) out.push({ signature, ordinals: [notice.ordinal] });
    else held.ordinals.push(notice.ordinal);
  }
  return out;
};

test("T146 FX-155-MOVING: the diagnostician is called twice where the failing set changes once (F155-SC-005)", async () => {
  const f = phase13Fixture("moving", { markerNotOk: true, switches: { signatureSource: true } });
  try {
    assert.equal(await f.run(), 2);
    const signatures = signaturesOf(f);
    assert.deepEqual(
      signatures.map((entry) => [entry.signature, entry.ordinals]),
      [
        ["src/moving/a.test.ts > a", [1]],
        ["src/moving/b.test.ts > b", [2, 3]],
      ],
      "the failing set moves once, then holds",
    );
    // No gate death carries the all-tasks fallback (F155-SC-005).
    assert.deepEqual(eventsOf(f, "recovery.unmet-report-fallback"), []);

    // Called twice: the stub's trace and the ledger agree.
    assert.equal(promptsOf(f, "diagnostician").length, 2);
    assert.deepEqual(
      eventsOf(f, "recovery.diagnosis_done").map((event) => event.attempt),
      [1, 2],
    );
    const records = leverRecordsOf(f);
    assert.deepEqual(
      records.map((record) => [
        record.attempt,
        record.outcome,
        record.signatureSource,
        record.signatureHash,
      ]),
      signatures.map((entry) => [
        entry.ordinals[0],
        "called",
        "test-ids",
        contentHash(entry.signature),
      ]),
    );
    // Where the set holds nobody is called: the repeat only says so.
    assert.deepEqual(
      eventsOf(f, "recovery.stale-diagnosis").map((event) => [event.attempt, event.criteria]),
      [[3, "src/moving/b.test.ts > b"]],
    );
    assert.equal(capLinesOf(f.output()).length, 0, "no cap line without the cap's switch");
  } finally {
    f.restore();
  }
});

test("T146 FX-155-FROZEN: the diagnostician is called once where the failing set holds", async () => {
  const f = phase13Fixture("frozen", { markerNotOk: true, switches: { signatureSource: true } });
  try {
    assert.equal(await f.run(), 2);
    const signatures = signaturesOf(f);
    assert.deepEqual(
      signatures.map((entry) => [entry.signature, entry.ordinals]),
      [["src/frozen/stuck.test.ts > never passes", [1, 2, 3]]],
    );
    assert.deepEqual(eventsOf(f, "recovery.unmet-report-fallback"), []);
    assert.equal(promptsOf(f, "diagnostician").length, 1);
    assert.deepEqual(
      eventsOf(f, "recovery.diagnosis_done").map((event) => event.attempt),
      [1],
    );
    assert.deepEqual(
      leverRecordsOf(f).map((record) => [
        record.attempt,
        record.outcome,
        record.signatureSource,
        record.signatureHash,
      ]),
      [[1, "called", "test-ids", contentHash(signatures[0]!.signature)]],
    );
    assert.deepEqual(
      eventsOf(f, "recovery.stale-diagnosis").map((event) => event.attempt),
      [2, 3],
    );
  } finally {
    f.restore();
  }
});

test("T146 with the cap on too (CQ-155-24 = A, 3) the counts are the same: the cap is not reached", async () => {
  for (const fixture of ["moving", "frozen"] as const) {
    const expected = fixture === "moving" ? 2 : 1;
    const f = phase13Fixture(fixture, {
      markerNotOk: true,
      switches: { signatureSource: true, cap: true },
    });
    try {
      assert.equal(await f.run(), 2);
      assert.deepEqual(capLinesOf(f.output()), [
        "diagnostician cap: at most 3 calls per phase; multiplier 3 against the serial loop's 1",
      ]);
      assert.equal(promptsOf(f, "diagnostician").length, expected, fixture);
      const records = leverRecordsOf(f);
      assert.equal(records.length, expected);
      for (const record of records) {
        assert.equal(record.outcome, "called", "nothing refused under a cap of 3");
        assert.equal(record.countsAgainst.cap, 3);
      }
    } finally {
      f.restore();
    }
  }
});

test("T146 under v1 a `node --test` notice names no failing test: all-tasks on every gate death, one call (the switches are one decision)", async () => {
  for (const fixture of ["moving", "frozen"] as const) {
    const f = phase13Fixture(fixture, { switches: { signatureSource: true } });
    try {
      assert.equal(await f.run(), 2);
      assert.deepEqual(signaturesOf(f), [], "no id in any digest");
      assert.equal(eventsOf(f, "recovery.unmet-report-fallback").length, 3, fixture);
      assert.equal(promptsOf(f, "diagnostician").length, 1, fixture);
      assert.deepEqual(
        leverRecordsOf(f).map((record) => [record.outcome, record.signatureSource]),
        [["called", "all-tasks"]],
      );
    } finally {
      f.restore();
    }
  }
});
