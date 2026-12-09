/**
 * T116 of spec 155 — the admission of a phase after a blocked one, and the
 * end of the run (F155-FR-041, -042; PA-1, PA-2, PA-8, PA-9): a PURE TABLE
 * (`PHASE_ADMISSION_TABLE`, the byte-pinned copy of the spec's rule table;
 * F155-FR-003: the decision is a table with a rule id, living in core — the
 * composition root only wires it).
 *
 *  - PA-1: an effective dependency of the phase ended `blocked` or was
 *    skipped (PA-1 of its own) → SKIP, with the reason `prerequisite-blocked`
 *    (proposed); the phase is never worked as if its prerequisite were met.
 *  - PA-2: otherwise → RUN.
 *  - PA-9: at the end of the run, a phase was blocked → the run ends
 *    `halt-blocked-on-human`, never all-approved (§E.2: `finished` means
 *    every phase approved).
 *  - PA-8: the end of a run without a blocked phase → as-is.
 *
 * The dependency set of a phase is what the caller hands in (`dependencies`):
 * the composition root reads it through the canonical model. The skip
 * propagates: a dependency that PA-1 skipped disqualifies too.
 *
 * Pure: no I/O, no clock, no randomness, no model.
 */

import { evaluateTable, loadTable, type LoadedTable } from "@specstride/kernel";

import { PHASE_ADMISSION_TABLE } from "../stop/tables.ts";

/** The decision point of the phase-admission table. */
export const PHASE_ADMISSION_POINT = "engine.phase-admission" as const;

/** The rule ids of the PA table. */
export type PhaseAdmissionRuleId = "PA-1" | "PA-2" | "PA-8" | "PA-9";

/** The choices of the PA table. */
export type PhaseAdmissionChoice = "run" | "skip" | "halt-blocked-on-human" | "as-is";

/** A phase that ended without an approval and did not end the run. */
export type EndedPhase = {
  readonly phase: number;
  readonly outcome: "blocked" | "skipped";
  /** The reason of a skip (PA-1: `prerequisite-blocked`, proposed). */
  readonly reason?: string | undefined;
};

/** The reason PA-1 skips a phase for (proposed, CQ-155-16). */
export const PREREQUISITE_BLOCKED = "prerequisite-blocked" as const;

/** What the table is asked about one phase. */
export type PhaseAdmissionFacts = {
  readonly phase: number;
  /** True at the END of the run (PA-8, PA-9); false before a phase runs. */
  readonly runEnded: boolean;
  /** The effective dependencies of the phase, as the canonical model gives them. */
  readonly dependencies: readonly number[];
  /** The phases that ended without an approval so far, in order. */
  readonly ended: readonly EndedPhase[];
};

/** The verdict of the table, with the rule id that gave it. */
export type PhaseAdmissionVerdict = {
  readonly choice: PhaseAdmissionChoice;
  readonly ruleId: PhaseAdmissionRuleId;
};

const LOADED: LoadedTable = loadTable(PHASE_ADMISSION_TABLE);

/** True where a phase ended `blocked` or was skipped (PA-1's signal). */
export function endedWithoutApproval(phase: number, ended: readonly EndedPhase[]): boolean {
  return ended.some((one) => one.phase === phase);
}

/** The dependencies of a phase that ended blocked or were skipped. */
export function blockedOrSkippedDependenciesOf(
  dependencies: readonly number[],
  ended: readonly EndedPhase[],
): readonly number[] {
  return dependencies.filter((dependency) => endedWithoutApproval(dependency, ended));
}

/** The answer of the admission seam of the run loop: run, or skip with a reason. */
export type PhaseAdmission = "run" | { readonly skip: string };

/**
 * F155-FR-041, -042 — the decision of the PA table over the facts of one
 * phase. The same facts give the same verdict, with its rule id.
 */
export function phaseAdmissionOf(facts: PhaseAdmissionFacts): PhaseAdmissionVerdict {
  const decision = evaluateTable(LOADED, PHASE_ADMISSION_POINT, {
    anEffectiveDependencyBlockedOrSkipped:
      blockedOrSkippedDependenciesOf(facts.dependencies, facts.ended).length > 0,
    runEnded: facts.runEnded,
    aPhaseWasBlocked: facts.ended.some((one) => one.outcome === "blocked"),
  });
  return Object.freeze({
    choice: decision.choice as PhaseAdmissionChoice,
    ruleId: decision.ruleId as PhaseAdmissionRuleId,
  });
}

/**
 * The admission of one phase before it runs (PA-1, PA-2): `run`, or the skip
 * with its reason. The table decides; this only shapes its answer.
 */
export function admissionOfPhase(
  phase: number,
  dependencies: readonly number[],
  ended: readonly EndedPhase[],
): PhaseAdmission {
  const verdict = phaseAdmissionOf({ phase, runEnded: false, dependencies, ended });
  return verdict.choice === "skip" ? Object.freeze({ skip: PREREQUISITE_BLOCKED }) : "run";
}
