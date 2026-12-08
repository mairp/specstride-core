/**
 * T009 — the ten rule tables of spec 155 in `@specstride/core`
 * (F155-FR-003): the bytes of every file of `data/` written by T003 to T007
 * are pinned against `specs/155-true-rejections/contracts/rule-tables/`, every
 * table loads through `packages/kernel/src/table/load.ts` (`loadTable`: the
 * schema `specstride.table/1`, a default row per point, closed choices,
 * declared signals, the nine operators), and every rule id of plan.md
 * "Rule-id sets fixed by this plan" is a row of its table (RA, RC, LB, BM, OS,
 * FS, PA, DS, DC, SX).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { loadTable, type LoadedTable } from "../../kernel/src/table/load.ts";
import { ATTRIBUTION_TABLE, REJECTION_CLASS_TABLE } from "../src/report/tables-155.ts";
import { DIAGNOSTICIAN_CAP_TABLE, LEVER_BOUND_TABLE } from "../src/lever/tables.ts";
import {
  BASELINE_MARK_TABLE,
  SCOPE_MARK_TABLE,
  SIGNATURE_SOURCE_TABLE,
} from "../src/gate/tables-155.ts";
import { FROZEN_SIGNATURE_TABLE, PHASE_ADMISSION_TABLE } from "../src/stop/tables.ts";
import { SLICE_CHECK_TABLE } from "../src/slice-check/tables.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const SPEC_TABLES = join(HERE, "../../../specs/155-true-rejections/contracts/rule-tables");

/**
 * The rule-id sets of plan.md "Rule-id sets fixed by this plan", one per
 * table. PA carries PA-8 (the "as-is" end rule) beside PA-1, PA-2 and PA-9, as
 * the contract README lists.
 */
const TABLES: ReadonlyArray<readonly [string, unknown, readonly string[]]> = [
  ["attribution-table.json", ATTRIBUTION_TABLE, ["RA-0", "RA-1", "RA-2", "RA-3", "RA-4"]],
  [
    "rejection-class-table.json",
    REJECTION_CLASS_TABLE,
    ["RC-0", "RC-1", "RC-2", "RC-3", "RC-4", "RC-5"],
  ],
  ["lever-bound-table.json", LEVER_BOUND_TABLE, ["LB-0", "LB-1", "LB-2", "LB-3", "LB-4"]],
  ["baseline-mark-table.json", BASELINE_MARK_TABLE, ["BM-1", "BM-2", "BM-3"]],
  ["scope-mark-table.json", SCOPE_MARK_TABLE, ["OS-1", "OS-2", "OS-3"]],
  ["frozen-signature-table.json", FROZEN_SIGNATURE_TABLE, ["FS-0", "FS-1", "FS-2", "FS-3"]],
  ["phase-admission-table.json", PHASE_ADMISSION_TABLE, ["PA-1", "PA-2", "PA-8", "PA-9"]],
  ["signature-source-table.json", SIGNATURE_SOURCE_TABLE, ["DS-0", "DS-1", "DS-2", "DS-3"]],
  ["diagnostician-cap-table.json", DIAGNOSTICIAN_CAP_TABLE, ["DC-1", "DC-2", "DC-3", "DC-4"]],
  [
    "slice-check-table.json",
    SLICE_CHECK_TABLE,
    ["SX-0", "SX-1", "SX-2", "SX-3", "SX-4", "SX-5", "SX-6"],
  ],
];

/** Every rule id of a loaded table, over all its decision points. */
function ruleIdsOf(table: LoadedTable): string[] {
  return Object.values(table.rows)
    .flat()
    .map((row) => row.ruleId);
}

test("T009: the ten tables of T003 to T007 are the ten tables of the rule-id sets", () => {
  assert.equal(TABLES.length, 10);
  const prefixes = TABLES.map(([, , ids]) => (ids[0] as string).split("-")[0]).sort();
  assert.deepEqual(prefixes, ["BM", "DC", "DS", "FS", "LB", "OS", "PA", "RA", "RC", "SX"]);
});

for (const [name, table, expectedIds] of TABLES) {
  test(`T009 ${name}: the bytes of packages/core/data/ are pinned against the specification`, () => {
    const copied = readFileSync(join(HERE, "../data", name));
    const spec = readFileSync(join(SPEC_TABLES, name));
    assert.ok(copied.equals(spec), `${name} must be the byte-identical copy`);
  });

  test(`T009 ${name}: the exported constant is the parsed file`, () => {
    const parsed: unknown = JSON.parse(readFileSync(join(SPEC_TABLES, name), "utf8"));
    assert.deepEqual(table, parsed);
  });

  test(`T009 ${name}: the table loads through kernel/src/table/load.ts`, () => {
    const loaded = loadTable(table);
    assert.equal(loaded.schema, "specstride.table/1");
    // One default row (no `when`) per decision point, as the load requires.
    for (const [point, rows] of Object.entries(loaded.rows)) {
      const defaults = rows.filter((row) => row.when === undefined);
      assert.ok(defaults.length >= 1, `${name}: ${point} carries a default row`);
    }
  });

  test(`T009 ${name}: every rule id of the plan's set is a row, and no other`, () => {
    const ids = ruleIdsOf(loadTable(table));
    assert.deepEqual([...ids].sort(), [...expectedIds].sort());
    assert.equal(new Set(ids).size, ids.length, `${name}: each rule id once`);
  });
}
