/**
 * T057, T059, T060 — the lever bound of spec 155 (US2; F155-FR-019, -020,
 * -021, -022, -023, -024, -072).
 *
 * `leverBoundOf(facts)` is the decision of the pure table `LEVER_BOUND_TABLE`
 * (`packages/core/data/lever-bound-table.json`, point `lever.bound`), row by row:
 *
 * - LB-0: no bound declared → `no-bound` (every lever is opt-in, F155-FR-019);
 * - LB-4: a hard ceiling reached → `budget-cap` (F155-FR-020), whatever else;
 * - LB-1: a call that is not optional → `allow`;
 * - LB-2: the role's count and the run's count both below the bound → `allow`;
 * - LB-3: otherwise → `refuse-warn` (the narrowing; nothing pauses, F155-FR-023).
 *
 * `leverBoundRecordOf(config)` is the `specstride.lever-bound/1` record: the
 * default layer's per-attempt counts, the levers that are on, the multiplier
 * against the serial loop (1 with no lever; the declared count of a lever's
 * calls, F155-FR-024) and the run bound. `boundLineOf(record)` is the one
 * terse line, and it holds no token field (F155-FR-022, -072). The record and
 * the line are validated against the shipped schema with Ajv, and the
 * validator is shown to refuse what the schema forbids.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { Ajv2020 } from "ajv/dist/2020.js";
import leverBoundSchema from "@specstride/contracts/schemas/155/lever-bound.schema.json" with { type: "json" };
import {
  LEVER_BOUND_SCHEMA,
  LEVER_BOUND_POINT,
  boundLineOf,
  leverBoundOf,
  leverBoundRecordOf,
} from "../src/lever/bound.ts";
import { LEVER_BOUND_TABLE } from "../src/lever/tables.ts";

type Facts = Parameters<typeof leverBoundOf>[0];

const ALL_FALSE: Facts = Object.freeze({
  boundDeclared: false,
  callIsOptional: false,
  roleCountBelowBound: false,
  runCountBelowBound: false,
  hardCeilingReached: false,
});

test("T057 LB-0: with no bound declared the choice is no-bound, whatever else is true", () => {
  const decision = leverBoundOf({ ...ALL_FALSE, callIsOptional: true, hardCeilingReached: true });
  assert.deepEqual(decision, { choice: "no-bound", ruleId: "LB-0" });
});

test("T057 LB-4: a hard ceiling reached is budget-cap, before any other row (F155-FR-020)", () => {
  for (const callIsOptional of [true, false]) {
    const decision = leverBoundOf({
      ...ALL_FALSE,
      boundDeclared: true,
      callIsOptional,
      roleCountBelowBound: true,
      runCountBelowBound: true,
      hardCeilingReached: true,
    });
    assert.deepEqual(decision, { choice: "budget-cap", ruleId: "LB-4" });
  }
});

test("T057 LB-1: a call that is not optional is allowed under a declared bound", () => {
  const decision = leverBoundOf({ ...ALL_FALSE, boundDeclared: true, callIsOptional: false });
  assert.deepEqual(decision, { choice: "allow", ruleId: "LB-1" });
});

test("T057 LB-2: an optional call below the bound at role scope and at run scope is allowed", () => {
  const decision = leverBoundOf({
    ...ALL_FALSE,
    boundDeclared: true,
    callIsOptional: true,
    roleCountBelowBound: true,
    runCountBelowBound: true,
  });
  assert.deepEqual(decision, { choice: "allow", ruleId: "LB-2" });
});

test("T057 LB-3: an optional call at the bound, at either scope, is refused with a warning (F155-FR-023)", () => {
  for (const facts of [
    { roleCountBelowBound: false, runCountBelowBound: true },
    { roleCountBelowBound: true, runCountBelowBound: false },
    { roleCountBelowBound: false, runCountBelowBound: false },
  ]) {
    const decision = leverBoundOf({
      ...ALL_FALSE,
      boundDeclared: true,
      callIsOptional: true,
      ...facts,
    });
    assert.deepEqual(decision, { choice: "refuse-warn", ruleId: "LB-3" }, JSON.stringify(facts));
  }
});

test("T057 every rule id of the table is a row the decision can fire", () => {
  const rowIds = LEVER_BOUND_TABLE.rows[LEVER_BOUND_POINT].map((row) => row.ruleId).sort();
  assert.deepEqual(rowIds, ["LB-0", "LB-1", "LB-2", "LB-3", "LB-4"]);
});

const DEFAULT = Object.freeze({
  diagnosticianCalls: 1,
  levers: Object.freeze([]),
  runCalls: 9,
  runCostUsd: null,
});

test("T059 the default layer's record: 1 proposer pass, at most 1 critic completion, at most 1 diagnostician call, multiplier 1", () => {
  const record = leverBoundRecordOf(DEFAULT);
  assert.equal(record.schema, LEVER_BOUND_SCHEMA);
  assert.equal(LEVER_BOUND_SCHEMA, "specstride.lever-bound/1");
  assert.deepEqual(record.perAttempt, { proposer: 1, critic: 1, diagnostician: 1 });
  assert.deepEqual(record.levers, []);
  assert.equal(record.multiplier, 1);
  assert.deepEqual(record.runBound, { calls: 9, costUsd: null });
  assert.ok(["LB-0", "LB-1", "LB-2", "LB-3", "LB-4"].includes(record.ruleId));
});

test("T059 a lever on: the multiplier equals the declared count of its calls (F155-FR-024)", () => {
  const lever = {
    key: "loop.critic.panel",
    role: "critic" as const,
    callsPerAttempt: 3,
    costUsdPerCall: 0.02,
  };
  const record = leverBoundRecordOf({ ...DEFAULT, levers: [lever] });
  assert.deepEqual(record.levers, [lever]);
  assert.equal(record.multiplier, 3);
  const line = boundLineOf(record);
  assert.match(line, /lever loop\.critic\.panel: 3 calls per attempt/);
  assert.match(line, /multiplier 3/);
  // Two levers: the multiplier is the sum of their declared calls.
  const two = leverBoundRecordOf({
    ...DEFAULT,
    levers: [lever, { key: "k2", role: "diagnostician", callsPerAttempt: 2, costUsdPerCall: null }],
  });
  assert.equal(two.multiplier, 5);
});

test("T059 the bound a consumer raised: the diagnostician's declared count is the record's", () => {
  const record = leverBoundRecordOf({ ...DEFAULT, diagnosticianCalls: 2 });
  assert.deepEqual(record.perAttempt, { proposer: 1, critic: 1, diagnostician: 2 });
  // A cost unknown is null, never invented (F155-FR-022).
  assert.equal(record.runBound.costUsd, null);
  const withCost = leverBoundRecordOf({ ...DEFAULT, runCostUsd: 1.5 });
  assert.deepEqual(withCost.runBound, { calls: 9, costUsd: 1.5 });
});

test("T059 the record validates against specstride.lever-bound/1, and the schema refuses a token field", () => {
  const validate = new Ajv2020({ strict: true, allErrors: true }).compile(leverBoundSchema);
  for (const record of [
    leverBoundRecordOf(DEFAULT),
    leverBoundRecordOf({
      ...DEFAULT,
      diagnosticianCalls: 0,
      levers: [{ key: "k", role: "diagnostician", callsPerAttempt: 1, costUsdPerCall: null }],
    }),
  ]) {
    assert.ok(validate(record), JSON.stringify(validate.errors));
    assert.equal(Object.keys(record).includes("token"), false);
  }
  assert.equal(validate({ ...leverBoundRecordOf(DEFAULT), token: 1000 }), false);
});

test("T060 the line: one terse line, the counts per attempt and the multiplier, and no token", () => {
  const record = leverBoundRecordOf(DEFAULT);
  const line = boundLineOf(record);
  assert.equal(typeof line, "string");
  assert.equal(line.includes("\n"), false, "one line");
  assert.equal(
    line,
    "bound: per attempt 1 proposer pass, ≤1 critic completion, ≤1 diagnostician call on a rejected attempt; " +
      "multiplier 1; run ≤9 calls, cost unknown",
  );
  // No token field, in the line nor in any key of the record (F155-FR-022, -072).
  assert.doesNotMatch(line, /token/i);
  assert.equal(/token/i.test(JSON.stringify(record)), false);
});

test("T060 the line states a lever's calls and its cost, never a token count", () => {
  const record = leverBoundRecordOf({
    ...DEFAULT,
    diagnosticianCalls: 0,
    runCostUsd: 2,
    levers: [
      { key: "loop.critic.panel", role: "critic", callsPerAttempt: 2, costUsdPerCall: 0.02 },
      { key: "k2", role: "diagnostician", callsPerAttempt: 1, costUsdPerCall: null },
    ],
  });
  assert.equal(record.multiplier, 3);
  const line = boundLineOf(record);
  assert.equal(
    line,
    "bound: per attempt 1 proposer pass, ≤1 critic completion, ≤0 diagnostician calls on a rejected attempt; " +
      "multiplier 3; run ≤9 calls, cost $2; lever loop.critic.panel: 2 calls per attempt, $0.02 per call; " +
      "lever k2: 1 call per attempt, cost unknown",
  );
  assert.doesNotMatch(line, /token/i);
});
