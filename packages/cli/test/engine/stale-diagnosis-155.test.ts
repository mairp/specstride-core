/**
 * T138 — a repeated signature emits `recovery.stale-diagnosis` and ends
 * nothing (spec 155, US5; F155-FR-048; DC-1).
 *
 * On FX-155-FROZEN (the same failing test on every attempt; `markerNotOk` on,
 * so the digest names it) with `loop.diagnostician.signatureSource` on:
 *
 * - the diagnostician is called ONCE: one prompt, one `recovery.diagnosis_done`,
 *   one call record in the ledger (`called`, `test-ids`, the hash of the id);
 * - on each later gate death the signature equals the one recorded as
 *   diagnosed, and the run emits `recovery.stale-diagnosis` naming it — one
 *   per repeated gate death;
 * - nothing ends on it: no second call, one hint file, no stop trail, no
 *   `blocked` event, no halt, and the run ends exactly as with the switch off
 *   (exit 2 at the reject limit, three attempts);
 * - the record is durable: a resumed run (`--reset-counts`, which sets the
 *   counts aside) reads the ledger, emits the stale event again and still
 *   makes no call.
 *
 * The witness of "diagnosed" is the ledger on the control plane, read back
 * here: the event's `criteria` equals the signature this test derives from
 * the notice, and its hash equals the record's `signatureHash`.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { contentHash } from "@specstride/kernel/hasher";

import { failingTestIdsOf } from "../../../verification/src/summary/failing-test-ids.ts";
import { digestOf } from "./frozen-155-helpers.ts";
import {
  assertNothingPaused,
  eventsOf,
  hintOf,
  leverRecordsOf,
  noticesOf,
  phase13Fixture,
  promptsOf,
} from "./signature-155-helpers.ts";

test("T138 a repeated signature emits recovery.stale-diagnosis and ends nothing (F155-FR-048)", async () => {
  const off = phase13Fixture("frozen", { markerNotOk: true });
  let exitOff = 0;
  let attemptsOff = 0;
  try {
    exitOff = await off.run();
    attemptsOff = off.events().filter((event) => event.type === "attempt.ended").length;
  } finally {
    off.restore();
  }

  const f = phase13Fixture("frozen", { markerNotOk: true, switches: { signatureSource: true } });
  try {
    const exit = await f.run();
    const output = f.output();
    // Nothing ends on the repeat: the run is today's run.
    assert.equal(exit, exitOff);
    assert.deepEqual(digestOf(output), { exit: 2, stop: "max_rejects" });
    const attempts = f.events().filter((event) => event.type === "attempt.ended");
    assert.equal(attempts.length, attemptsOff);
    assert.equal(attempts.length, 3);
    assertNothingPaused(f, output);

    // The signature, derived here from the notices on the control plane.
    const notices = noticesOf(f, 1);
    assert.deepEqual(
      notices.map((notice) => notice.ordinal),
      [1, 2, 3],
    );
    const ids = notices.map((notice) => failingTestIdsOf(notice.text).failingTestIds);
    assert.deepEqual(ids, [
      ["src/frozen/stuck.test.ts > never passes"],
      ["src/frozen/stuck.test.ts > never passes"],
      ["src/frozen/stuck.test.ts > never passes"],
    ]);
    const signature = (ids[0] as readonly string[]).join(",");

    // One call: one prompt, one done, one hint, one made record.
    assert.equal(promptsOf(f, "diagnostician").length, 1);
    assert.deepEqual(
      eventsOf(f, "recovery.diagnosis_done").map((event) => event.attempt),
      [1],
    );
    assert.match(hintOf(f, 1) ?? "", /diagnostician hint \(attempt 1\)/u);
    const records = leverRecordsOf(f);
    assert.deepEqual(
      records.map((record) => [
        record.attempt,
        record.outcome,
        record.ruleId,
        record.signatureSource,
      ]),
      [[1, "called", "DC-4", "test-ids"]],
    );
    assert.equal(records[0]?.signatureHash, contentHash(signature));

    // The repeats say so, each one, and name the signature.
    const stale = eventsOf(f, "recovery.stale-diagnosis");
    assert.deepEqual(
      stale.map((event) => [event.phase, event.attempt, event.criteria, event.signatureSource]),
      [
        [1, 2, signature, "test-ids"],
        [1, 3, signature, "test-ids"],
      ],
    );
    // The event follows the gate death and precedes nothing that ends.
    for (const attempt of [2, 3]) {
      const types = f
        .events()
        .sort((left, right) => (left.at ?? "").localeCompare(right.at ?? ""))
        .filter((event) => event.data.attempt === attempt)
        .map((event) => event.type);
      assert.ok(types.indexOf("recovery.stale-diagnosis") > types.indexOf("attempt.ended"));
    }
    assert.equal(
      f.records().some((record) => /\/stops\//.test(record.path)),
      false,
      "no trail",
    );

    // Durable: a resumed run reads the ledger, repeats the stale event, calls nobody.
    const exit2 = await f.run(undefined, ["--reset-counts"]);
    assert.equal(exit2, 2, "the resumed run ends at its reject limit too");
    assert.equal(promptsOf(f, "diagnostician").length, 1, "still one call in all");
    const gateDeaths = f.events().filter((event) => event.type === "attempt.ended").length;
    assert.ok(gateDeaths > 3, "the resumed run ran further attempts");
    assert.equal(
      eventsOf(f, "recovery.stale-diagnosis").length,
      gateDeaths - 1,
      "one stale event per repeated gate death: the resumed ones included, since the ledger is read back",
    );
    for (const event of eventsOf(f, "recovery.stale-diagnosis"))
      assert.equal(event.criteria, signature, "every repeat names the same signature");
    assert.equal(leverRecordsOf(f).length, 1);
  } finally {
    f.restore();
  }
});

test("T138 with every switch of phase 13 off no stale-diagnosis event is written (the events are today's)", async () => {
  const f = phase13Fixture("frozen", { markerNotOk: true });
  try {
    await f.run();
    assert.deepEqual(eventsOf(f, "recovery.stale-diagnosis"), []);
    assert.equal(
      promptsOf(f, "diagnostician").length,
      1,
      "today: one call per signature all the same",
    );
    assert.deepEqual(leverRecordsOf(f), [], "and no lever record without a lever switch");
  } finally {
    f.restore();
  }
});
