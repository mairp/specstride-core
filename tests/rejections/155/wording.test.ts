/**
 * T132 — the wording of feature 155 holds no forecast word (spec 155,
 * F155-FR-009, -076; F154-FR-008): "No requirement, report row or printed
 * line of this feature MUST promise a saving. It MAY state a count under a
 * stated rule, a share, a ceiling under stated assumptions, a cost or an
 * invariant."
 *
 * What is read, each as the text a reader sees:
 *
 * - the trial records `specs/155-true-rejections/trials/*.json` (T130), as
 *   bytes and as the values of their strings;
 * - `specs/155-true-rejections/verified.md` (T131);
 * - the report's rows of `loop.rejections.reportRows` on the frozen copy of
 *   feature 153 (`report155` of the report tests, switch on: terse and
 *   `--json`) and the report with the switch off;
 * - the bound line: `boundLineOf` over the `specstride.lever-bound/1` record
 *   with no lever, one lever and two levers, and the lines the engine prints
 *   at launch on FX-155-BOUND with `budget.lever.bound` on (the stub engine).
 *
 * A forecast word is a word of promise about time or money: `faster`, a
 * saving (`save`, `saved`, `saving`, `savings`), `speed-up`, a multiplier
 * sign `×`, `will`, `percent faster`, `less time`, `shorter`. The numbers of
 * the records are counts and shares under their stated rules, and they stand.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

import { boundLineOf, leverBoundRecordOf } from "../../../packages/core/src/lever/bound.ts";
import { fixture155 } from "../../inertness/155/helpers.ts";
import {
  report155,
  workspace155,
  SWITCH,
} from "../../../packages/cli/test/inspect/rows-155-helpers.ts";
/** The environment alias of `budget.lever.bound` (annex K §K.8, the derived name). */
const BOUND_ALIAS = "SPECSTRIDE_BUDGET_LEVER_BOUND";

const REPO = join(import.meta.dirname, "../../..");
const TRIALS = join(REPO, "specs/155-true-rejections/trials");
const VERIFIED = join(REPO, "specs/155-true-rejections/verified.md");

/** The forecast words (F155-FR-009, F155-FR-076): a promise of a saving, never a count. */
export const FORECAST_WORDS: Readonly<Record<string, RegExp>> = Object.freeze({
  faster: /\bfaster\b/i,
  save: /\bsave\b/i,
  saved: /\bsaved\b/i,
  saving: /\bsaving\b/i,
  savings: /\bsavings\b/i,
  "speed-up": /\bspeed-?up\b/i,
  "multiplier sign ×": /×/,
  will: /\bwill\b/i,
  "percent faster": /percent faster/i,
  "less time": /\bless time\b/i,
  shorter: /\bshorter\b/i,
});

/** Every forecast word `text` holds, by name. */
export function forecastWordsIn(text: string): readonly string[] {
  return Object.entries(FORECAST_WORDS)
    .filter(([, pattern]) => pattern.test(text))
    .map(([name]) => name);
}

/** Every string value of a parsed JSON document. */
function stringsOf(value: unknown, out: string[] = []): readonly string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const item of value) stringsOf(item, out);
  else if (value !== null && typeof value === "object") {
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out.push(key);
      stringsOf(item, out);
    }
  }
  return out;
}

function assertNoForecast(text: string, what: string): void {
  const found = forecastWordsIn(text);
  assert.deepEqual(
    found,
    [],
    `${what} holds no forecast word (F155-FR-009, -076); found: ${found.join(", ")}`,
  );
}

test("T132 the trial records hold no forecast word", () => {
  const names = readdirSync(TRIALS)
    .filter((name) => name.endsWith(".json"))
    .sort();
  assert.ok(names.length >= 6, "the records of tier A exist (T130)");
  for (const name of names) {
    const text = readFileSync(join(TRIALS, name), "utf8");
    assertNoForecast(text, `trials/${name} (bytes)`);
    for (const string of stringsOf(JSON.parse(text))) {
      assertNoForecast(string, `trials/${name} (${string.slice(0, 40)})`);
    }
    // The counts under the stated rule stand beside their rule (M1a, F155-SC-001).
    const record = JSON.parse(text) as { firstCase: { attemptsUnderRule: { switchOn: number } } };
    assert.equal(record.firstCase.attemptsUnderRule.switchOn, 117);
  }
});

test("T132 verified.md holds no forecast word and says that the record turns nothing on", () => {
  const text = readFileSync(VERIFIED, "utf8");
  assertNoForecast(text, "specs/155-true-rejections/verified.md");
  assert.match(text, /turns nothing on/);
  assert.match(text, /TRI-1/);
  assert.match(text, /TRI-2/);
  assert.match(text, /TRI-3/);
});

test("T132 the report's rows hold no forecast word (switch off, switch on, terse and --json)", (t) => {
  const ws = workspace155();
  t.after(() => rmSync(ws.root, { recursive: true, force: true }));
  try {
    const off = report155(ws, { HOME: ws.home, [SWITCH]: undefined });
    assert.equal(off.exit, 0, off.err);
    assertNoForecast(off.out, "report, rows off");
    assertNoForecast(off.err, "report, rows off (stderr)");
    const on = report155(ws, { HOME: ws.home, [SWITCH]: "on" });
    assert.equal(on.exit, 0, on.err);
    assert.match(on.out, /source classes over the attributed run files/);
    assert.match(on.out, /frozen run: phase=4 length=92/);
    assertNoForecast(on.out, "report, rows on");
    const json = report155(ws, { HOME: ws.home, [SWITCH]: "on" }, ["--json"]);
    assert.equal(json.exit, 0, json.err);
    for (const string of stringsOf(JSON.parse(json.out))) {
      assertNoForecast(string, `report --json (${string.slice(0, 40)})`);
    }
  } finally {
    rmSync(ws.root, { recursive: true, force: true });
  }
});

test("T132 the bound line holds no forecast word, and no token field", () => {
  const lever = {
    key: "loop.diagnostician.cap",
    role: "diagnostician" as const,
    callsPerAttempt: 1,
    costUsdPerCall: null,
  };
  const lines = [
    boundLineOf(
      leverBoundRecordOf({ diagnosticianCalls: 1, levers: [], runCalls: 90, runCostUsd: null }),
    ),
    boundLineOf(
      leverBoundRecordOf({
        diagnosticianCalls: 1,
        levers: [lever],
        runCalls: 90,
        runCostUsd: null,
      }),
    ),
    boundLineOf(
      leverBoundRecordOf({
        diagnosticianCalls: 2,
        levers: [
          lever,
          {
            ...lever,
            key: "loop.speculation.admission",
            role: "critic" as const,
            costUsdPerCall: 0.01,
          },
        ],
        runCalls: 120,
        runCostUsd: 12,
      }),
    ),
  ];
  for (const line of lines) {
    assert.match(
      line,
      /^bound: per attempt 1 proposer pass, ≤1 critic completion, ≤\d+ diagnostician calls? on a rejected attempt; multiplier \d+/,
    );
    assertNoForecast(line, `the bound line "${line}"`);
    assert.doesNotMatch(line, /token/i);
  }
  assert.equal(
    lines[0],
    "bound: per attempt 1 proposer pass, ≤1 critic completion, ≤1 diagnostician call on a rejected attempt; multiplier 1; run ≤90 calls, cost unknown",
  );
});

test("T132 the lines the engine prints at launch with the bound on hold no forecast word (FX-155-BOUND)", (t) => {
  const alias = BOUND_ALIAS;
  const before = process.env[alias];
  const fixture = fixture155("bound", {
    captureOutput: true,
    // The project pin of the fixture lowers the diagnostician to 0; the
    // quickstart's line is printed with the pin at 1.
    extraConfig: { "budget.lever.bound.diagnosticianCalls": 1 },
  });
  process.env[alias] = "on";
  t.after(() => {
    fixture.restore();
    if (before === undefined) delete process.env[alias];
    else process.env[alias] = before;
  });
  return fixture.run().then((exit) => {
    assert.equal(exit, 2, "the bound fixture's gate fails; the run ends at the reject limit");
    const lines = fixture
      .output()
      .split("\n")
      .map((line) => line.replace(/^\[001-one\] /u, ""));
    const bound = lines.filter((line) => /bound: per attempt/u.test(line));
    assert.equal(bound.length, 1, "one bound line at launch");
    assert.match(
      bound[0]!,
      /^bound: per attempt 1 proposer pass, ≤1 critic completion, ≤1 diagnostician call on a rejected attempt; multiplier 1; run ≤90 calls, cost unknown$/,
    );
    assertNoForecast(bound[0]!, "the launch bound line");
    assertNoForecast(
      lines.filter((line) => /^bound:|lever |budget/i.test(line)).join("\n"),
      "the launch's bound and budget lines",
    );
  });
});
