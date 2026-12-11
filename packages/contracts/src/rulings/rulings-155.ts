/**
 * T014 — the ruling record of spec 155's open rows (data-model.md D13;
 * F155-FR-002, -011): `packages/contracts/data/rulings-155.json`, schema
 * `specstride.rulings-155/1` (`schemas/155/rulings-155.schema.json`).
 *
 * `rulingOf(row, root?)` answers one row: `null` while the owner has not ruled
 * (`answer: null`), else the answer with its date and, where the row carries
 * one, its `value` (CQ-155-24: the diagnostician cap's default). A switch
 * whose ruling is `null` refuses `on` with a configuration warning and reads
 * `off` (`packages/cli/src/engine/loop-config.ts`).
 *
 * With `root`, the copy `<root>/rulings-155.json` the trial harness wrote into
 * a fixture's control root is read in place of the shipped record; a root that
 * holds no copy reads the shipped record. Either record is validated against
 * the schema before it is read; one that does not validate is refused with
 * its path, never guessed.
 *
 * `@specstride/contracts` uses no node built-in (`package-graph.json`:
 * `nodeBuiltins: false`), so a root is handed in with the one read it needs —
 * a directory and a function that returns a file's text, or `undefined` where
 * the file is absent (`RulingRoot155`). The composition root builds it over
 * the file system (`rulingRootAt` in `packages/cli/src/engine/loop-config.ts`).
 *
 * This module never writes: the owner writes the shipped record when a row is
 * answered, the trial harness writes its own temporary copy, nothing else. A
 * root offers a read and nothing else.
 */
import { Ajv2020 } from "ajv/dist/2020.js";

import shipped from "../../data/rulings-155.json" with { type: "json" };
import schema from "../../schemas/155/rulings-155.schema.json" with { type: "json" };

/** The schema id of the record. */
export const RULINGS_155_SCHEMA_ID = "specstride.rulings-155/1";

/** The file name of the record, in `data/` and under a trial root alike. */
export const RULINGS_155_FILE = "rulings-155.json";

/** The 13 rows of data-model.md D13, in the order of the table. */
export const RULING_ROWS_155 = [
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
] as const;

/** One row id of the record. */
export type RulingRow155 = (typeof RULING_ROWS_155)[number];

/**
 * A directory that may hold a copy of the record, with the one read it needs:
 * the text of a file, or `undefined` where the file is absent.
 */
export type RulingRoot155 = {
  readonly dir: string;
  readonly readText: (path: string) => string | undefined;
};

/** One row as the record holds it. */
export type RulingEntry155 = {
  readonly answer: string | null;
  readonly ruledOn: string | null;
  readonly value?: number | string | null;
};

/** The whole record. */
export type RulingRecord155 = {
  readonly schema: typeof RULINGS_155_SCHEMA_ID;
  readonly rows: Readonly<Partial<Record<RulingRow155, RulingEntry155>>>;
};

/** An answered row: the answer, its date, and its value where the row has one. */
export type Ruling155 = {
  readonly row: RulingRow155;
  readonly answer: string;
  readonly ruledOn: string | null;
  readonly value: number | string | null;
};

/** A record that does not validate against `specstride.rulings-155/1`. */
export class RulingRecordError extends Error {
  constructor(place: string, detail: string) {
    super(
      `the ruling record ${place} does not validate against ${RULINGS_155_SCHEMA_ID}: ${detail}`,
    );
    this.name = "RulingRecordError";
  }
}

// The schema states `format: "date"`; formats are recorded, not asserted, as
// in `records/compile.ts` (the one validator of D-2 carries no format package).
const ajv = new Ajv2020({ allErrors: true, allowUnionTypes: true, validateFormats: false });
const validateRecord = ajv.compile(schema);

/** Validate a parsed record; refuse it, with the place it was read from, when it does not validate. */
export function checkedRulingRecord(value: unknown, place: string): RulingRecord155 {
  if (!validateRecord(value)) {
    const detail = (validateRecord.errors ?? [])
      .map((error) => `${error.instancePath || "/"} ${error.message ?? error.keyword}`)
      .join("; ");
    throw new RulingRecordError(place, detail);
  }
  return value as RulingRecord155;
}

/** The record in force: the copy under `root` where it exists, else the shipped one. Reads only. */
export function rulingRecordOf(root?: RulingRoot155): RulingRecord155 {
  if (root !== undefined) {
    const path = `${root.dir.replace(/\/+$/, "")}/${RULINGS_155_FILE}`;
    const text = root.readText(path);
    if (text !== undefined) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch (error) {
        throw new RulingRecordError(path, `not JSON (${(error as Error).message})`);
      }
      return checkedRulingRecord(parsed, path);
    }
  }
  return checkedRulingRecord(shipped, `packages/contracts/data/${RULINGS_155_FILE}`);
}

/**
 * The ruling of one row: `null` while it is open, else the answer. `root`, when
 * the trial harness gives one, is the directory whose copy is read instead of
 * the shipped record.
 */
export function rulingOf(row: RulingRow155, root?: RulingRoot155): Ruling155 | null {
  if (!(RULING_ROWS_155 as readonly string[]).includes(row)) {
    throw new RangeError(`${String(row)} is not a row of the ruling record of spec 155 (D13)`);
  }
  const entry = rulingRecordOf(root).rows[row];
  if (entry === undefined || entry.answer === null) return null;
  return Object.freeze({
    row,
    answer: entry.answer,
    ruledOn: entry.ruledOn,
    value: entry.value ?? null,
  });
}
