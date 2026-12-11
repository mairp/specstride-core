/**
 * T115 — THE ADMISSION OF A PHASE AFTER A BLOCKED ONE (spec 155, US4;
 * F155-FR-041, -042): the failing test of `phaseAdmissionOf` and of the run
 * loop's use of it, over `PHASE_ADMISSION_TABLE` (PA-1, PA-2, PA-8, PA-9).
 *
 *  - PA-1: an effective dependency of the phase ended blocked, or was skipped
 *    by PA-1 itself → the phase is skipped with `prerequisite-blocked`;
 *  - PA-2: no such dependency → the phase runs;
 *  - PA-9: a run with a blocked phase ends `halt-blocked-on-human`, never
 *    all-approved (§E.2: `finished` means every phase approved);
 *  - PA-8: the end of a run without a blocked phase is as-is.
 *
 * The loop cases go through `runLoop` with the `phaseAdmission` seam given
 * (T116): the loop continues past a `blocked` outcome, skips what PA-1
 * refuses, and ends by PA-9 with the blocked phase's exit code, stop reason
 * and blocked reason; with the seam absent a `blocked` outcome still ends the
 * run as today (T030).
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  admissionOfPhase,
  blockedOrSkippedDependenciesOf,
  phaseAdmissionOf,
  PREREQUISITE_BLOCKED,
  type EndedPhase,
} from "../src/engine/phase-admission.ts";
import { PHASE_ADMISSION_RUN, runLoop, type RunLoopDependencies } from "../src/engine/run-loop.ts";
import type { PhaseOutcome } from "../src/engine/phase.ts";

const blocked = (phase: number): EndedPhase => ({ phase, outcome: "blocked" });
const skipped = (phase: number): EndedPhase => ({
  phase,
  outcome: "skipped",
  reason: PREREQUISITE_BLOCKED,
});

/* --- the table ---------------------------------------------------------------- */

test("T115 PA-1: an effective dependency blocked or skipped → skip", () => {
  assert.deepEqual(
    phaseAdmissionOf({ phase: 2, runEnded: false, dependencies: [1], ended: [blocked(1)] }),
    { choice: "skip", ruleId: "PA-1" },
  );
  // The skip propagates: a dependency PA-1 skipped disqualifies too.
  assert.deepEqual(
    phaseAdmissionOf({
      phase: 3,
      runEnded: false,
      dependencies: [2],
      ended: [blocked(1), skipped(2)],
    }),
    { choice: "skip", ruleId: "PA-1" },
  );
  // Only an effective dependency counts: a blocked phase the phase does not depend on.
  assert.deepEqual(
    blockedOrSkippedDependenciesOf([3], [blocked(1)]),
    [],
    "a phase that does not depend on the blocked one has no blocked dependency",
  );
});

test("T115 PA-2: otherwise → run", () => {
  assert.deepEqual(phaseAdmissionOf({ phase: 1, runEnded: false, dependencies: [], ended: [] }), {
    choice: "run",
    ruleId: "PA-2",
  });
  assert.deepEqual(
    phaseAdmissionOf({ phase: 3, runEnded: false, dependencies: [], ended: [blocked(1)] }),
    { choice: "run", ruleId: "PA-2" },
  );
  // A dependency that was APPROVED is not among the ended phases: the phase runs.
  assert.deepEqual(
    phaseAdmissionOf({ phase: 3, runEnded: false, dependencies: [1], ended: [blocked(2)] }),
    { choice: "run", ruleId: "PA-2" },
  );
  assert.equal(admissionOfPhase(3, [], [blocked(1)]), "run");
});

test("T115 PA-9: a run with a blocked phase ends halt-blocked-on-human", () => {
  assert.deepEqual(
    phaseAdmissionOf({ phase: 3, runEnded: true, dependencies: [], ended: [blocked(1)] }),
    { choice: "halt-blocked-on-human", ruleId: "PA-9" },
  );
  // The skip alone is not a blocked phase: nothing was frozen.
  assert.deepEqual(
    phaseAdmissionOf({ phase: 2, runEnded: true, dependencies: [], ended: [skipped(1)] }),
    { choice: "as-is", ruleId: "PA-8" },
  );
});

test("T115 PA-8: otherwise the end is as-is", () => {
  assert.deepEqual(phaseAdmissionOf({ phase: 1, runEnded: true, dependencies: [], ended: [] }), {
    choice: "as-is",
    ruleId: "PA-8",
  });
  assert.equal(admissionOfPhase(2, [1], []), "run");
  assert.deepEqual(admissionOfPhase(2, [1], [blocked(1)]), { skip: PREREQUISITE_BLOCKED });
});

/* --- the run loop (T116) ------------------------------------------------------ */

/** The start position of a run with nothing approved before it (F101-FR-018's path). */
const inputsOf = (phasesToRun: readonly number[]) => ({
  position: {
    startPhase: phasesToRun[0],
    origin: "derived" as const,
    phasesToRun,
    everyPhaseWasApprovedBefore: false,
    approvedBefore: [],
    integrityEvents: [],
  },
});

function depsOf(
  outcomes: Readonly<Record<number, PhaseOutcome>>,
  extra: Pick<RunLoopDependencies, "phaseAdmission"> = {},
): RunLoopDependencies & { ran: number[]; ends: string[] } {
  const ran: number[] = [];
  const ends: string[] = [];
  return {
    ran,
    ends,
    releaseVerification: () =>
      Promise.resolve({ passed: true, notRequired: true, summary: "not required" }),
    runOnePhase: (phase) => {
      ran.push(phase);
      return Promise.resolve(outcomes[phase] ?? { outcome: "approved" as const, ordinal: 1 });
    },
    emitRunEnd: (event) =>
      ends.push(`all_approved${event.phases === undefined ? "" : `:${String(event.phases)}`}`),
    writeLine: () => undefined,
    logReleaseVerification: () => undefined,
    ...extra,
  };
}

const frozenPhase: PhaseOutcome = Object.freeze({
  outcome: "blocked",
  ordinal: 3,
  exitCode: 2,
  stopReason: "frozen_signature",
  blocked: { reason: "frozen-signature", needs: "phase 1: K consecutive equal gate failures" },
});

/** The seam the composition root wires (T117): the PA table over the dependencies. */
const seamOver =
  (
    dependencies: Readonly<Record<number, readonly number[]>>,
  ): RunLoopDependencies["phaseAdmission"] =>
  (phase, ended) => {
    const verdict = admissionOfPhase(phase, dependencies[phase] ?? [], ended);
    return verdict === "run" ? PHASE_ADMISSION_RUN : verdict;
  };

test("T115/T116 with the seam the loop continues past a blocked phase and ends by PA-9", async () => {
  const deps = depsOf({ 1: frozenPhase }, { phaseAdmission: seamOver({ 1: [], 2: [1], 3: [] }) });
  const end = await runLoop({ ...inputsOf([1, 2, 3]), phaseCount: 3, time: () => "t" }, deps);
  assert.deepEqual(deps.ran, [1, 3], "phase 2 is skipped by PA-1; phase 3 runs");
  assert.equal(end.ended, "halted", "never all-approved");
  if (end.ended !== "halted") return;
  assert.equal(end.exitCode, 2);
  assert.equal(end.stopReason, "frozen_signature");
  assert.equal(end.phase, 1);
  assert.deepEqual(end.blocked, {
    reason: "frozen-signature",
    needs: "phase 1: K consecutive equal gate failures",
  });
  assert.deepEqual(end.phasesRun, [1, 3]);
  assert.deepEqual(end.skipped, [{ phase: 2, outcome: "skipped", reason: PREREQUISITE_BLOCKED }]);
  assert.deepEqual(deps.ends, [], "no `all_approved` event is emitted");
});

test("T115/T116 a blocked phase that is not the last admissible one does not end the loop early", async () => {
  const deps = depsOf(
    { 2: { ...frozenPhase, blocked: undefined } },
    { phaseAdmission: seamOver({ 1: [], 2: [], 3: [2] }) },
  );
  const end = await runLoop({ ...inputsOf([1, 2, 3]), phaseCount: 3, time: () => "t" }, deps);
  assert.deepEqual(deps.ran, [1, 2], "phase 3 depends on the frozen phase 2: skipped");
  assert.equal(end.ended, "halted");
  if (end.ended !== "halted") return;
  assert.equal(end.phase, 2);
  assert.equal(end.blocked, undefined, "no blocked reason was given: none is invented");
});

test("T115/T116 with the seam and no blocked phase the end is PA-8, as-is", async () => {
  const deps = depsOf({}, { phaseAdmission: seamOver({ 1: [], 2: [1], 3: [] }) });
  const end = await runLoop({ ...inputsOf([1, 2, 3]), phaseCount: 3, time: () => "t" }, deps);
  assert.equal(end.ended, "all-approved");
  assert.deepEqual(deps.ran, [1, 2, 3]);
  assert.deepEqual(deps.ends, ["all_approved:3"]);
});

test("T115/T116 with the seam absent a blocked outcome ends the run as today (T030)", async () => {
  const deps = depsOf({ 1: frozenPhase });
  const end = await runLoop({ ...inputsOf([1, 2, 3]), phaseCount: 3, time: () => "t" }, deps);
  assert.deepEqual(deps.ran, [1]);
  assert.equal(end.ended, "halted");
  if (end.ended !== "halted") return;
  assert.equal(end.exitCode, 2);
  assert.equal(end.stopReason, "frozen_signature");
});
