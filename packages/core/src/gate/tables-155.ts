/**
 * T005 — the three gate tables of spec 155 (BM, OS, DS), imported as JSON and exported as
 * constants (F155-FR-003: every decision of spec 155 is a pure table with a
 * rule id; the composition root only wires it).
 *
 * Each file is the byte-identical copy of
 * `specs/155-true-rejections/contracts/rule-tables/<name>` and is pinned by
 * `packages/core/test/tables-155.test.ts`. A proposal of spec 155 until the owner rules (CQ-155-16).
 */
import baselineMarkTableData from "../../data/baseline-mark-table.json" with { type: "json" };
import scopeMarkTableData from "../../data/scope-mark-table.json" with { type: "json" };
import signatureSourceTableData from "../../data/signature-source-table.json" with { type: "json" };

/** `baseline-mark-table.json` (spec 155, plan.md "Rule-id sets"). */
export const BASELINE_MARK_TABLE = baselineMarkTableData;

/** `scope-mark-table.json` (spec 155, plan.md "Rule-id sets"). */
export const SCOPE_MARK_TABLE = scopeMarkTableData;

/** `signature-source-table.json` (spec 155, plan.md "Rule-id sets"). */
export const SIGNATURE_SOURCE_TABLE = signatureSourceTableData;
