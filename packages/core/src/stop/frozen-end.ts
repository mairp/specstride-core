/**
 * T118 of spec 155 — the end of a run with a frozen phase, as the ruling
 * record rules it (F155-FR-039, -042; CQ-155-02, CQ-155-03): the stop reason
 * and the blocked reason are READ from the record, never written as members
 * of a closed set here.
 *
 *  - CQ-155-02 A (the owner's answer of 2026-12-06, spec.md "Clarifications"):
 *    the stop reason is the PROPOSED member `frozen_signature` of annex E
 *    §E.3, engine exit 2, transient No, `retryable` false. Under B the cause
 *    maps onto the existing `max_rejects`, with the cause in the trail.
 *  - CQ-155-03 (open): under A the PROPOSED blocked reason `frozen-signature`
 *    of annex E §E.2 leads to that stop reason; under B the existing reason
 *    the ruling names — the record's row carries it as `blockedReason`, and a
 *    row that names none ends the run as a plain halt with no blocked reason
 *    (nothing is invented; F155-FR-007).
 *
 * Both members are proposals (CQ-155-16, -22) until the owner versions them
 * into `stop-reasons.json`, §E.2 and §E.3: they appear only behind
 * `loop.stop.frozenSignature`, which is off by default and under `parity`.
 */

/** The PROPOSED stop reason of §E.3 (CQ-155-02 A): a proposal, not a member. */
export const PROPOSED_FROZEN_STOP_REASON = "frozen_signature" as const;

/** The PROPOSED blocked reason of §E.2 (CQ-155-03 A): a proposal, not a member. */
export const PROPOSED_FROZEN_BLOCKED_REASON = "frozen-signature" as const;

/** The engine exit of the stop (CQ-155-02 A, -03 A): that of a blocked run. */
export const FROZEN_END_ENGINE_EXIT = 2 as const;

/** The ruling row CQ-155-03 as the record may hold it. */
export type RulingRow155 = {
  readonly answer: string | null;
  /** Under answer B, the existing blocked reason the ruling names. */
  readonly blockedReason?: string | undefined;
};

/** What the record answers, or `null` where the row is absent or unanswered. */
export type RulingAnswer155 = string | null;

/** The end of a run with a frozen phase, as the record rules it. */
export type FrozenEnd = {
  readonly stopReason: string;
  /** The blocked reason, or `null` where the ruling names none (a plain halt). */
  readonly blockedReason: string | null;
  readonly engineExit: number;
  /** The attribute `transient` of the stop (§E.3): No for either mapping. */
  readonly transient: false;
  /** `retryable` in the terminal record: false for either mapping. */
  readonly retryable: false;
};

/**
 * F155-FR-039, -042 — the end of a run with a frozen phase from the two
 * ruling answers. The stop reason follows CQ-155-02 (A or an absent row —
 * the owner's answered ruling — gives the proposed member; B maps onto
 * `max_rejects`); the blocked reason follows CQ-155-03.
 */
export function frozenEndOf(
  stopAnswer: RulingAnswer155,
  blockedAnswer: RulingAnswer155,
  blockedRow?: RulingRow155 | undefined,
): FrozenEnd {
  const stopReason = stopAnswer === "B" ? "max_rejects" : PROPOSED_FROZEN_STOP_REASON;
  const blockedReason =
    blockedAnswer === "A"
      ? PROPOSED_FROZEN_BLOCKED_REASON
      : blockedAnswer === "B"
        ? (blockedRow?.blockedReason ?? null)
        : null;
  return Object.freeze({
    stopReason,
    blockedReason,
    engineExit: FROZEN_END_ENGINE_EXIT,
    transient: false as const,
    retryable: false as const,
  });
}
