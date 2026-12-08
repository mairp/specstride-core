/**
 * T006 — the two stop tables of spec 155 (FS, PA), imported as JSON and exported as
 * constants (F155-FR-003: every decision of spec 155 is a pure table with a
 * rule id; the composition root only wires it).
 *
 * Each file is the byte-identical copy of
 * `specs/155-true-rejections/contracts/rule-tables/<name>` and is pinned by
 * `packages/core/test/tables-155.test.ts`. A proposal of spec 155 until the owner rules (CQ-155-16).
 */
import frozenSignatureTableData from "../../data/frozen-signature-table.json" with { type: "json" };
import phaseAdmissionTableData from "../../data/phase-admission-table.json" with { type: "json" };

/** `frozen-signature-table.json` (spec 155, plan.md "Rule-id sets"). */
export const FROZEN_SIGNATURE_TABLE = frozenSignatureTableData;

/** `phase-admission-table.json` (spec 155, plan.md "Rule-id sets"). */
export const PHASE_ADMISSION_TABLE = phaseAdmissionTableData;
