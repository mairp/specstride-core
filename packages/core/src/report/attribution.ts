/**
 * T038 — the attribution of a run file to a feature (spec 155, F155-FR-013,
 * F155-FR-003, F155-FR-076).
 *
 * `attributionOf(facts)` is the decision of the pure table `ATTRIBUTION_TABLE`
 * (`packages/core/data/attribution-table.json`, point `report.attribution`),
 * evaluated through the house op-tree of `@specstride/kernel`. Its rows run in the
 * spec's order, and the first match decides:
 *
 * - RA-1: the feature links the run (`features/<slug>/runs/<id>`), or the
 *   feature is the only one of the control root (today's rule, unchanged) → `attribute`;
 * - RA-2: the run's `snapshot.json` names the feature's tasks path → `attribute`;
 * - RA-3: the `total` of the run's first `phase.started` matches the feature's,
 *   **and** its manifest hash matches → `attribute`;
 * - RA-4: only the manifest hash matches → `skip-hash-alone`. A hash match alone
 *   never attributes;
 * - RA-0 (default): `skip-unattributable`.
 *
 * Pure: no I/O, no clock, no randomness. The reader of the run files
 * (`packages/cli/src/inspect/select.ts`) computes the four facts from durable
 * records and names every skipped file with the reason returned here.
 */
import { evaluateTable, loadTable, type LoadedTable } from "@specstride/kernel";
import { ATTRIBUTION_TABLE } from "./tables-155.ts";

/** The decision point of the table. */
export const ATTRIBUTION_POINT = "report.attribution";

/** The four signals of `report.attribution`, each read from a durable record. */
export type AttributionFacts = {
  /** The feature links the run, or is the sole feature of the control root (RA-1). */
  readonly linkedOrSoleFeature: boolean;
  /** The run's `snapshot.json` names the feature's tasks path (RA-2). */
  readonly snapshotTasksPathMatches: boolean;
  /** The `total` of the run's first `phase.started` is the feature's phase count (RA-3). */
  readonly phaseTotalMatches: boolean;
  /** The run's manifest hash is the feature's (RA-3 with the total; RA-4 alone). */
  readonly manifestHashMatches: boolean;
};

/** The closed choices of the table. */
export type AttributionChoice = "attribute" | "skip-hash-alone" | "skip-unattributable";

/** The reason a skipped run file is printed with (`report-rows-155.schema.json`). */
export type SkipReason = "hash-alone" | "unattributable";

/** One decision: the choice, the rule id that fired, and the skip reason. */
export type Attribution = {
  readonly choice: AttributionChoice;
  readonly ruleId: string;
  /** `null` when the file is attributed; the printed reason when it is skipped. */
  readonly reason: SkipReason | null;
};

const LOADED: LoadedTable = loadTable(ATTRIBUTION_TABLE);

const REASON_OF: Readonly<Record<AttributionChoice, SkipReason | null>> = {
  attribute: null,
  "skip-hash-alone": "hash-alone",
  "skip-unattributable": "unattributable",
};

/**
 * F155-FR-013 — the attribution of one run file over `ATTRIBUTION_TABLE`:
 * `attribute`, `skip-hash-alone` or `skip-unattributable`, with the rule id.
 */
export function attributionOf(facts: AttributionFacts): Attribution {
  const decision = evaluateTable(LOADED, ATTRIBUTION_POINT, {
    linkedOrSoleFeature: facts.linkedOrSoleFeature === true,
    snapshotTasksPathMatches: facts.snapshotTasksPathMatches === true,
    phaseTotalMatches: facts.phaseTotalMatches === true,
    manifestHashMatches: facts.manifestHashMatches === true,
  });
  const choice = decision.choice as AttributionChoice;
  return { choice, ruleId: decision.ruleId, reason: REASON_OF[choice] };
}
