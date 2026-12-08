/**
 * T002 — the 10 schemas of spec 155 (F155-FR-008, F155-FR-002): every schema
 * of `packages/contracts/schemas/155/` (the byte-for-byte copy of
 * `specs/155-true-rejections/contracts/schemas/`, T001) parses, declares
 * draft 2020-12, carries a `$id` of the form `specstride.<name>/1`, sets
 * `additionalProperties: false` on every record (the root and every nested
 * object that declares `properties`), and enumerates no exit code, run state,
 * attempt kind or phase outcome other than `blocked` — no stop reason either:
 * the one proposed stop reason appears only as a free string
 * (`frozen-streak.schema.json`, contracts/README.md).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SCHEMA_DIR = join(import.meta.dirname, "../schemas/155");
const SPEC_DIR = join(import.meta.dirname, "../../../specs/155-true-rejections/contracts/schemas");
const DATA_DIR = join(import.meta.dirname, "../data");

const FILENAMES = [
  "baseline-capture.schema.json",
  "events-155.schema.json",
  "frozen-streak.schema.json",
  "lever-bound.schema.json",
  "lever-call.schema.json",
  "notice-digest.schema.json",
  "oracle-declaration.schema.json",
  "report-rows-155.schema.json",
  "rulings-155.schema.json",
  "slice-check.schema.json",
];

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

function schemasOf(): Map<string, { [key: string]: Json }> {
  const map = new Map<string, { [key: string]: Json }>();
  for (const name of FILENAMES) {
    map.set(name, JSON.parse(readFileSync(join(SCHEMA_DIR, name), "utf8")));
  }
  return map;
}

/** Every enumerated literal of a schema: the members of `enum` and the `const` values. */
function enumeratedValues(node: Json, acc: Array<string | number> = []): Array<string | number> {
  if (Array.isArray(node)) {
    for (const item of node) enumeratedValues(item, acc);
  } else if (node !== null && typeof node === "object") {
    const members = node["enum"];
    if (Array.isArray(members)) {
      for (const value of members) {
        if (typeof value === "string" || typeof value === "number") acc.push(value);
      }
    }
    const constant = node["const"];
    if (typeof constant === "string" || typeof constant === "number") acc.push(constant);
    for (const [key, value] of Object.entries(node)) {
      // `properties` maps names to subschemas; a property NAME is not a value.
      if (key === "properties" && value !== null && typeof value === "object") {
        for (const sub of Object.values(value as { [key: string]: Json })) {
          enumeratedValues(sub, acc);
        }
      } else if (key !== "enum" && key !== "const") {
        enumeratedValues(value, acc);
      }
    }
  }
  return acc;
}

/** Every record of a schema: the paths of the objects that declare `properties`. */
function recordsOf(
  node: Json,
  path: string,
  acc: Array<{ path: string; node: { [key: string]: Json } }> = [],
): Array<{ path: string; node: { [key: string]: Json } }> {
  if (Array.isArray(node)) {
    node.forEach((item, index) => recordsOf(item, `${path}[${index}]`, acc));
  } else if (node !== null && typeof node === "object") {
    const properties = node["properties"];
    if (properties !== null && typeof properties === "object" && !Array.isArray(properties)) {
      acc.push({ path, node });
    }
    for (const [key, value] of Object.entries(node)) recordsOf(value, `${path}/${key}`, acc);
  }
  return acc;
}

/**
 * One domain word of the feature's own records shares its spelling with a run
 * state of annex E §E.2: the outcome `failed` of a lever call (data-model.md
 * D3: `called`, `refused-cap`, `refused-bound`, `failed`, `quota-recall`). It
 * is the closed set of the call record, proposed under CQ-155-16, and is not
 * the engine's run state. The exception is held to its one place: the enum of
 * `properties.outcome` of `lever-call.schema.json`.
 */
const DOCUMENTED_EXCEPTIONS: ReadonlyArray<{ file: string; value: string; at: string }> = [
  { file: "lever-call.schema.json", value: "failed", at: "outcome" },
];

const unquote = (cell: string): string => cell.replace(/`/g, "").split(" ")[0] as string;

function exitCodes(): Set<number> {
  const data = JSON.parse(readFileSync(join(DATA_DIR, "exit-codes.json"), "utf8")) as {
    engine: Array<{ rows: Array<{ Code: string }> }>;
  };
  return new Set(data.engine.flatMap((process) => process.rows.map((row) => Number(row.Code))));
}

function runStates(): Set<string> {
  const data = JSON.parse(readFileSync(join(DATA_DIR, "run-state-machine.json"), "utf8")) as {
    states: Array<{ State: string }>;
  };
  return new Set(data.states.map((state) => unquote(state.State)));
}

function closedSet(name: string): string[] {
  const data = JSON.parse(readFileSync(join(DATA_DIR, "closed-sets.json"), "utf8")) as {
    closedSets: Array<{ name?: string; literals?: string[] }>;
  };
  const row = data.closedSets.find((set) => set.name === name);
  assert.ok(row, `closed-sets.json holds the set \`${name}\``);
  return row.literals ?? [];
}

function stopReasons(): Set<string> {
  const data = JSON.parse(readFileSync(join(DATA_DIR, "stop-reasons.json"), "utf8")) as {
    stopReasons: Array<{ literal: string }>;
  };
  return new Set(data.stopReasons.map((row) => row.literal));
}

test("T001: packages/contracts/schemas/155/ holds exactly the 10 schemas, byte for byte", () => {
  const files = readdirSync(SCHEMA_DIR).sort();
  assert.deepEqual(files, [...FILENAMES].sort());
  assert.deepEqual(readdirSync(SPEC_DIR).sort(), [...FILENAMES].sort());
  for (const name of FILENAMES) {
    const copy = readFileSync(join(SCHEMA_DIR, name));
    const spec = readFileSync(join(SPEC_DIR, name));
    assert.ok(copy.equals(spec), `${name} is not the byte-identical copy of the spec's schema`);
  }
});

test("T002: every schema declares draft 2020-12 (F155-FR-008)", () => {
  for (const [name, schema] of schemasOf()) {
    assert.equal(schema["$schema"], "https://json-schema.org/draft/2020-12/schema", name);
  }
});

test("T002: every schema carries a $id of the form specstride.<name>/1 (F155-FR-008)", () => {
  for (const [name, schema] of schemasOf()) {
    const id = schema["$id"];
    assert.equal(typeof id, "string", `${name}: no $id`);
    assert.match(id as string, /^specstride\.[a-z0-9-]+\/1$/, `${name}: bad $id`);
    assert.equal(id, `specstride.${name.replace(/\.schema\.json$/, "")}/1`, name);
    // The record names its own schema id in its `schema` field.
    const properties = schema["properties"] as { [key: string]: { [key: string]: Json } };
    assert.equal(properties["schema"]?.["const"], id, `${name}: the schema field is the $id`);
  }
});

test("T002: additionalProperties is false on every record (F155-FR-008)", () => {
  for (const [name, schema] of schemasOf()) {
    assert.equal(schema["type"], "object", `${name}: the root is not a record`);
    const records = recordsOf(schema, "#");
    assert.ok(records.length >= 1, `${name}: no record found`);
    for (const record of records) {
      assert.equal(
        record.node["additionalProperties"],
        false,
        `${name}: the record at ${record.path} does not set additionalProperties: false`,
      );
    }
  }
});

test("T002: no schema enumerates an exit code, run state, attempt kind, stop reason or phase outcome other than `blocked` (F155-FR-002)", () => {
  const codes = exitCodes();
  const states = runStates();
  const attemptKinds = new Set(closedSet("Kinds of phase attempt"));
  const phaseOutcomes = new Set(closedSet("Outcomes of a phase (`phase.ended`, field `outcome`)"));
  const stops = stopReasons();
  assert.ok(phaseOutcomes.has("blocked"), "`blocked` is a member of the phase outcomes");
  for (const [name, schema] of schemasOf()) {
    for (const value of enumeratedValues(schema)) {
      if (typeof value === "number" || /^\d+$/.test(value)) {
        // `const: 1` (the one proposer pass of the bound) is a count, not a
        // code of annex E: only an enumerated set of codes would be one.
        continue;
      }
      const excepted = DOCUMENTED_EXCEPTIONS.some(
        (exception) => exception.file === name && exception.value === value,
      );
      if (!excepted) {
        assert.ok(!states.has(value), `${name}: \`${value}\` is a run state of annex E §E.2`);
      }
      assert.ok(!attemptKinds.has(value), `${name}: \`${value}\` is a kind of phase attempt`);
      assert.ok(!stops.has(value), `${name}: \`${value}\` is a stop reason of annex E §E.3`);
      if (value !== "blocked") {
        assert.ok(!phaseOutcomes.has(value), `${name}: \`${value}\` is a phase outcome`);
      }
    }
    // No enumerated set of integers is a set of exit codes.
    for (const values of integerEnums(schema)) {
      assert.ok(
        !values.every((value) => codes.has(value)),
        `${name}: the enum [${values.join(", ")}] enumerates exit codes`,
      );
    }
  }
});

test("T002: each documented exception stands in its one place only", () => {
  const schemas = schemasOf();
  for (const exception of DOCUMENTED_EXCEPTIONS) {
    const schema = schemas.get(exception.file) as { [key: string]: Json };
    const properties = schema["properties"] as { [key: string]: { [key: string]: Json } };
    const members = properties[exception.at]?.["enum"] as Json[];
    assert.ok(members.includes(exception.value), `${exception.file}: ${exception.at}`);
    // Everywhere else in that schema, and in every other schema, the word is absent.
    const elsewhere = enumeratedValues({ ...properties, [exception.at]: null } as Json);
    assert.ok(!elsewhere.includes(exception.value), `${exception.file}: only at ${exception.at}`);
    for (const [name, other] of schemas) {
      if (name === exception.file) continue;
      assert.ok(!enumeratedValues(other).includes(exception.value), `${name}: ${exception.value}`);
    }
  }
});

test("T002: the one phase outcome a schema names is `blocked`, in frozen-streak.schema.json", () => {
  const schema = schemasOf().get("frozen-streak.schema.json") as { [key: string]: Json };
  const properties = schema["properties"] as { [key: string]: { [key: string]: Json } };
  assert.equal(properties["outcome"]?.["const"], "blocked");
});

/** The integer `enum` lists of a schema. */
function integerEnums(node: Json, acc: number[][] = []): number[][] {
  if (Array.isArray(node)) {
    for (const item of node) integerEnums(item, acc);
  } else if (node !== null && typeof node === "object") {
    const members = node["enum"];
    if (Array.isArray(members) && members.every((value) => typeof value === "number")) {
      acc.push(members as number[]);
    }
    for (const value of Object.values(node)) integerEnums(value, acc);
  }
  return acc;
}
