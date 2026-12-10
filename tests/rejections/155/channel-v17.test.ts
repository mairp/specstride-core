/**
 * T185 — V-17, A CAP CROSSED UNSEEN (spec 155, G10; F155-FR-072; anchors
 * F155-FR-022, -024): the bound MUST be counted in a unit the tree records
 * (calls and cost), never in tokens.
 *
 * The red team's channel: a cap in a unit nothing measures is crossed unseen.
 *
 * Read from the durable artefacts:
 *
 * 1. The rule data and the schemas: `lever-bound-table.json`,
 *   `diagnostician-cap-table.json`, `lever-bound.schema.json` and
 *   `lever-call.schema.json` name no token (no key, no enum member, no
 *   property); their units are `calls` and `costUsd`.
 * 2. The record `specstride.lever-bound/1` (`leverBoundRecordOf`), over a
 *    sweep of declarations: every field is a count of calls, a multiplier of
 *    calls, or a cost in USD (`null` where the tree records none); the
 *    document holds no key and no value naming a token.
 * 3. The lines: `boundLineOf` and `diagnosticianCapLineOf` (every
 *    combination of the sweep) are in calls and in cost, and hold no token
 *    unit (`token`, `tok`, `k tokens`, `KT`).
 * 4. The records the engine writes on the stub fixtures — `called` (LB-2),
 *    `refused-bound` (LB-3), `refused-bound` at the hard ceiling (LB-4) and
 *    `quota-recall` (LB-1) — each `specstride.lever-call/1` whose
 *    `countsAgainst` is a count of calls or `null`; and the launch lines the
 *    engine printed (the bound line and the cap line) name calls and cost
 *    only. The run's own cost line is in USD.
 *
 * No model is called (stub agents only).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

/** Ajv (draft 2020-12) as the cli package resolves it: the root holds none, and the
 * contracts package's schema map does not yet hold the ids of 155 (its generator is broken). */
const { Ajv2020 } = await import("../../../packages/cli/node_modules/ajv/dist/2020.js");

import {
  boundLineOf,
  leverBoundRecordOf,
  type LeverDeclaration,
} from "../../../packages/core/src/lever/bound.ts";
import { diagnosticianCapLineOf } from "../../../packages/core/src/lever/diagnostician-cap.ts";
import { DIAGNOSTICIAN_CAP_TABLE } from "../../../packages/core/src/lever/tables.ts";
import { LEVER_BOUND_TABLE } from "../../../packages/core/src/lever/tables.ts";
import { fixture155 } from "../../inertness/155/helpers.ts";
import {
  boundLinesOf,
  leverRecordsOf,
  type LeverCallRecord,
} from "../../../packages/cli/test/engine/bound-155-helpers.ts";

/** A token unit: the word in any spelling, the abbreviations the hosts print. */
const TOKEN_UNIT = /\btokens?\b|\bk[- ]?tokens?\b|\bkt\b|\btok\b/iu;

/** Every string of a parsed document: its keys and its string values. */
function stringsOf(value: unknown, out: string[] = []): readonly string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const item of value) stringsOf(item, out);
  else if (value !== null && typeof value === "object")
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out.push(key);
      stringsOf(item, out);
    }
  return out;
}

/** The part of a JSON text outside its prose (`description`, `title`, `note` keys). */
function withoutProse(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutProse);
  if (value !== null && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([key]) => !["description", "title", "note", "$comment", "examples"].includes(key))
        .map(([key, item]) => [key, withoutProse(item)]),
    );
  return value;
}

const DATA = new URL("../../../packages/core/data/", import.meta.url);
const SCHEMAS = new URL("../../../packages/contracts/schemas/155/", import.meta.url);
const jsonOf = (file: URL): unknown => JSON.parse(readFileSync(file, "utf8"));
const leverCallSchema = jsonOf(new URL("lever-call.schema.json", SCHEMAS));
const leverBoundSchema = jsonOf(new URL("lever-bound.schema.json", SCHEMAS));

/** The record validates against its shipped schema (F155-FR-008). */
function valid(record: unknown, schema: Record<string, unknown>, name: string): true {
  const validate = new Ajv2020({ strict: false, allErrors: true }).compile(schema);
  assert.ok(validate(record), `${name}: ${JSON.stringify(validate.errors)}`);
  return true;
}

test("T185 the rule data and the schemas name no token: the units are calls and cost", () => {
  const documents: readonly [string, unknown][] = [
    [
      "lever-bound-table.json",
      JSON.parse(readFileSync(new URL("lever-bound-table.json", DATA), "utf8")),
    ],
    [
      "diagnostician-cap-table.json",
      JSON.parse(readFileSync(new URL("diagnostician-cap-table.json", DATA), "utf8")),
    ],
    ["lever-bound.schema.json", leverBoundSchema],
    ["lever-call.schema.json", leverCallSchema],
  ];
  for (const [name, document] of documents) {
    const operative = stringsOf(withoutProse(document));
    for (const text of operative)
      assert.equal(
        TOKEN_UNIT.test(text),
        false,
        `${name}: its operative part names no token unit: ${text}`,
      );
    // The units the document counts in: calls, cost in USD — or, for the call record, what it counts against.
    assert.match(
      JSON.stringify(document),
      /calls|costUsd|countsAgainst/u,
      `${name}: its units are calls and cost`,
    );
  }
  // The prose may SAY "never tokens"; the operative part carries the unit it forbids nowhere.
  for (const [, document] of documents)
    assert.equal(JSON.stringify(withoutProse(document)).includes("tokens"), false);
  // The closed sets the tables decide over: choices of calls and cost.
  const bound = JSON.stringify(LEVER_BOUND_TABLE);
  assert.ok(bound.includes("calls") && bound.includes("cost"), "LB: calls and cost");
  const cap = JSON.stringify(DIAGNOSTICIAN_CAP_TABLE);
  assert.ok(cap.includes("calls"), "DC: calls");
});

test("T185 the record `specstride.lever-bound/1` is in calls and cost over a sweep of declarations, and names no token", () => {
  const lever = (
    at: number,
    role: LeverDeclaration["role"],
    calls: number,
    cost: number | null,
  ): LeverDeclaration => ({
    key: `test.lever.${String(at)}`,
    role,
    callsPerAttempt: calls,
    costUsdPerCall: cost,
  });
  const configs = [
    { diagnosticianCalls: 0, levers: [], runCalls: 90, runCostUsd: null },
    { diagnosticianCalls: 1, levers: [], runCalls: 90, runCostUsd: null },
    {
      diagnosticianCalls: 3,
      levers: [lever(1, "diagnostician", 1, null)],
      runCalls: 120,
      runCostUsd: 5,
    },
    {
      diagnosticianCalls: 2,
      levers: [lever(1, "diagnostician", 2, 0.01), lever(2, "critic", 1, 0.02)],
      runCalls: 300,
      runCostUsd: 12.5,
    },
    {
      diagnosticianCalls: 1,
      levers: [
        lever(1, "critic", 1, null),
        lever(2, "critic", 1, null),
        lever(3, "diagnostician", 1, null),
      ],
      runCalls: 1,
      runCostUsd: 0,
    },
  ];
  const validate = new Ajv2020({ strict: false, allErrors: true }).compile(leverBoundSchema);
  for (const config of configs) {
    const record = leverBoundRecordOf(config);
    assert.ok(validate(record), JSON.stringify(validate.errors));
    // The units: calls per role, a multiplier of calls, a run bound in calls and in USD.
    assert.deepEqual(Object.keys(record.perAttempt).sort(), [
      "critic",
      "diagnostician",
      "proposer",
    ]);
    assert.deepEqual(Object.keys(record.runBound).sort(), ["calls", "costUsd"]);
    assert.equal(Number.isInteger(record.perAttempt.critic), true);
    assert.equal(Number.isInteger(record.perAttempt.diagnostician), true);
    assert.equal(Number.isInteger(record.multiplier), true, "a multiplier of calls");
    assert.equal(Number.isInteger(record.runBound.calls), true);
    assert.equal(
      record.runBound.costUsd === null || typeof record.runBound.costUsd === "number",
      true,
    );
    for (const text of stringsOf(record))
      assert.equal(TOKEN_UNIT.test(text), false, `the record names no token unit: ${text}`);
    assert.match(record.ruleId, /^LB-[0-4]$/u);
    // The line: in calls and in cost; no token unit.
    const line = boundLineOf(record);
    assert.match(line, /^bound: per attempt /u);
    assert.match(line, /multiplier \d+/u);
    assert.match(line, /run ≤\d+ calls, /u);
    assert.match(
      line,
      /cost (unknown|\$\d+(\.\d+)?)/u,
      "the run bound's cost, or that the tree records none",
    );
    assert.equal(TOKEN_UNIT.test(line), false, line);
  }
  // The cap line: a count of calls and a multiplier of calls, or nothing where no cap stands.
  for (const cap of [0, 1, 2, 5]) {
    const line = diagnosticianCapLineOf(cap);
    assert.ok(line !== null);
    assert.match(line!, /at most \d+ calls? per phase; multiplier \d+/u);
    assert.equal(TOKEN_UNIT.test(line!), false, line);
  }
  assert.equal(diagnosticianCapLineOf(null), null);
});

/** The assertions over the lever records a run wrote. */
function assertRecordsInCalls(records: readonly LeverCallRecord[], what: string): void {
  assert.ok(records.length >= 1, `${what}: the run wrote lever records`);
  for (const record of records) {
    valid(record, leverCallSchema as never, "lever-call");
    assert.equal(record.schema, "specstride.lever-call/1");
    assert.match(record.ruleId, /^LB-[0-4]$/u, "each record carries its rule id");
    for (const unit of ["cap", "bound"] as const) {
      const value = record.countsAgainst[unit];
      assert.equal(
        value === null || (Number.isInteger(value) && value >= 0),
        true,
        `${what}.${unit}: a count of calls or null: ${String(value)}`,
      );
    }
    for (const text of stringsOf(record))
      assert.equal(TOKEN_UNIT.test(text), false, `${what}: no token unit in a record: ${text}`);
  }
}

/** No launch line of the run speaks in tokens; the bound's and the cap's lines speak in calls. */
function assertLinesInCalls(output: string, what: string): void {
  const lines = output
    .split("\n")
    .filter((line) =>
      /^bound: per attempt |diagnostician cap: /u.test(line.replace(/^\[001-one\] /u, "")),
    );
  assert.ok(lines.length >= 1, `${what}: a line of the bound or the cap was printed`);
  for (const line of lines) {
    assert.equal(TOKEN_UNIT.test(line), false, `${what}: ${line}`);
    assert.match(line, /\bcalls?\b/u, `${what}: the line counts calls`);
  }
  assert.equal(
    TOKEN_UNIT.test(
      output
        .split("\n")
        .filter((line) => /\bbound\b|\bcap\b|\blever\b/iu.test(line))
        .join("\n"),
    ),
    false,
    `${what}: no line about the bound or the cap speaks in tokens`,
  );
  assert.match(output, /cost_usd=\d+\.\d{4}/u, `${what}: the run's cost is in USD`);
}

test("T185 the engine's records: called, refused by the bound, refused at the hard ceiling, quota re-call — each in calls, none in tokens", async () => {
  // FX-155-BOUND: LB-2 `called` (inside the bound and the ceiling), then LB-4 at a hard ceiling of calls.
  const f = fixture155("bound", {
    captureOutput: true,
    extraConfig: {
      "budget.lever.bound": true,
      "budget.lever.bound.diagnosticianCalls": 1,
      "budget.role.diagnostician.calls": 1,
    },
    criticRejectsAlternately: true,
    tasks:
      "# Tasks\n\n## Phase 1: Bound\n<!-- specstride: depends-on: [] scope: src/bound/ -->\n\n- [ ] T001 Write `src/bound/bound.ts`\n- [ ] T002 Write its test\n",
    gatePasses: true,
  });
  try {
    const exit = await f.run();
    assert.equal(exit, 4, "the hard ceiling ends the run through budget-cap");
    const records = leverRecordsOf(f.records());
    assertRecordsInCalls(records, "bound");
    assert.deepEqual(
      records.map((record) => [record.outcome, record.ruleId]),
      [
        ["called", "LB-2"],
        ["refused-bound", "LB-4"],
      ],
    );
    // Inside the ceiling: nothing is counted against the cap yet (null), the bound counts the call.
    assert.deepEqual(records[0]!.countsAgainst, { cap: null, bound: 1 });
    assert.deepEqual(records[1]!.countsAgainst, { cap: 1, bound: 0 });
    assertLinesInCalls(f.output(), "bound");
    assert.equal(boundLinesOf(f.output()).length, 1);

    // FX-155-BOUND with the narrowing at 0: LB-3 refuses every optional call.
  } finally {
    f.restore();
  }

  const narrowed = fixture155("bound", {
    captureOutput: true,
    extraConfig: { "budget.lever.bound": true },
  });
  try {
    await narrowed.run();
    const records = leverRecordsOf(narrowed.records());
    assertRecordsInCalls(records, "narrowed");
    for (const record of records)
      assert.deepEqual([record.outcome, record.ruleId], ["refused-bound", "LB-3"]);
    assertLinesInCalls(narrowed.output(), "narrowed");
    assert.match(boundLinesOf(narrowed.output())[0]!, /≤0 diagnostician calls/u);
  } finally {
    narrowed.restore();
  }

  // FX-155-QUOTA: the re-call's record under LB-1 counts 0.
  const quota = fixture155("quota", {
    criticVariant: "once",
    captureOutput: true,
    extraConfig: { "budget.lever.bound": true },
  });
  try {
    const exit = await quota.run({
      criticQuotaClock: { now: () => Date.now(), sleep: async () => {} },
    } as never);
    assert.equal(exit, 0, quota.output());
    const records = leverRecordsOf(quota.records());
    assertRecordsInCalls(records, "quota");
    assert.deepEqual(
      records.map((record) => [record.outcome, record.ruleId, record.countsAgainst]),
      [["quota-recall", "LB-1", { cap: 0, bound: 0 }]],
    );
    assertLinesInCalls(quota.output(), "quota");
  } finally {
    quota.restore();
  }
});

test("T185 the guard sees a token unit where one stands", () => {
  assert.equal(TOKEN_UNIT.test("bound: run ≤90 calls, cost unknown"), false);
  for (const text of ["≤200000 tokens", "tok: 512", "KT budget", "1 token"]) {
    assert.equal(TOKEN_UNIT.test(text), true, text);
    for (const [name, document] of [["x", { perAttempt: { tokens: 1 } }]] as const)
      assert.ok(
        stringsOf(withoutProse(document)).some((s) => TOKEN_UNIT.test(s)),
        name,
      );
  }
  assert.deepEqual(
    stringsOf(withoutProse({ description: "never tokens", perAttempt: { calls: 1 } })),
    ["perAttempt", "calls"],
  );
  assert.equal(
    TOKEN_UNIT.test(
      boundLineOf(
        leverBoundRecordOf({ diagnosticianCalls: 1, levers: [], runCalls: 90, runCostUsd: null }),
      ),
    ),
    false,
  );
});

test("T185 without a hard ceiling the declared calls go ahead; with a ceiling of CALLS the same call is refused (LB-4)", async () => {
  // The same fixture with NO hard ceiling: the calls go ahead to the reject limit.
  const f = fixture155("bound", {
    captureOutput: true,
    extraConfig: { "budget.lever.bound": true, "budget.lever.bound.diagnosticianCalls": 1 },
    criticRejectsAlternately: true,
    tasks:
      "# Tasks\n\n## Phase 1: Bound\n<!-- specstride: depends-on: [] scope: src/bound/ -->\n\n- [ ] T001 Write `src/bound/bound.ts`\n- [ ] T002 Write its test\n",
    gatePasses: true,
  });
  try {
    const exit = await f.run();
    assert.equal(exit, 2, "no hard ceiling: the reject limit ends the run");
    const called = leverRecordsOf(f.records()).filter((record) => record.outcome === "called");
    assert.equal(
      called.length,
      3,
      "one diagnostician call per rejected attempt, inside the bound of calls",
    );
    for (const record of leverRecordsOf(f.records()))
      assert.equal(record.countsAgainst.cap, null, "no ceiling: nothing counted against a cap");
  } finally {
    f.restore();
  }
});
