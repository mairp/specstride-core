/**
 * T015 — the ruling record of spec 155 (data-model.md D13; F155-FR-008,
 * -011): `packages/contracts/data/rulings-155.json` validates against
 * `schemas/155/rulings-155.schema.json` (an independent Ajv over the schema
 * file, not the module's own validator), holds the 13 rows of D13 with every
 * answer `null` but the two the owner answered on 2026-12-09 (CQ-155-08 and
 * CQ-155-09: A, the spec's expected answer, recorded by the owner's delegate
 * on the owner's instruction), `rulingOf` returns `null` for each open row
 * and the answer for each answered one, and a copy under a temporary root is
 * read in its place — without the module writing anything.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";

import {
  type RulingRoot155,
  RULING_ROWS_155,
  RULINGS_155_FILE,
  RulingRecordError,
  rulingOf,
  rulingRecordOf,
} from "../src/rulings/rulings-155.ts";

const RECORD_PATH = join(import.meta.dirname, "../data/rulings-155.json");
const SCHEMA_PATH = join(import.meta.dirname, "../schemas/155/rulings-155.schema.json");
const D13_ROWS = [
  "CQ-155-03",
  "CQ-155-04",
  "CQ-155-07",
  "CQ-155-08",
  "CQ-155-09",
  "CQ-155-16",
  "CQ-155-18",
  "CQ-155-20",
  "CQ-155-21",
  "CQ-155-24",
  "CQ-155-25",
  "CQ-155-26",
  "CQ-155-27",
];

/** A root over the file system, as the composition root builds one (reads only). */
function rootAt(dir: string): RulingRoot155 {
  return {
    dir,
    readText: (path) => {
      try {
        return readFileSync(path, "utf8");
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
        throw error;
      }
    },
  };
}

function readRecord(): { schema: string; rows: Record<string, Record<string, unknown>> } {
  return JSON.parse(readFileSync(RECORD_PATH, "utf8"));
}

test("T015: the record validates against rulings-155.schema.json (F155-FR-008)", () => {
  const ajv = new Ajv2020({
    allErrors: true,
    strict: true,
    allowUnionTypes: true,
    validateFormats: false,
  });
  const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")));
  const record = readRecord();
  assert.equal(validate(record), true, JSON.stringify(validate.errors));
  assert.equal(record.schema, "specstride.rulings-155/1");
  // The schema refuses a row it does not name, and a row without its answer.
  assert.equal(
    validate({ ...record, rows: { ...record.rows, "CQ-155-99": record.rows["CQ-155-03"] } }),
    false,
  );
  assert.equal(
    validate({ ...record, rows: { ...record.rows, "CQ-155-03": { ruledOn: null } } }),
    false,
  );
});

/** The rows the owner answered (2026-12-09 for -08 and -09, 2026-12-10 for the rest), with the
 * answer recorded in both places (D13); CQ-155-24's A is the cap's default, 3, and
 * CQ-155-27's A names the field `expectedExit` of a verification declaration. */
const ANSWERED_155: Readonly<
  Record<string, { answer: string; ruledOn: string; value?: number | string }>
> = {
  "CQ-155-03": { answer: "A", ruledOn: "2026-12-10" },
  "CQ-155-04": { answer: "A", ruledOn: "2026-12-10" },
  "CQ-155-07": { answer: "A", ruledOn: "2026-12-10" },
  "CQ-155-08": { answer: "A", ruledOn: "2026-12-09" },
  "CQ-155-09": { answer: "A", ruledOn: "2026-12-09" },
  "CQ-155-16": { answer: "A", ruledOn: "2026-12-10" },
  "CQ-155-18": { answer: "A", ruledOn: "2026-12-10" },
  "CQ-155-20": { answer: "A", ruledOn: "2026-12-10" },
  "CQ-155-21": { answer: "A", ruledOn: "2026-12-10" },
  "CQ-155-24": { answer: "A", ruledOn: "2026-12-10", value: 3 },
  "CQ-155-25": { answer: "A", ruledOn: "2026-12-10" },
  "CQ-155-26": { answer: "A", ruledOn: "2026-12-10" },
  "CQ-155-27": { answer: "A", ruledOn: "2026-12-10", value: "expectedExit" },
};

test("T013: the record holds the 13 rows of data-model.md D13, each answered as the owner ruled", () => {
  const record = readRecord();
  assert.deepEqual(Object.keys(record.rows), D13_ROWS);
  assert.deepEqual([...RULING_ROWS_155], D13_ROWS);
  for (const row of D13_ROWS) {
    const answered = ANSWERED_155[row];
    assert.equal(record.rows[row]?.["answer"], answered?.answer ?? null, `${row}: answer`);
    assert.equal(record.rows[row]?.["ruledOn"], answered?.ruledOn ?? null, `${row}: ruledOn`);
  }
  // The diagnostician cap's default is the `value` of CQ-155-24: A is 3, equal to K.
  assert.equal(record.rows["CQ-155-24"]?.["value"], 3);
});

test("T015: rulingOf returns null for every open row and the answer for every answered one (F155-FR-011)", () => {
  for (const row of RULING_ROWS_155) {
    const answered = ANSWERED_155[row];
    assert.deepEqual(
      rulingOf(row),
      answered
        ? { row, answer: answered.answer, ruledOn: answered.ruledOn, value: answered.value ?? null }
        : null,
      row,
    );
  }
  assert.throws(() => rulingOf("CQ-155-99" as never), RangeError);
});

test("T015: a copy under a temporary root is read in place of the shipped record, and nothing is written", () => {
  const dir = mkdtempSync(join(tmpdir(), "specstride-rulings-155-"));
  const root = rootAt(dir);
  try {
    const before = readFileSync(RECORD_PATH);
    const mtime = statSync(RECORD_PATH).mtimeMs;
    // A root that holds no copy reads the shipped record.
    assert.deepEqual(rulingOf("CQ-155-24", root), rulingOf("CQ-155-24"));
    assert.deepEqual(readdirSync(dir), [], "reading wrote nothing under the root");

    const copy = readRecord();
    copy.rows["CQ-155-24"] = { answer: "A", ruledOn: "2026-12-08", value: 3 };
    copy.rows["CQ-155-20"] = { answer: "B", ruledOn: "2026-12-08" };
    // A row the copy opens reads open.
    copy.rows["CQ-155-03"] = { answer: null, ruledOn: null };
    writeFileSync(join(dir, RULINGS_155_FILE), `${JSON.stringify(copy, null, 2)}\n`);
    const copyBytes = readFileSync(join(dir, RULINGS_155_FILE));

    assert.deepEqual(rulingOf("CQ-155-24", root), {
      row: "CQ-155-24",
      answer: "A",
      ruledOn: "2026-12-08",
      value: 3,
    });
    assert.deepEqual(rulingOf("CQ-155-20", root), {
      row: "CQ-155-20",
      answer: "B",
      ruledOn: "2026-12-08",
      value: null,
    });
    assert.equal(rulingOf("CQ-155-03", root), null, "a row the copy opens reads open");
    // The shipped record is untouched and still answers as shipped.
    assert.deepEqual(rulingOf("CQ-155-24"), {
      row: "CQ-155-24",
      answer: "A",
      ruledOn: "2026-12-10",
      value: 3,
    });
    assert.ok(readFileSync(RECORD_PATH).equals(before), "the shipped record is unchanged");
    assert.equal(statSync(RECORD_PATH).mtimeMs, mtime);
    assert.ok(readFileSync(join(dir, RULINGS_155_FILE)).equals(copyBytes), "the copy is unchanged");
    assert.deepEqual(readdirSync(dir), [RULINGS_155_FILE]);
    // A root given with a trailing slash names the same copy.
    assert.equal(rulingOf("CQ-155-24", rootAt(`${dir}/`))?.value, 3);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("T015: a copy that does not validate is refused with its path, never guessed", () => {
  const dir = mkdtempSync(join(tmpdir(), "specstride-rulings-155-"));
  const root = rootAt(dir);
  try {
    const copy = readRecord();
    copy.rows["CQ-155-24"] = { answer: 3 as unknown as string, ruledOn: null };
    writeFileSync(join(dir, RULINGS_155_FILE), JSON.stringify(copy));
    assert.throws(
      () => rulingRecordOf(root),
      (error: unknown) => {
        assert.ok(error instanceof RulingRecordError);
        assert.match(error.message, new RegExp(RULINGS_155_FILE));
        return true;
      },
    );
    writeFileSync(join(dir, RULINGS_155_FILE), "{ not json");
    assert.throws(() => rulingOf("CQ-155-24", root), RulingRecordError);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
