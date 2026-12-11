/**
 * T134 — the source of the signature of unmet criteria of spec 155 (US5;
 * F155-FR-046, -047, -003; CQ-155-06 A).
 *
 * Only the notice of a failed verification gate lacks a task id (C7): there
 * the signature fell back to every task of the phase, so every gate death of a
 * phase carried the same signature and the diagnostician fired once per phase
 * however the failing set moved (T8). By ruling CQ-155-06 the signature of a
 * gate death is the canonical failing-test-id list of F155-FR-035 where its
 * digest holds one.
 *
 * `signatureSourceOf(facts)` is the decision of the pure table
 * `SIGNATURE_SOURCE_TABLE` (`packages/core/data/signature-source-table.json`,
 * point `recovery.signature-source`), evaluated through the house op-tree of
 * `@specstride/kernel`. Its rows run in the table's order and the first match
 * decides:
 *
 * - DS-0: the switch off → `as-is` (F101-FR-019 as it stands);
 * - DS-3: no gate death → `as-is` (a critic rejection and a commit-blocked
 *   approval keep F101-FR-019's form, F155-FR-047);
 * - DS-1: a gate death whose notice yields failing test ids → `test-ids`;
 * - DS-2: a gate death with none → `all-tasks`, the fallback and its event.
 *
 * The source is never a hash of the digest's text (F155-FR-046), and the
 * test-id signature feeds the diagnostician's trigger only (F155-FR-050): the
 * composition root keeps today's input for the oscillation window.
 *
 * Pure: no I/O, no clock, no randomness, no model.
 */
import { evaluateTable, loadTable, type Decision } from "@specstride/kernel";
import { SIGNATURE_SOURCE_TABLE } from "./tables-155.ts";

/** The decision point of the table. */
export const SIGNATURE_SOURCE_POINT = "recovery.signature-source";

/** The kinds of a rejection the source is asked about (annex E §E.1's attempts). */
export type SignatureSourceKind = "gate-failed" | "rejected" | "malformed" | "commit-blocked";

/** The three signals of `recovery.signature-source`. */
export type SignatureSourceFacts = {
  /** The switch `loop.diagnostician.signatureSource` reads on. */
  readonly switchOn: boolean;
  /** The kind of the rejection the signature is formed for. */
  readonly kind: SignatureSourceKind;
  /** Whether the notice's digest holds at least one failing test id (`failingTestIdsOf`). */
  readonly noticeYieldsIds: boolean;
};

/** The closed choices of the table: where the signature is read from. */
export type SignatureSourceChoice = "test-ids" | "all-tasks" | "as-is";

/** One decision: the source and the rule id that fired. */
export type SignatureSourceDecision = {
  readonly source: SignatureSourceChoice;
  readonly ruleId: string;
};

const LOADED = loadTable(SIGNATURE_SOURCE_TABLE);

/**
 * F155-FR-046, -047 — where the signature of unmet criteria is read from:
 * `test-ids`, `all-tasks` or `as-is`, with the rule id DS-0…DS-3.
 */
export function signatureSourceOf(facts: SignatureSourceFacts): SignatureSourceDecision {
  const decision: Decision = evaluateTable(LOADED, SIGNATURE_SOURCE_POINT, {
    switchOn: facts.switchOn === true,
    kind: facts.kind,
    noticeYieldsIds: facts.noticeYieldsIds === true,
  });
  return { source: decision.choice as SignatureSourceChoice, ruleId: decision.ruleId };
}
