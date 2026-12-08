/**
 * T061 — `roleCallsCeilingOf(ceilings, role)`, the `calls` ceiling of a role
 * for the lever bound of spec 155 (F155-FR-020).
 *
 * Every lever that adds a model call is counted under the ceilings of F127-FR-024
 * at role scope (`budget.role.<role>.calls`, `ceilings.ts` `DIMENSIONS_BY_SCOPE`
 * :93) and at run scope (`budget.run.calls`). The reader answers the tightest
 * active limit of the two, `null` where none is active (0, absent or not finite
 * is OFF, F127-FR-024), and reads no other dimension, no other role and no soft
 * budget. The run-scope ceiling is read for every role; a role-scope ceiling
 * narrows its role alone. The result agrees with `evaluateCeilings`: the
 * ceiling the reader names is the one that exhausts first.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  CALLS_IS_A_CAP_OF_SPEND,
  DIMENSIONS_BY_SCOPE,
  emptyLedger,
  evaluateCeilings,
  roleCallsCeilingOf,
  type Ceiling,
} from "../../src/budget/index.ts";

const role = (name: string, limit: number | null): Ceiling => ({
  scope: "role",
  role: name,
  dimension: "calls",
  limit,
});
const run = (limit: number | null): Ceiling => ({ scope: "run", dimension: "calls", limit });

test("T061 the `calls` dimension stands at role scope and at run scope (§Q.3, :93)", () => {
  assert.ok(DIMENSIONS_BY_SCOPE.role.includes("calls"));
  assert.ok(DIMENSIONS_BY_SCOPE.run.includes("calls"));
  assert.equal(CALLS_IS_A_CAP_OF_SPEND, true);
});

test("T061 no active ceiling: null, never 0 and never a number", () => {
  assert.equal(roleCallsCeilingOf([], "diagnostician"), null);
  assert.equal(roleCallsCeilingOf([role("diagnostician", 0), run(0)], "diagnostician"), null);
  assert.equal(
    roleCallsCeilingOf([role("diagnostician", null), run(Number.NaN)], "diagnostician"),
    null,
  );
});

test("T061 a role-scope ceiling is read for its role alone; the run-scope ceiling for every role", () => {
  const ceilings = [role("diagnostician", 3)];
  assert.equal(roleCallsCeilingOf(ceilings, "diagnostician"), 3);
  assert.equal(roleCallsCeilingOf(ceilings, "critic"), null);
  assert.equal(roleCallsCeilingOf([run(12)], "diagnostician"), 12);
  assert.equal(roleCallsCeilingOf([run(12)], "critic"), 12);
});

test("T061 the tightest active limit of the two scopes wins", () => {
  assert.equal(roleCallsCeilingOf([role("diagnostician", 3), run(12)], "diagnostician"), 3);
  assert.equal(roleCallsCeilingOf([role("diagnostician", 30), run(12)], "diagnostician"), 12);
  assert.equal(roleCallsCeilingOf([role("critic", 2), run(12)], "diagnostician"), 12);
  // An off ceiling narrows nothing.
  assert.equal(roleCallsCeilingOf([role("diagnostician", 0), run(12)], "diagnostician"), 12);
  assert.equal(roleCallsCeilingOf([role("diagnostician", 3), run(null)], "diagnostician"), 3);
});

test("T061 another dimension and the soft budget are not read", () => {
  const other: Ceiling[] = [
    { scope: "role", role: "diagnostician", dimension: "tokens", limit: 5 },
    { scope: "role", role: "diagnostician", dimension: "costUsd", limit: 5 },
    { scope: "run", dimension: "phaseAttempts", limit: 5 },
    { scope: "run", dimension: "wallClock", limit: 5 },
    { scope: "role", role: "diagnostician", dimension: "softTokens", limit: 5 },
  ];
  assert.equal(roleCallsCeilingOf(other, "diagnostician"), null);
});

test("T061 the ceiling the reader names is the one evaluateCeilings exhausts first", () => {
  const ledger = emptyLedger("run-155");
  const ceilings = [role("diagnostician", 30), run(12)];
  const named = roleCallsCeilingOf(ceilings, "diagnostician");
  assert.equal(named, 12);
  const evaluation = evaluateCeilings(ceilings, { ledger });
  const active = evaluation.readings.filter((reading) => reading.active);
  assert.equal(Math.min(...active.map((reading) => reading.limit as number)), named);
  assert.equal(evaluation.exhausted.length, 0);
});
