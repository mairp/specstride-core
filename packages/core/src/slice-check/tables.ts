/**
 * T007 — the slice-check table of spec 155 (SX), imported as JSON and exported as
 * constants (F155-FR-003: every decision of spec 155 is a pure table with a
 * rule id; the composition root only wires it).
 *
 * Each file is the byte-identical copy of
 * `specs/155-true-rejections/contracts/rule-tables/<name>` and is pinned by
 * `packages/core/test/tables-155.test.ts`. A proposal of spec 155 until the owner rules (CQ-155-16).
 */
import sliceCheckTableData from "../../data/slice-check-table.json" with { type: "json" };

/** `slice-check-table.json` (spec 155, plan.md "Rule-id sets"). */
export const SLICE_CHECK_TABLE = sliceCheckTableData;

/** The one decision point of the table (plan.md "Rule-id sets", SX). */
export const SLICE_CHECK_POINT = "launch.slice-check" as const;

/** The schema id of the slice check record of a contract (`slice-check.schema.json`). */
export const SLICE_CHECK_SCHEMA_ID = "specstride.slice-check/1" as const;

/** The row of the ruling record the finding ids depend on (F155-FR-061). */
export const SLICE_FINDING_IDS_RULING = "CQ-155-07" as const;

/** The three finding ids of the blockers and the warning, by the check they name. */
export type SliceFindingIds = {
  /** SX-1 (and SX-2's warning, which is the same requirement read from prose). */
  readonly redSuite: string;
  /** SX-3. */
  readonly artifactMissing: string;
  /** SX-4. */
  readonly oracleEditable: string;
};

/**
 * The finding ids, as DATA (plan.md "Finding ids (CQ-155-07, the ids open)"):
 * data-model.md D10's three proposed ids. The code reads them from here and
 * from nowhere else; a refusal of CQ-155-07 that names other ids changes this
 * data and nothing else.
 */
export const SLICE_FINDING_IDS: SliceFindingIds = Object.freeze({
  redSuite: "slice-requires-red-suite",
  artifactMissing: "slice-artifact-missing",
  oracleEditable: "slice-oracle-editable",
});

/**
 * The error class of each blocker (F155-FR-061; F107-FR-040's closed set of
 * ten): the red-suite rule is a verification-commands problem, the two
 * deterministic checks are open blockers.
 */
export const SLICE_FINDING_CLASSES: Readonly<
  Record<keyof SliceFindingIds, "verification-commands" | "open-blocker">
> = Object.freeze({
  redSuite: "verification-commands",
  artifactMissing: "open-blocker",
  oracleEditable: "open-blocker",
});

const THREE_IDS = /^([a-z][a-z0-9-]*)[ \t]*,[ \t]*([a-z][a-z0-9-]*)[ \t]*,[ \t]*([a-z][a-z0-9-]*)$/;

/**
 * The finding ids in force for one reading of the ruling CQ-155-07: `null`
 * while the row is open (the switch `launch.sliceCheck` then reads off and no
 * finding is written, F155-FR-011); else the three ids — the ruling's `value`
 * where it names three ids (a refusal that names other ids), else the table's
 * data. A value that does not name three ids is never guessed from.
 */
export function sliceFindingIdsOf(
  ruling: { readonly answer: string; readonly value: string | number | null } | null,
): SliceFindingIds | null {
  if (ruling === null) return null;
  if (typeof ruling.value === "string") {
    const named = THREE_IDS.exec(ruling.value.trim());
    if (named !== null) {
      return Object.freeze({
        redSuite: named[1]!,
        artifactMissing: named[2]!,
        oracleEditable: named[3]!,
      });
    }
  }
  return SLICE_FINDING_IDS;
}

/** The row of the ruling record that names the field of a declared expected result (CQ-155-27). */
export const EXPECTED_RESULT_RULING = "CQ-155-27" as const;

/** The reason SX-1 is recorded `unchecked` with while CQ-155-27 is open. */
export const EXPECTED_RESULT_UNCHECKED_REASON =
  "CQ-155-27 is open: no field of a verification declaration names a declared expected result, so SX-1 was not evaluated over the verification declarations" as const;

/**
 * How the declared expected result of a VERIFICATION DECLARATION is read,
 * from the ruling CQ-155-27 alone: `null` → the fact is absent (`unchecked`
 * with its reason, never a refusal); a ruling whose `value` names a field →
 * `declared` under that field; any other answer → `unchecked` too, with the
 * reason that the ruling names no field (nothing is guessed).
 */
export function expectedResultReadingOf(
  ruling: { readonly answer: string; readonly value: string | number | null } | null,
):
  | { readonly status: "unchecked"; readonly reason: string }
  | { readonly status: "declared"; readonly field: string } {
  if (ruling === null) return { status: "unchecked", reason: EXPECTED_RESULT_UNCHECKED_REASON };
  if (typeof ruling.value === "string" && /^[A-Za-z][A-Za-z0-9_-]*$/.test(ruling.value.trim())) {
    return { status: "declared", field: ruling.value.trim() };
  }
  return {
    status: "unchecked",
    reason:
      "CQ-155-27 names no field of a verification declaration: the declared expected result cannot be read, so SX-1 was not evaluated over the declarations",
  };
}
