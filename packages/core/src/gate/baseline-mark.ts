/**
 * T084 — the baseline mark of one failing test (spec 155, US3; F155-FR-032,
 * -003; data-model.md D4 and D6): `baselineMarkOf(id, capture)` over the pure
 * table `BASELINE_MARK_TABLE` (`packages/core/data/baseline-mark-table.json`,
 * point `digest.baseline-mark`, rows BM-1…BM-3).
 *
 *  - BM-1: no capture exists → `not-captured`. The notice then prints
 *    `baseline: not captured`; the words "not baseline" are never a mark
 *    (F155-FR-017, -032);
 *  - BM-2: the id is in the capture's failing set → `baseline`;
 *  - BM-3: a capture exists and the id is not in it → `none` (no mark).
 *
 * The capture is the failing set the runtime took on the phase's base tree
 * (`specstride.baseline-capture/1`, `features/<slug>/verification/phase<N>.base.json`).
 * The mark is a MARK, never a selection (F155-FR-034): nothing here decides
 * what the gate runs or how a failure counts.
 *
 * Pure: no I/O, no clock, no randomness.
 */
import { evaluateTable, loadTable, type LoadedTable } from "@specstride/kernel";

import { BASELINE_MARK_TABLE } from "./tables-155.ts";

/** The decision point of the table. */
export const BASELINE_MARK_POINT = "digest.baseline-mark" as const;

/** The closed choices of the table. */
export const BASELINE_MARK_CHOICES = Object.freeze(["not-captured", "baseline", "none"] as const);

/** One choice of the table. */
export type BaselineMarkChoice = (typeof BASELINE_MARK_CHOICES)[number];

/** The failing set of a capture, or `"not-captured"` where none exists (BM-1). */
export type BaselineCaptureOrNone = readonly string[] | "not-captured";

/** One decision: the mark and the rule id that fired. */
export type BaselineMark = {
  readonly mark: BaselineMarkChoice;
  readonly ruleId: string;
};

const LOADED: LoadedTable = loadTable(BASELINE_MARK_TABLE);

/** Whether a capture exists (`false` for `"not-captured"`). */
export function captureExists(capture: BaselineCaptureOrNone): boolean {
  return capture !== "not-captured";
}

/**
 * F155-FR-032 — the baseline mark of one failing id, over `BASELINE_MARK_TABLE`.
 * The id is compared as the runner printed it, exactly, against the capture's
 * failing set.
 */
export function baselineMarkOf(id: string, capture: BaselineCaptureOrNone): BaselineMark {
  const exists = captureExists(capture);
  const decision = evaluateTable(LOADED, BASELINE_MARK_POINT, {
    captureExists: exists,
    idInCaptureFailingSet: exists && capture.includes(id),
  });
  return { mark: decision.choice as BaselineMarkChoice, ruleId: decision.ruleId };
}
