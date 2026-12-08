/**
 * T004 — the two lever tables of spec 155 (LB, DC), imported as JSON and exported as
 * constants (F155-FR-003: every decision of spec 155 is a pure table with a
 * rule id; the composition root only wires it).
 *
 * Each file is the byte-identical copy of
 * `specs/155-true-rejections/contracts/rule-tables/<name>` and is pinned by
 * `packages/core/test/tables-155.test.ts`. A proposal of spec 155 until the owner rules (CQ-155-16).
 */
import leverBoundTableData from "../../data/lever-bound-table.json" with { type: "json" };
import diagnosticianCapTableData from "../../data/diagnostician-cap-table.json" with { type: "json" };

/** `lever-bound-table.json` (spec 155, plan.md "Rule-id sets"). */
export const LEVER_BOUND_TABLE = leverBoundTableData;

/** `diagnostician-cap-table.json` (spec 155, plan.md "Rule-id sets"). */
export const DIAGNOSTICIAN_CAP_TABLE = diagnosticianCapTableData;
