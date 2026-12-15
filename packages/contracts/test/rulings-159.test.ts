/**
 * The ruling record of spec 159 (`specs/159-run-reliability/spec.md`,
 * section Clarifications): `packages/contracts/data/rulings-159.json`
 * validates against `schemas/159/rulings-159.schema.json` (an independent
 * Ajv over the schema file), holds exactly the eight rows of the
 * Clarifications table in its order, carries the owner's answers of
 * 2026-12-15 for all eight rows (A for each) with no row left
 * open, and the table's Status cells say the same. Nothing reads
 * the record at run time; the record and the table are the two places.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";

const RECORD_PATH = join(import.meta.dirname, "../data/rulings-159.json");
const SCHEMA_PATH = join(import.meta.dirname, "../schemas/159/rulings-159.schema.json");
const SPEC_PATH = join(import.meta.dirname, "../../../specs/159-run-reliability/spec.md");
const RULED_ON = "2026-12-15";
const TABLE_ROWS = [
  "CQ-159-01",
  "CQ-159-02",
  "CQ-159-03",
  "CQ-159-04",
  "CQ-159-05",
  "CQ-159-06",
  "CQ-159-07",
  "CQ-159-08",
];

/** The letter the owner ruled for each row on 2026-12-15; no row stays open. */
const ANSWERED_159: Readonly<Record<string, string>> = {
  "CQ-159-01": "A",
  "CQ-159-02": "A",
  "CQ-159-03": "A",
  "CQ-159-04": "A",
  "CQ-159-05": "A",
  "CQ-159-06": "A",
  "CQ-159-07": "A",
  "CQ-159-08": "A",
};

function readRecord(): { schema: string; rows: Record<string, Record<string, unknown>> } {
  return JSON.parse(readFileSync(RECORD_PATH, "utf8"));
}

/** The Clarifications rows of the spec, id to Status cell, in the table's order. */
function readSpecStatuses(): Array<{ id: string; status: string }> {
  const lines = readFileSync(SPEC_PATH, "utf8").split("\n");
  return lines
    .map((line) => /^\| (CQ-159-\d{2}) \|.*\| ([^|]*) \|\s*$/.exec(line))
    .filter((match): match is RegExpExecArray => match !== null)
    .map((match) => ({ id: match[1]!, status: match[2]!.trim() }));
}

test("the record validates against rulings-159.schema.json", () => {
  const ajv = new Ajv2020({
    allErrors: true,
    strict: true,
    allowUnionTypes: true,
    validateFormats: false,
  });
  const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")));
  const record = readRecord();
  assert.equal(validate(record), true, JSON.stringify(validate.errors));
  assert.equal(record.schema, "specstride.rulings-159/1");
  // The schema refuses a row it does not name, and a row without its answer.
  assert.equal(
    validate({ ...record, rows: { ...record.rows, "CQ-159-99": record.rows["CQ-159-01"] } }),
    false,
  );
  assert.equal(
    validate({ ...record, rows: { ...record.rows, "CQ-159-01": { ruledOn: RULED_ON } } }),
    false,
  );
});

test("the record holds the eight rows of the Clarifications table, answered as the owner ruled", () => {
  const record = readRecord();
  assert.deepEqual(Object.keys(record.rows), TABLE_ROWS);
  for (const row of TABLE_ROWS) {
    const answer = ANSWERED_159[row];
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
    const answer = ANSWERED_159[id];
    assert.ok(answer, `${id}: answered`);
    assert.ok(status.startsWith(`answered ${answer} ${RULED_ON}`), `${id}: ${status}`);
  }
});
