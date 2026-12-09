/**
 * T139 — the diagnostician's cap per phase of spec 155 (US5; F155-FR-049,
 * -003, -021; constraint 11; CQ-155-24).
 *
 * `diagnosticianCapOf(facts)` is the decision of the pure table
 * `DIAGNOSTICIAN_CAP_TABLE` (`packages/core/data/diagnostician-cap-table.json`,
 * point `recovery.diagnostician-cap`), row by row:
 *
 * - DC-1: the signature equals the one diagnosed → `stale` (no call, the event
 *   `recovery.stale-diagnosis`; F155-FR-048), before any other row;
 * - DC-2: the calls of the phase are at the cap → `refuse-cap`;
 * - DC-3: the bound refuses → `refuse-bound`;
 * - DC-4: otherwise → `call`, recorded against the cap and the bound.
 *
 * `diagnosticianCapLineOf(cap)` is the one line the launch prints: a count and
 * a multiplier, no forecast word and no token (F155-FR-009, -021, -022). With
 * no cap declared (`null`: the ruling CQ-155-24 open) the line is absent.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { DIAGNOSTICIAN_CAP_TABLE } from "../src/lever/tables.ts";
/** The forecast words of T132 (`tests/rejections/155/wording.test.ts`), copied: a test file is not imported. */
const FORECAST_WORDS: readonly RegExp[] = [
  /\bfaster\b/i,
  /\bsave\b|\bsaved\b|\bsaving\b|\bsavings\b/i,
  /\bspeed-?up\b/i,
  /×/,
  /\bwill\b/i,
  /less time/i,
  /\bshorter\b/i,
];
import {
  DIAGNOSTICIAN_CAP_POINT,
  type DiagnosticianCapFacts,
  diagnosticianCapLineOf,
  diagnosticianCapOf,
} from "../src/lever/diagnostician-cap.ts";

type Facts = DiagnosticianCapFacts;

const NONE: Facts = Object.freeze({
  signatureDiagnosed: false,
  callsAtCap: false,
  boundRefuses: false,
});

test("T139 DC-4: a new signature under the cap, the bound allowing → call", () => {
  assert.deepEqual(diagnosticianCapOf(NONE), { choice: "call", ruleId: "DC-4" });
});

test("T139 DC-1: a signature already diagnosed is stale, before the cap and the bound (F155-FR-048)", () => {
  for (const callsAtCap of [true, false])
    for (const boundRefuses of [true, false]) {
      assert.deepEqual(
        diagnosticianCapOf({ ...NONE, signatureDiagnosed: true, callsAtCap, boundRefuses }),
        {
          choice: "stale",
          ruleId: "DC-1",
        },
      );
    }
});

test("T139 DC-2: the calls of the phase at the cap are refused, before the bound", () => {
  for (const boundRefuses of [true, false]) {
    assert.deepEqual(diagnosticianCapOf({ ...NONE, callsAtCap: true, boundRefuses }), {
      choice: "refuse-cap",
      ruleId: "DC-2",
    });
  }
});

test("T139 DC-3: a refusal of the bound refuses the call, under the cap", () => {
  assert.deepEqual(diagnosticianCapOf({ ...NONE, boundRefuses: true }), {
    choice: "refuse-bound",
    ruleId: "DC-3",
  });
});

test("T139 every one of the eight facts has a decision, and each is a row of the shipped table", () => {
  const rows = (
    DIAGNOSTICIAN_CAP_TABLE as {
      rows: Record<string, readonly { readonly ruleId: string; readonly choice: string }[]>;
    }
  ).rows[DIAGNOSTICIAN_CAP_POINT];
  assert.deepEqual(
    rows.map((row) => [row.ruleId, row.choice]),
    [
      ["DC-1", "stale"],
      ["DC-2", "refuse-cap"],
      ["DC-3", "refuse-bound"],
      ["DC-4", "call"],
    ],
  );
  for (const signatureDiagnosed of [true, false])
    for (const callsAtCap of [true, false])
      for (const boundRefuses of [true, false]) {
        const decision = diagnosticianCapOf({ signatureDiagnosed, callsAtCap, boundRefuses });
        assert.ok(
          rows.some((row) => row.ruleId === decision.ruleId && row.choice === decision.choice),
          `${JSON.stringify(decision)} is a row of the table`,
        );
      }
});

test("T139 the cap line is a count and a multiplier, names the phase scope, and forecasts nothing (F155-FR-021)", () => {
  const line = diagnosticianCapLineOf(3);
  assert.ok(line !== null);
  assert.match(line, /^diagnostician cap: /u);
  assert.match(line, /at most 3 calls? per phase/u);
  assert.match(line, /multiplier 3/u);
  assert.match(line, /serial loop'?s 1/u);
  for (const pattern of FORECAST_WORDS)
    assert.equal(
      pattern.test(line),
      false,
      `the cap line holds no forecast word ${String(pattern)}`,
    );
  assert.equal(/token/i.test(line), false);
  // A cap of 1 is today's count: the multiplier is 1.
  const one = diagnosticianCapLineOf(1);
  const zero = diagnosticianCapLineOf(0);
  assert.ok(one !== null && zero !== null);
  assert.match(one, /at most 1 call per phase/u);
  assert.match(one, /multiplier 1/u);
  // A cap narrowed to 0 refuses every call.
  assert.match(zero, /at most 0 calls per phase/u);
  assert.match(zero, /multiplier 0/u);
});

test("T139 with no cap declared (the ruling CQ-155-24 open) there is no line", () => {
  assert.equal(diagnosticianCapLineOf(null), null);
});
