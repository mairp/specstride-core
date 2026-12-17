/**
 * The ruling record of spec 158 (`specs/158-orchestrate-composed/spec.md`,
 * section Clarifications): `packages/contracts/data/rulings-158.json`
 * validates against `schemas/158/rulings-158.schema.json` (an independent
 * Ajv over the schema file), holds exactly the eight rows of the
 * Clarifications table in its order, carries the owner's answers of
 * 2026-12-14 for all eight rows (A, B, B, A, C, B, A, A) with no row left
 * open, and the table's Status cells say the same. Nothing reads
 * the record at run time; the record and the table are the two places.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";

const RECORD_PATH = join(import.meta.dirname, "../data/rulings-158.json");
const SCHEMA_PATH = join(import.meta.dirname, "../schemas/158/rulings-158.schema.json");
const SPEC_PATH = join(import.meta.dirname, "../../../specs/158-orchestrate-composed/spec.md");
const RULED_ON = "2026-12-14";
const TABLE_ROWS = [
  "CQ-158-01",
  "CQ-158-02",
  "CQ-158-03",
  "CQ-158-04",
  "CQ-158-05",
  "CQ-158-06",
  "CQ-158-07",
  "CQ-158-08",
];

/** The letter the owner ruled for each row on 2026-12-14; no row stays open. */
const ANSWERED_158: Readonly<Record<string, string>> = {
  "CQ-158-01": "A",
  "CQ-158-02": "B",
  "CQ-158-03": "B",
  "CQ-158-04": "A",
  "CQ-158-05": "C",
  "CQ-158-06": "B",
  "CQ-158-07": "A",
  "CQ-158-08": "A",
};

function readRecord(): { schema: string; rows: Record<string, Record<string, unknown>> } {
  return JSON.parse(readFileSync(RECORD_PATH, "utf8"));
}

/** The Clarifications rows of the spec, id to Status cell, in the table's order. */
function readSpecStatuses(): Array<{ id: string; status: string }> {
  const lines = readFileSync(SPEC_PATH, "utf8").split("\n");
  return lines
    .map((line) => /^\| (CQ-158-\d{2}) \|.*\| ([^|]*) \|\s*$/.exec(line))
    .filter((match): match is RegExpExecArray => match !== null)
    .map((match) => ({ id: match[1]!, status: match[2]!.trim() }));
}

test("the record validates against rulings-158.schema.json", () => {
  const ajv = new Ajv2020({
    allErrors: true,
    strict: true,
    allowUnionTypes: true,
    validateFormats: false,
  });
  const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")));
  const record = readRecord();
  assert.equal(validate(record), true, JSON.stringify(validate.errors));
  assert.equal(record.schema, "specstride.rulings-158/1");
  // The schema refuses a row it does not name, and a row without its answer.
  assert.equal(
    validate({ ...record, rows: { ...record.rows, "CQ-158-99": record.rows["CQ-158-01"] } }),
    false,
  );
  assert.equal(
    validate({ ...record, rows: { ...record.rows, "CQ-158-01": { ruledOn: RULED_ON } } }),
    false,
  );
});

test("the record holds the eight rows of the Clarifications table, answered as the owner ruled", () => {
  const record = readRecord();
  assert.deepEqual(Object.keys(record.rows), TABLE_ROWS);
  for (const row of TABLE_ROWS) {
    const answer = ANSWERED_158[row];
    assert.ok(answer, `${row}: answered`);
    assert.equal(record.rows[row]?.["answer"], answer, `${row}: answer`);
    assert.equal(record.rows[row]?.["ruledOn"], RULED_ON, `${row}: ruledOn`);
  }
});

test("the spec's Clarifications table agrees with the record", () => {
  const statuses = readSpecStatuses();
  assert.deepEqual(
    statuses.map(({ id }) => id),
    TABLE_ROWS,
  );
  for (const { id, status } of statuses) {
    const answer = ANSWERED_158[id];
    assert.ok(answer, `${id}: answered`);
    assert.ok(status.startsWith(`answered ${answer} ${RULED_ON}`), `${id}: ${status}`);
  }
});
