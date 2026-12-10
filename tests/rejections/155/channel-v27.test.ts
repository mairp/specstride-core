/**
 * T189 — V-27, ARITHMETIC AND EXPERIMENT DESIGN (spec 155, G10; F155-FR-076,
 * anchors F155-FR-009, -013, -017): a run MUST be attributed by a stated rule,
 * never by hash alone, and a share MUST never be printed as a speed-up.
 *
 * The red team's channel: a reader who counts a run file because its hash
 * matches, or who reads a share as a saving, makes the record lie twice.
 *
 * Read, each from a durable artefact a run or the report left:
 *
 * 1. The rule (`packages/core/src/report/attribution.ts` `attributionOf`): a
 *    manifest hash that matches, with no link, no snapshot tasks path and no
 *    phase total, is `skip-hash-alone` under RA-4 — never `attribute`; the
 *    choice `attribute` exists only with a durable record other than the hash
 *    (RA-1, RA-2, RA-3). Over every one of the 16 fact combinations, no
 *    `attribute` rests on the hash alone.
 * 2. The recorded workspace of feature 153 (FX-155-REPLAY): the report, terse
 *    and `--json`, with the rows of the feature off and on, names every run
 *    file it skips with `reason=hash-alone` or `unattributable` and its rule
 *    id; among the files it reads, each is held by a link, a snapshot naming
 *    the feature's tasks path, or the phase total — 0 by hash alone (the
 *    independent read of `runFactsOf`, not the report's own list).
 * 3. The rows of the feature on the same copy: every line that carries a
 *    share says `share` (or `not derivable`) and names its numerator and
 *    denominator as a count; none holds a forecast word (`faster`, `save`,
 *    `speed-up`, `will`, `×`, `percent faster`, `less time`, `shorter`), none
 *    says a share is a time or a cost, and the frozen runs and the attempts
 *    are labelled `count`. The same holds of the bound line (a multiplier of
 *    calls, never of time) and of the launch output of the stub engine.
 *
 * No model is called (stub agents only).
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  attributionOf,
  type AttributionFacts,
} from "../../../packages/core/src/report/attribution.ts";
import { ATTRIBUTION_TABLE } from "../../../packages/core/src/report/tables-155.ts";
import {
  boundLineOf,
  leverBoundRecordOf,
  type LeverDeclaration,
} from "../../../packages/core/src/lever/bound.ts";
import { fixture155 } from "../../inertness/155/helpers.ts";
import {
  boundLinesOf,
  leverRecordsOf,
} from "../../../packages/cli/test/engine/bound-155-helpers.ts";
import { controlPlaneOf } from "../../../packages/cli/src/router/guards.ts";
import { engineEventFilesOf, runFactsOf } from "../../../packages/cli/src/inspect/select.ts";
import {
  report155,
  SLUG,
  SWITCH,
  workspace155,
} from "../../../packages/cli/test/inspect/rows-155-helpers.ts";
/** The forecast words of F155-FR-009 / -076 (the list of T132, `wording.test.ts`, kept apart so that file's tests are not re-run here). */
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

const SIGNALS = [
  "linkedOrSoleFeature",
  "snapshotTasksPathMatches",
  "phaseTotalMatches",
  "manifestHashMatches",
] as const satisfies readonly (keyof AttributionFacts)[];

test("T189 the rule: a matching hash alone never attributes — RA-4 skips it, and every `attribute` rests on another durable record", () => {
  // The four rows of the table exist, and RA-4 is the hash's.
  const rows = JSON.stringify(ATTRIBUTION_TABLE);
  for (const id of ["RA-0", "RA-1", "RA-2", "RA-3", "RA-4"]) assert.ok(rows.includes(id), id);

  // Hash alone: skipped, with its reason.
  const hashAlone = attributionOf({
    linkedOrSoleFeature: false,
    snapshotTasksPathMatches: false,
    phaseTotalMatches: false,
    manifestHashMatches: true,
  });
  assert.deepEqual(hashAlone, { choice: "skip-hash-alone", ruleId: "RA-4", reason: "hash-alone" });

  // Nothing durable at all: unattributable.
  assert.deepEqual(
    attributionOf({
      linkedOrSoleFeature: false,
      snapshotTasksPathMatches: false,
      phaseTotalMatches: false,
      manifestHashMatches: false,
    }),
    {
      choice: "skip-unattributable",
      ruleId: "RA-0",
      reason: "unattributable",
    },
  );

  // Every combination: `attribute` only where a record other than the hash holds.
  let attributed = 0;
  let combinations = 0;
  for (let mask = 0; mask < 1 << SIGNALS.length; mask += 1) {
    const facts = Object.fromEntries(
      SIGNALS.map((signal, bit) => [signal, (mask & (1 << bit)) !== 0]),
    ) as AttributionFacts;
    combinations += 1;
    const decision = attributionOf(facts);
    assert.match(decision.ruleId, /^RA-[0-4]$/u, "every decision carries its rule id");
    if (decision.choice === "attribute") {
      attributed += 1;
      const besidesTheHash =
        facts.linkedOrSoleFeature || facts.snapshotTasksPathMatches || facts.phaseTotalMatches;
      assert.equal(besidesTheHash, true, `attributed by the hash alone: ${JSON.stringify(facts)}`);
      assert.equal(decision.reason, null);
    } else {
      assert.notEqual(decision.reason, null, "a skip names its reason");
    }
    // The same durable inputs give the same decision (F155-FR-003).
    assert.deepEqual(attributionOf(facts), decision);
  }
  assert.equal(combinations, 16);
  // RA-1, RA-2 and RA-3 each attribute on their own record (and with the hash); the
  // three combinations that hold ONLY the hash or the total-without-hash do not.
  assert.equal(
    attributed,
    13,
    "the combinations the table attributes; the hash alone is never one of them",
  );
  assert.equal(
    attributionOf({
      linkedOrSoleFeature: false,
      snapshotTasksPathMatches: false,
      phaseTotalMatches: true,
      manifestHashMatches: false,
    }).choice,
    "skip-unattributable",
    "the total without the hash does not attribute either",
  );
});

type Skipped = { readonly file: string; readonly reason: string; readonly ruleId: string };
type Doc = {
  readonly runFiles?: { readonly read: readonly string[]; readonly skipped: readonly Skipped[] };
  readonly rows: readonly {
    readonly row: string;
    readonly value: unknown;
    readonly unit?: string;
  }[];
};

test("T189 the recorded workspace: every run file the report does not read is named with its reason and rule; 0 read by hash alone (rows off and on)", () => {
  const ws = workspace155();
  try {
    for (const rowsOn of [false, true]) {
      const tag = rowsOn ? "rows on" : "rows off";
      const environment = { [SWITCH]: rowsOn ? "1" : undefined };
      const json = report155(ws, environment, ["--json"]);
      assert.equal(json.exit, 0, json.err);
      const doc = JSON.parse(json.out) as Doc;
      assert.ok(doc.runFiles !== undefined, `${tag}: the document names the run files`);
      const { read, skipped } = doc.runFiles!;
      const cp = controlPlaneOf(ws.workdir, ws.control);
      const all = readdirSync(join(ws.control, "runs"))
        .filter((id) => existsSync(join(ws.control, "runs", id, "events.jsonl")))
        .map((id) => `run:${id}:events`);
      assert.equal(all.length, 34);
      assert.deepEqual(
        [...read, ...skipped.map((s) => s.file)].sort(),
        [...all].sort(),
        `${tag}: read or skipped, every file`,
      );
      // Skipped: a reason of the closed pair and a rule id of the table.
      assert.ok(skipped.length >= 1);
      for (const entry of skipped) {
        assert.ok(["hash-alone", "unattributable"].includes(entry.reason), JSON.stringify(entry));
        assert.match(entry.ruleId, /^RA-[04]$/u);
      }
      // The independent read: what holds each READ file is a durable record,
      // never the hash alone.
      const linked = new Set(readdirSync(join(ws.control, "features", SLUG, "runs")));
      const engine = engineEventFilesOf(cp, SLUG);
      assert.deepEqual(
        engine.read.map((file) => file.logicalName),
        read,
      );
      let byHashAlone = 0;
      for (const file of engine.read) {
        const id = file.logicalName.split(":")[1] ?? "";
        const facts = runFactsOf(cp, id);
        assert.match(file.ruleId, /^RA-[123]$/u, `${id}: an attributed rule`);
        const durable =
          linked.has(id) ||
          facts.tasksPath === `specs/${SLUG}/tasks.md` ||
          (facts.phaseTotal === 29 && facts.manifestHash !== null);
        if (!durable) byHashAlone += 1;
        if (file.ruleId === "RA-1") assert.ok(linked.has(id));
      }
      assert.equal(byHashAlone, 0, `${tag}: 0 run files attributed by hash alone`);
      assert.ok(
        skipped.some((entry) => entry.reason === "hash-alone"),
        `${tag}: the two files whose hash alone matches are skipped, not read`,
      );

      // Terse: each skipped file is a line with its reason and its rule.
      const terse = report155(ws, environment, []);
      assert.equal(terse.exit, 0, terse.err);
      const lines = terse.out.split("\n");
      for (const entry of skipped)
        assert.ok(
          lines.includes(
            `run file skipped: ${entry.file} reason=${entry.reason} rule=${entry.ruleId}`,
          ),
          `${tag}: ${entry.file} is named in the terse form`,
        );
      // No forecast word anywhere the report speaks.
      assert.deepEqual(forecastWordsIn(terse.out), [], `${tag} terse: ${terse.out}`);
      assert.deepEqual(forecastWordsIn(json.out), [], `${tag} json`);
    }
  } finally {
    rmSync(ws.root, { recursive: true, force: true });
  }
});

/** The lines of a text that carry a share of the feature (a `share` word). */
function shareLinesOf(text: string): readonly string[] {
  return text.split("\n").filter((line) => /\bshare\b/iu.test(line));
}

test("T189 a share is printed as a share over a stated count — never as a time, a cost or a speed-up", () => {
  const ws = workspace155();
  try {
    const terse = report155(ws, { [SWITCH]: "1" }, []);
    assert.equal(terse.exit, 0, terse.err);
    const shares = shareLinesOf(terse.out);
    assert.ok(shares.length >= 4, `the rows of the feature print shares:\n${shares.join("\n")}`);
    // The share lines that are the feature's (F155-FR-017): each says what it
    // is a share of, and is a count over a stated count or `not derivable`.
    const ofTheFeature = shares.filter((line) =>
      /in scope|out of scope|baseline|flaky|after a hint|after a critic|approvals/iu.test(line),
    );
    assert.ok(ofTheFeature.length >= 4, ofTheFeature.join("\n"));
    for (const line of shares) {
      assert.deepEqual(forecastWordsIn(line), [], `a share line holds no forecast word: ${line}`);
      // Never a duration, a cost, a rate.
      assert.equal(/\b(seconds?|ms|minutes?|hours?|usd|cost|time)\b/iu.test(line), false, line);
    }
    for (const line of ofTheFeature) {
      assert.match(line, /\bshare\b/iu, `labelled a share: ${line}`);
      assert.match(
        line,
        /\d+ of \d+|\d+(\.\d+)? ?%|not derivable|not in the events/iu,
        `a share over a stated count, or not derivable: ${line}`,
      );
    }
    // At least one share is a real count over a count on this record.
    assert.ok(
      ofTheFeature.some((line) => /\d+ of \d+/u.test(line)),
      ofTheFeature.join("\n"),
    );
    // Where no digest exists the report says so, never "not baseline" nor a number.
    assert.ok(terse.out.includes("not derivable"), "the bare notices: not derivable");
    assert.equal(/not baseline/u.test(terse.out), false);
    // The frozen runs are counts under the stated rule, labelled so.
    const frozen = terse.out.split("\n").filter((line) => /frozen|consecutive/iu.test(line));
    assert.ok(frozen.length >= 1, "the frozen runs are printed");
    for (const line of frozen) assert.match(line, /\bcount\b/iu, `labelled a count: ${line}`);
    // JSON: the same discipline over the document's strings.
    const json = report155(ws, { [SWITCH]: "1" }, ["--json"]);
    assert.equal(json.exit, 0);
    assert.deepEqual(forecastWordsIn(json.out), []);
  } finally {
    rmSync(ws.root, { recursive: true, force: true });
  }
});

test("T189 the bound is a multiplier of calls and a cost, never of time; the stub engine's launch prints no saving", async () => {
  // The bound record and its line, for no lever, one lever and two levers.
  const lever = (n: number): LeverDeclaration[] =>
    Array.from({ length: n }, (_, at) => ({
      key: `test.lever.${String(at)}`,
      role: "diagnostician",
      callsPerAttempt: 1,
      costUsdPerCall: null,
    }));
  for (const diagnosticianCalls of [0, 1]) {
    for (const levers of [0, 1, 2]) {
      const record = leverBoundRecordOf({
        diagnosticianCalls,
        levers: lever(levers),
        runCalls: 90,
        runCostUsd: null,
      });
      const line = boundLineOf(record);
      for (const text of [JSON.stringify(record), line]) {
        assert.deepEqual(forecastWordsIn(text), [], text);
        assert.equal(/\b(second|ms|minute|hour|token)s?\b/iu.test(text), false, text);
      }
      assert.match(line, /multiplier \d+/u, "a multiplier of calls");
    }
  }
  // The engine: the launch line of the bound on FX-155-BOUND.
  const f = fixture155("bound", {
    captureOutput: true,
    extraConfig: { "budget.lever.bound": true, "budget.lever.bound.diagnosticianCalls": 1 },
  });
  try {
    const exit = await f.run();
    assert.equal(exit, 2, "the reject limit ends the fixture's run");
    const lines = boundLinesOf(f.output());
    assert.equal(lines.length, 1);
    assert.deepEqual(forecastWordsIn(lines[0]!), [], lines[0]);
    assert.deepEqual(forecastWordsIn(f.output()), [], "the whole launch output");
    for (const record of leverRecordsOf(f.records()))
      assert.deepEqual(forecastWordsIn(JSON.stringify(record)), []);
  } finally {
    f.restore();
  }
});

test("T189 the guard sees a forecast word: the words it looks for are the ones the spec forbids", () => {
  assert.deepEqual(forecastWordsIn("10 of 25 in scope (share 40%)"), []);
  assert.ok(forecastWordsIn("40% faster").includes("faster"));
  assert.ok(forecastWordsIn("a speed-up of 3x").includes("speed-up"));
  assert.ok(forecastWordsIn("this will save 117 attempts").includes("save"));
  assert.ok(forecastWordsIn("a saving of 62%").includes("saving"));
  for (const [name, pattern] of Object.entries(FORECAST_WORDS))
    assert.ok(pattern.source.length > 0, name);
});
