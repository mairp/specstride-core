/**
 * T143 — at the cap no call is made, no hint is written, only a warning is
 * recorded, nothing pauses (spec 155, US5; F155-FR-049, -051; DC-2; T141, T142).
 *
 * On FX-155-MOVING with `loop.diagnostician.signatureSource` and
 * `loop.diagnostician.cap` on and the trial ruling CQ-155-24 = B (`value` 1:
 * today's one call per phase):
 *
 * 1. at the cap: the first new signature is diagnosed (one call, one hint);
 *    the second meets the cap — no diagnostician prompt, no
 *    `recovery.diagnosis_started`, the hint file is the first call's still,
 *    a `specstride.lever-call/1` record `refused-cap` under DC-2 is in the
 *    ledger (validated against the shipped schema, `countsAgainst.cap` 1),
 *    and a warning line stands on the output. Nothing pauses: no event of a
 *    pause, a block, a halt or a budget; the run goes on to the reject limit
 *    with the same three attempts and the same exit as with the cap off;
 * 2. a FAILED call (the stub diagnostician exits non-zero) writes no hint and
 *    only warns: the record says `failed`, no `hint.md` exists, the next
 *    attempt's prompt holds no hint, and the run goes on;
 * 3. with the ruling `null` (the shipped record) the switch refuses `on`: one
 *    configuration warning, no cap line at launch, no refused record — and
 *    the same when the row is answered but holds no `value`.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { Ajv2020 } from "ajv/dist/2020.js";
import leverCallSchema from "@specstride/contracts/schemas/155/lever-call.schema.json" with { type: "json" };

import { digestOf } from "./frozen-155-helpers.ts";
import {
  CAP_RULING_B,
  assertNothingPaused,
  capLinesOf,
  eventsOf,
  hintOf,
  leverRecordsOf,
  phase13Fixture,
  promptsOf,
} from "./signature-155-helpers.ts";

const MOVING = { markerNotOk: true, switches: { signatureSource: true, cap: true } } as const;

const validateLeverCall = new Ajv2020({ strict: true, allErrors: true }).compile(leverCallSchema);

test("T143 at the cap no call is made, no hint is written, only a warning is recorded, nothing pauses", async () => {
  const uncapped = phase13Fixture("moving", {
    markerNotOk: true,
    switches: { signatureSource: true },
  });
  let exitUncapped = 0;
  try {
    exitUncapped = await uncapped.run();
  } finally {
    uncapped.restore();
  }

  const f = phase13Fixture("moving", { ...MOVING, rulings: { "CQ-155-24": CAP_RULING_B } });
  try {
    const exit = await f.run();
    const output = f.output();
    assert.equal(exit, exitUncapped, "the run goes on to the same end");
    assert.deepEqual(digestOf(output), { exit: 2, stop: "max_rejects" });
    assert.equal(f.events().filter((event) => event.type === "attempt.ended").length, 3);

    // The cap line at launch: a count and a multiplier (T142, F155-FR-021).
    assert.deepEqual(capLinesOf(output), [
      "diagnostician cap: at most 1 call per phase; multiplier 1 against the serial loop's 1",
    ]);

    // One call was made (the first signature); at the cap nobody is called.
    assert.equal(promptsOf(f, "diagnostician").length, 1);
    assert.deepEqual(
      eventsOf(f, "recovery.diagnosis_started").map((event) => event.attempt),
      [1],
    );
    assert.deepEqual(eventsOf(f, "recovery.diagnosis_failed"), []);

    // No hint is written for a refused call: the hint file is the first call's still.
    const hint = hintOf(f, 1);
    assert.ok(hint !== undefined, "the one call wrote its hint");
    assert.match(hint, /# Phase 1 — diagnostician hint \(attempt 1\)/u);
    assert.equal(/attempt 2|attempt 3/u.test(hint), false);
    assert.equal(
      f.records().filter((record) => /\/hint\.md$/.test(record.path)).length,
      1,
      "one hint file",
    );

    // The ledger: the call, then the refusals, each a valid record under DC-2.
    const records = leverRecordsOf(f);
    assert.deepEqual(
      records.map((record) => [
        record.attempt,
        record.outcome,
        record.ruleId,
        record.countsAgainst.cap,
      ]),
      [
        [1, "called", "DC-4", 1],
        [2, "refused-cap", "DC-2", 1],
        [3, "refused-cap", "DC-2", 1],
      ],
    );
    for (const record of records) {
      assert.ok(validateLeverCall(record), JSON.stringify(validateLeverCall.errors));
      assert.equal(record.schema, "specstride.lever-call/1");
      assert.equal(record.role, "diagnostician");
    }
    // The refusal wrote no signature fields: nothing was diagnosed for it.
    for (const record of records.slice(1)) {
      assert.equal(record.signatureSource, undefined);
      assert.equal(record.signatureHash, undefined);
    }

    // Only a warning: one line per refused call, saying so.
    const warnings = output.split("\n").filter((line) => line.includes("diagnostician cap DC-2"));
    assert.equal(warnings.length, 2);
    for (const warning of warnings)
      assert.match(
        warning,
        /is refused \(cap 1 calls? per phase, 1 made\); no hint is written; the run goes on$/u,
      );

    // Nothing pauses and nothing ends on it.
    assertNothingPaused(f, output);
  } finally {
    f.restore();
  }
});

test("T143 a failed call writes no hint and only warns (F155-FR-049, -051)", async () => {
  const f = phase13Fixture("moving", {
    ...MOVING,
    diagnosticianFails: true,
    rulings: { "CQ-155-24": CAP_RULING_B },
  });
  try {
    const exit = await f.run();
    const output = f.output();
    assert.equal(exit, 2, "the run goes on to the reject limit");
    // The call was made and failed: one prompt, one `failed` record, no hint.
    assert.equal(promptsOf(f, "diagnostician").length, 1);
    assert.equal(hintOf(f, 1), undefined, "no hint file was written");
    assert.deepEqual(
      leverRecordsOf(f).map((record) => [record.attempt, record.outcome, record.ruleId]),
      [
        [1, "failed", "DC-4"],
        [2, "refused-cap", "DC-2"],
        [3, "refused-cap", "DC-2"],
      ],
      "a failed call is a call against the cap",
    );
    for (const record of leverRecordsOf(f))
      assert.ok(validateLeverCall(record), JSON.stringify(validateLeverCall.errors));
    // It warns — and the refusal after it warns.
    assert.match(
      output,
      /the call of the diagnostician failed: stub diagnostician: the call failed/u,
    );
    assert.equal(capLinesOf(output).length, 1);
    // No hint reaches the next attempt (F155-FR-051).
    const proposer = promptsOf(f, "proposer");
    assert.equal(proposer.length, 3);
    for (const prompt of proposer.slice(1))
      assert.equal(
        /diagnostician hint \(attempt \d+\)/u.test(prompt),
        false,
        "no hint in the next attempt",
      );
    assertNothingPaused(f, output);
  } finally {
    f.restore();
  }
});

test("T143 with the ruling CQ-155-24 null the switch refuses on: a warning, no cap line, no refusal", async () => {
  // The shipped record answers CQ-155-24 A; a trial copy opens the row (`answer: null`, `value: null`).
  const f = phase13Fixture("moving", {
    markerNotOk: true,
    switches: { signatureSource: true, cap: true },
    rulings: { "CQ-155-24": { answer: null, ruledOn: null, value: null } },
  });
  try {
    const exit = await f.run();
    const output = f.output();
    assert.equal(exit, 2);
    assert.match(
      output,
      /`loop\.diagnostician\.cap` is asked on, but the ruling CQ-155-24 is not answered .*; the switch reads off/u,
    );
    assert.deepEqual(capLinesOf(output), [], "no cap line without a cap");
    assert.equal(promptsOf(f, "diagnostician").length, 2, "uncapped: one call per new signature");
    assert.deepEqual(
      leverRecordsOf(f).map((record) => record.outcome),
      ["called", "called"],
      "no refusal is recorded",
    );
  } finally {
    f.restore();
  }
});

test("T143 an answered row that holds no value gives no cap: the switch reads off with a warning", async () => {
  const f = phase13Fixture("moving", {
    markerNotOk: true,
    switches: { signatureSource: true, cap: true },
    rulings: { "CQ-155-24": { answer: "A", ruledOn: "2026-12-09", value: null } },
  });
  try {
    await f.run();
    const output = f.output();
    assert.deepEqual(capLinesOf(output), [], "no cap line without a cap value");
    assert.match(output, /loop\.diagnostician\.cap.*CQ-155-24.*value/u);
    assert.equal(promptsOf(f, "diagnostician").length, 2);
    assert.deepEqual(
      leverRecordsOf(f).map((record) => record.outcome),
      ["called", "called"],
    );
  } finally {
    f.restore();
  }
});
