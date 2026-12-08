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
