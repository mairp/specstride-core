/**
 * T008 — the notice-key table of spec 155 (KY), imported as JSON and exported as
 * constants (F155-FR-003: every decision of spec 155 is a pure table with a
 * rule id; the composition root only wires it).
 *
 * Each file is the byte-identical copy of
 * `specs/155-true-rejections/contracts/rule-tables/<name>` and is pinned by
 * `packages/verification/test/tables-155.test.ts`. A proposal of spec 155 until the owner rules (CQ-155-16).
 */
import noticeKeyTableData from "../../data/notice-key-table.json" with { type: "json" };

/** `notice-key-table.json` (spec 155, plan.md "Rule-id sets"). */
export const NOTICE_KEY_TABLE = noticeKeyTableData;
