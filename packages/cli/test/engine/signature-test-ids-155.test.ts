/**
 * T136 — the signature of a gate death is its failing test ids (spec 155, US5;
 * F155-FR-046, -047, -050; F155-SC-005; T135).
 *
 * On the stub engine, with `loop.diagnostician.signatureSource` on:
 *
 * 1. a gate death whose notice's digest names failing tests gets the
 *    `test-ids` signature: the canonical list of `failingTestIdsOf`, joined as
 *    F101-FR-019 joins ids, and NO all-tasks fallback (F155-SC-005). The
 *    witness is the durable call record of the ledger
 *    (`features/<slug>/lever/<n>.json`, `specstride.lever-call/1`): its
 *    `signatureSource` is `test-ids` and its `signatureHash` equals the hash
 *    of the list this test derives itself from the notice on the control
 *    plane — never from what the engine says;
 * 2. a gate death whose digest names none (a `v1` `node --test` notice, where
 *    the marker section is empty) gets `all-tasks` and the event
 *    `recovery.unmet-report-fallback` says so, as today;
 * 3. a critic rejection and a commit-blocked approval keep F101-FR-019's form:
 *    the task-id signature of the as-is form. Their call record carries no
 *    `signatureSource` (the schema's closed set has no `as-is`), the markers
 *    hold the task-id signature, and the events of the run are those of the
 *    run with the switch off, plus the stale-diagnosis event of T138.
 *
 * The test-id signature feeds the diagnostician's trigger only: the
 * accelerator still narrows to task ids (`accelerator_start.criteria`).
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { Ajv2020 } from "ajv/dist/2020.js";
import leverCallSchema from "@specstride/contracts/schemas/155/lever-call.schema.json" with { type: "json" };
import { contentHash } from "@specstride/kernel/hasher";

import { failingTestIdsOf } from "../../../verification/src/summary/failing-test-ids.ts";
import { normalise } from "../../../../tests/inertness/155/normalise.ts";
import { SIGNATURE_SEPARATOR, signatureOfUnmetCriteria } from "../../../core/src/gate/feedback.ts";
import {
  eventsOf,
  leverRecordsOf,
  markersOf,
  noticesOf,
  phase13Fixture,
} from "./signature-155-helpers.ts";

/** The signature of F101-FR-019 over a digest's failing ids: sorted, without repeats, comma-joined. */
const idsSignatureOf = (notice: string): string =>
  [...new Set(failingTestIdsOf(notice).failingTestIds)].sort().join(SIGNATURE_SEPARATOR);

const validateLeverCall = new Ajv2020({ strict: true, allErrors: true }).compile(leverCallSchema);

/** The events of a run as (type, data) pairs: what a reader can compare between two runs. */
const eventTraceOf = (f: ReturnType<typeof phase13Fixture>): readonly string[] =>
  f
    .events()
    .sort((left, right) => (left.at ?? "").localeCompare(right.at ?? ""))
    .map((event) => normalise(`${event.type} ${JSON.stringify(event.data)}`));

test("T136 a gate death whose digest names failing tests signs as the test ids: no all-tasks fallback (F155-SC-005)", async () => {
  const f = phase13Fixture("moving", { markerNotOk: true, switches: { signatureSource: true } });
  try {
    assert.equal(await f.run(), 2, "the reject limit, as today");
    const notices = noticesOf(f, 1);
    assert.deepEqual(
      notices.map((notice) => notice.ordinal),
      [1, 2, 3],
    );
    // What the digest of each notice names, read from the control plane.
    const expected = notices.map((notice) => idsSignatureOf(notice.text));
    assert.deepEqual(
      notices.map((notice) => failingTestIdsOf(notice.text).failingTestIds),
      [["src/moving/a.test.ts > a"], ["src/moving/b.test.ts > b"], ["src/moving/b.test.ts > b"]],
    );
    assert.equal(new Set(expected).size, 2, "the failing set moves once, then holds");

    // No gate death carries the all-tasks fallback (F155-FR-046, F155-SC-005).
    assert.deepEqual(eventsOf(f, "recovery.unmet-report-fallback"), []);

    // The durable witness: the ledger's call records, one per diagnostician call.
    const records = leverRecordsOf(f);
    assert.deepEqual(
      records.map((record) => [
        record.role,
        record.phase,
        record.attempt,
        record.outcome,
        record.signatureSource,
      ]),
      [
        ["diagnostician", 1, 1, "called", "test-ids"],
        ["diagnostician", 1, 2, "called", "test-ids"],
      ],
      "one call per new signature: a, then b; none where b holds",
    );
    for (const record of records)
      assert.ok(validateLeverCall(record), JSON.stringify(validateLeverCall.errors));
    // The hash is the hash of the canonical list this test derived itself.
    assert.deepEqual(
      records.map((record) => record.signatureHash),
      [contentHash(expected[0] as string), contentHash(expected[1] as string)],
    );
    assert.notEqual(
      records[0]?.signatureHash,
      contentHash(notices[0]!.text),
      "never the hash of the digest's text",
    );

    // The trigger only: the accelerator still reads the task-id signature.
    assert.deepEqual(
      eventsOf(f, "accelerator_start").map((event) => event.criteria),
      ["T001"],
    );
    assert.equal(markersOf(f, 1)?.diagnosed, "T001", "the marker stays in the task-id space");
  } finally {
    f.restore();
  }
});

test("T136 a gate death whose digest names no failing test falls back to all-tasks, and the event says so", async () => {
  const f = phase13Fixture("moving", { switches: { signatureSource: true } });
  try {
    assert.equal(await f.run(), 2);
    const notices = noticesOf(f, 1);
    assert.equal(notices.length, 3);
    for (const notice of notices)
      assert.deepEqual(
        failingTestIdsOf(notice.text).failingTestIds,
        [],
        "a v1 notice yields no id",
      );
    const fallbacks = eventsOf(f, "recovery.unmet-report-fallback");
    assert.deepEqual(
      fallbacks.map((event) => [event.phase, event.attempt, event.criteria, event.fallback]),
      [
        [1, 1, "T001", "all-tasks"],
        [1, 2, "T001", "all-tasks"],
        [1, 3, "T001", "all-tasks"],
      ],
    );
    const records = leverRecordsOf(f);
    assert.deepEqual(
      records.map((record) => [
        record.attempt,
        record.outcome,
        record.signatureSource,
        record.signatureHash,
      ]),
      [[1, "called", "all-tasks", contentHash("T001")]],
      "one call: every gate death carries the same signature",
    );
    for (const record of records)
      assert.ok(validateLeverCall(record), JSON.stringify(validateLeverCall.errors));
  } finally {
    f.restore();
  }
});

test("T136 a critic rejection keeps F101-FR-019's form: the task-id signature of the as-is form (F155-FR-047)", async () => {
  const off = phase13Fixture("frozen", { gatePasses: true, criticRejectsAlternately: true });
  let exitOff = 0;
  let traceOff: readonly string[] = [];
  try {
    exitOff = await off.run();
    traceOff = eventTraceOf(off);
  } finally {
    off.restore();
  }
  const f = phase13Fixture("frozen", {
    gatePasses: true,
    criticRejectsAlternately: true,
    switches: { signatureSource: true },
  });
  try {
    assert.equal(await f.run(), exitOff);
    // Every feedback record is a critic's REJECTED verdict: no gate death.
    const feedback = f
      .records()
      .filter((record) => /\/feedback\/phase1\.\d+\.md$/.test(record.path));
    assert.equal(feedback.length, 3);
    for (const record of feedback) assert.match(record.text, /VERDICT [0-9a-f]+: REJECTED/u);

    // The signature of each record, derived here with F101-FR-019's own function.
    const newest = feedback.sort((a, b) => (a.path < b.path ? -1 : 1)).at(-1)?.text ?? "";
    const asIs = signatureOfUnmetCriteria(newest, { knownTaskIds: ["T001"] });
    assert.equal(asIs, "T001", "the task-id form, not a test id and not a hash");

    // The markers hold that signature; no record carries a test-id source.
    assert.equal(markersOf(f, 1)?.diagnosed, "T001");
    const records = leverRecordsOf(f);
    assert.deepEqual(
      records.map((record) => [
        record.attempt,
        record.outcome,
        record.signatureSource,
        record.signatureHash,
      ]),
      [[1, "called", undefined, undefined]],
      "a call of today's form carries neither field",
    );
    for (const record of records)
      assert.ok(validateLeverCall(record), JSON.stringify(validateLeverCall.errors));

    // The run is today's run, plus the stale-diagnosis event of T138 and the fallback event's twin.
    const withoutStale = (trace: readonly string[]): readonly string[] =>
      trace.filter((line) => !line.startsWith("recovery.stale-diagnosis "));
    assert.deepEqual(withoutStale(eventTraceOf(f)), withoutStale(traceOff));
    assert.equal(eventsOf(f, "recovery.stale-diagnosis").length, 2);
  } finally {
    f.restore();
  }
});

test("T136 a commit-blocked approval keeps F101-FR-019's form (F155-FR-047)", async () => {
  const before = process.env.SPECSTRIDE_COMMIT_GATE_BEFORE_CRITIC;
  process.env.SPECSTRIDE_COMMIT_GATE_BEFORE_CRITIC = "off";
  const secret = `ghp_${"a1b2c3d4e5f6".repeat(3)}`;
  let exitOff = 0;
  let traceOff: readonly string[] = [];
  const off = phase13Fixture("frozen", { gatePasses: true, plantsSecret: secret });
  try {
    exitOff = await off.run();
    traceOff = eventTraceOf(off);
  } finally {
    off.restore();
  }
  const f = phase13Fixture("frozen", {
    gatePasses: true,
    plantsSecret: secret,
    switches: { signatureSource: true },
  });
  try {
    assert.equal(await f.run(), exitOff);
    assert.equal(exitOff, 0, "the retry commits, as today");
    // Attempt 1 was a commit-blocked approval: the gate blocked its commit.
    assert.deepEqual(
      eventsOf(f, "commit_gate.blocked").map((event) => [event.phase, event.attempt, event.rules]),
      [
        [1, 1, ["cg-github-prefix"]],
        [2, 1, ["cg-github-prefix"]],
      ],
    );
    // The corrective block: in feedback/, or set aside with the phase's
    // records once a later attempt was approved (the engine's own rule).
    const corrective = f
      .records()
      .filter((record) => /\/(feedback|set-aside\/phase1)\/phase1\.1\.md$/.test(record.path))
      .map((record) => record.text)
      .join("");
    assert.match(corrective, /commit gate blocked the approval commit/u);

    // The fallback and its event, as today; a call of today's form.
    assert.deepEqual(
      eventsOf(f, "recovery.unmet-report-fallback").map((event) => [
        event.phase,
        event.attempt,
        event.fallback,
      ]),
      [
        [1, 1, "all-tasks"],
        [2, 1, "all-tasks"],
      ],
    );
    const records = leverRecordsOf(f);
    assert.deepEqual(
      records.map((record) => [
        record.phase,
        record.attempt,
        record.outcome,
        record.signatureSource,
      ]),
      [
        [1, 1, "called", undefined],
        [2, 1, "called", undefined],
      ],
    );
    for (const record of records)
      assert.ok(validateLeverCall(record), JSON.stringify(validateLeverCall.errors));
    // The events are today's, whole.
    assert.deepEqual(eventTraceOf(f), traceOff);
  } finally {
    f.restore();
    if (before === undefined) delete process.env.SPECSTRIDE_COMMIT_GATE_BEFORE_CRITIC;
    else process.env.SPECSTRIDE_COMMIT_GATE_BEFORE_CRITIC = before;
  }
});
