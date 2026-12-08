/**
 * T010 — the notice-key table of spec 155 in `@specstride/verification`
 * (F155-FR-003, -035): the bytes of `data/notice-key-table.json` written by
 * T008 are pinned against
 * `specs/155-true-rejections/contracts/rule-tables/notice-key-table.json`,
 * the table loads through `packages/kernel/src/table/load.ts`, and the rows
 * KY-1, KY-2, KY-3A, KY-3B and KY-4 are present — KY-3's two branches are both
 * rows, the ruling record of CQ-155-20 picks one (signal `ruling20`).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { evaluateTable } from "../../kernel/src/table/index.ts";
import { loadTable } from "../../kernel/src/table/load.ts";
import { NOTICE_KEY_TABLE } from "../src/summary/tables-155.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const NAME = "notice-key-table.json";
const SPEC = join(HERE, "../../../specs/155-true-rejections/contracts/rule-tables", NAME);

test("T010: the bytes of packages/verification/data/notice-key-table.json are pinned", () => {
  const copied = readFileSync(join(HERE, "../data", NAME));
  assert.ok(copied.equals(readFileSync(SPEC)), `${NAME} must be the byte-identical copy`);
});

test("T010: NOTICE_KEY_TABLE is the parsed file and loads through kernel/src/table/load.ts", () => {
  assert.deepEqual(NOTICE_KEY_TABLE, JSON.parse(readFileSync(SPEC, "utf8")));
  const loaded = loadTable(NOTICE_KEY_TABLE);
  assert.equal(loaded.schema, "specstride.table/1");
  assert.equal(loaded.id, "stop.notice-key");
});

test("T010: KY-1, KY-2, KY-3A, KY-3B and KY-4 are the rows of the table", () => {
  const ids = Object.values(loadTable(NOTICE_KEY_TABLE).rows)
    .flat()
    .map((row) => row.ruleId);
  assert.deepEqual([...ids].sort(), ["KY-1", "KY-2", "KY-3A", "KY-3B", "KY-4"]);
});

test("T010: each KY row fires on the signals of its rule (F155-FR-035, -037)", () => {
  const table = loadTable(NOTICE_KEY_TABLE);
  const keyOf = (signals: Record<string, unknown>): [string, string] => {
    const decision = evaluateTable(table, "stop.notice-key", signals);
    return [decision.ruleId, decision.choice];
  };
  // KY-1: a digest with at least one failing id that is not all baseline.
  assert.deepEqual(
    keyOf({ digestPresent: true, failingIdCount: 2, everyIdBaseline: false, ruling20: "A" }),
    ["KY-1", "ids-and-exit-codes"],
  );
  // KY-2: a digest with no failing id — the empty list with the exit codes.
  assert.deepEqual(
    keyOf({ digestPresent: true, failingIdCount: 0, everyIdBaseline: false, ruling20: "A" }),
    ["KY-2", "empty-ids-and-exit-codes"],
  );
  // KY-3A: a bare notice under CQ-155-20 A — its bytes' content hash.
  assert.deepEqual(
    keyOf({ digestPresent: false, failingIdCount: 0, everyIdBaseline: false, ruling20: "A" }),
    ["KY-3A", "bare-bytes"],
  );
  // KY-3B: a bare notice under any other answer (or none) — no key.
  assert.deepEqual(
    keyOf({ digestPresent: false, failingIdCount: 0, everyIdBaseline: false, ruling20: "B" }),
    ["KY-3B", "none"],
  );
  // KY-4: every id marked baseline — no key; a baseline failure never freezes.
  assert.deepEqual(
    keyOf({ digestPresent: true, failingIdCount: 3, everyIdBaseline: true, ruling20: "A" }),
    ["KY-4", "none"],
  );
});
