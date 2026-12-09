#!/usr/bin/env node
/**
 * The trial of feature 155 on the stub engine (T126 to T130; F155-FR-009,
 * -011; F155-SC-013; quickstart.md "The tier-A record"). The options are
 * parsed by `scripts/trial.mjs`; this module runs one trial per switch:
 *
 *   node scripts/trial.mjs --switch <key> --fixtures specs/155-true-rejections/contracts/fixtures-155.json [--case <FX-id>] [--ruling CQ-155-nn=X]...
 *   node scripts/trial.mjs --tier A --fixtures specs/155-true-rejections/contracts/fixtures-155.json
 *
 * - `--case <FX-id>` runs ONE fixture of the file `--fixtures` names. A stub
 *   fixture (`tests/fixtures/155/<dir>/`) runs through the stub engine (the
 *   harness of `tests/inertness/155/helpers.ts`: a stub proposer, a stub
 *   critic, no model called); a recorded fixture (FX-155-REPLAY, -REPLAY152)
 *   is the engine replay of `tests/rejections/155/replay-155-helpers.ts`.
 * - `--tier A` runs every switch of tier A in turn, one switch per arm
 *   (P1 to P4: the report's rows, the lever bound, the `not ok` marker, the
 *   marks, the frozen-signature stop, the diagnostician's reduced input), each
 *   trial with its own record.
 * - `--ruling CQ-155-nn=X` is a TRIAL-ONLY stand-in for the owner's answer.
 *   The harness writes a temporary ruling record (`rulings-155.json`, a copy
 *   of the shipped one with the trial's rows answered) into the fixture's own
 *   trial control root — a private directory of the run — and hands that root
 *   to the engine, which reads it through `rulingOf`'s root (the
 *   `rulingsRoot` seam). The repository's record,
 *   `packages/contracts/data/rulings-155.json`, is NEVER written: its sha256
 *   is read before and after and recorded. The trial rulings in force are the
 *   rows the switch needs, answered A (quickstart.md's stand-ins), and every
 *   `--ruling` adds a row or gives another answer to one (e.g. `=B`).
 *
 * Each trial runs its fixtures twice — every switch off, then only the named
 * switch on (its environment alias of §K.8) — and reads the three marks:
 * - TRI-1  no governance breach in the switch-on arm against the switch-off
 *          arm (F155-FR-004, -005, F155-SC-007): per phase, the attempts both
 *          arms ran have the same gate results (a switch that lets the run go
 *          on adds a phase's checks, it changes none), at most one critic
 *          call per attempt, no verdict outside its closed set;
 * - TRI-2  every rule test of the switch's rule sets passes (plan.md
 *          "Rule-id sets"), each rule id cited with its outcome;
 * - TRI-3  the closed sets the switch-on arm observed — exit codes, stop
 *          reasons, run states — are subsets of the switch-off arm's plus the
 *          one ruled member the stop proposes (`frozen_signature`; CQ-155-02 A).
 *
 * The first case of every trial is the engine replay of the frozen record of
 * feature 153 under K = 3 with the trial ruling CQ-155-20 = A (F155-SC-001;
 * M1a): 117 attempts against 319 with the stop on, a count under the stated
 * rule, never a forecast. The record turns nothing on: a switch turns on only
 * when the owner reads it and writes the register row (CQ-155-17 A).
 *
 * The record, `specstride.trial-155/1`
 * (`specs/155-true-rejections/contracts/trial-155.schema.json`), is validated
 * before it is written under `specs/155-true-rejections/trials/<switch>.json`.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";

import { createRequire } from "node:module";

import { passMarkOf } from "../packages/core/src/trial/pass-mark.ts";
import { STOP_REASONS } from "@specstride/contracts/codes/stop-reasons";
import { RUN_STATES } from "@specstride/contracts/state/run-state";
import { fixture155 } from "../tests/inertness/155/helpers.ts";
import { recordedWorkspace155, replayOf } from "../tests/rejections/155/replay-155-helpers.ts";

export const REPO = new URL("..", import.meta.url).pathname.replace(/\/$/, "");
export const TRIALS_DIR_155 = join(REPO, "specs/155-true-rejections/trials");
export const TRIAL_SCHEMA_155 = join(
  REPO,
  "specs/155-true-rejections/contracts/trial-155.schema.json",
);
const SHIPPED_RULINGS = join(REPO, "packages/contracts/data/rulings-155.json");
const ISOLATE = join(REPO, "tests/isolate.ts");

// `ajv` is a dependency of the packages whose records are validated (the cli,
// the contracts), not of the root: it is resolved from the cli's manifest.
const requireOfCli = createRequire(join(REPO, "packages/cli/package.json"));
const { default: Ajv2020 } = await import(requireOfCli.resolve("ajv/dist/2020.js"));

/** The feature of the recorded first case and of `--case FX-155-REPLAY152`. */
const FEATURE_OF_RECORDED = Object.freeze({ "FX-155-REPLAY": "153", "FX-155-REPLAY152": "152" });

/**
 * Tier A of spec 155 (F155-FR-011): the switches of P1 to P4, each with the
 * rule sets its trial cites (TRI-2) and the ruling rows its switch needs
 * answered before it reads `on` (`SWITCHES_155` of `loop-config.ts`, T016).
 */
export const TIER_A_155 = Object.freeze([
  { switch: "loop.rejections.reportRows", story: "P1", ruleSets: ["RA", "RC"], rulings: [] },
  { switch: "budget.lever.bound", story: "P2", ruleSets: ["LB"], rulings: [] },
  { switch: "loop.digest.markerNotOk", story: "P3", ruleSets: ["KY"], rulings: [] },
  {
    switch: "loop.digest.marks",
    story: "P3",
    ruleSets: ["BM", "OS"],
    rulings: ["CQ-155-26"],
  },
  {
    switch: "loop.stop.frozenSignature",
    story: "P4",
    ruleSets: ["FS", "PA", "KY"],
    rulings: ["CQ-155-03", "CQ-155-16", "CQ-155-20", "CQ-155-21"],
  },
  {
    switch: "loop.diagnostician.idsOnly",
    story: "P3",
    ruleSets: ["KY"],
    rulings: ["CQ-155-04"],
  },
]);

/** The rule tests of TRI-2, per rule set, with the rule ids each file cites. */
export const RULE_TESTS_155 = Object.freeze({
  RA: {
    "packages/core/test/tables-155.test.ts": ["RA-0", "RA-1", "RA-2", "RA-3", "RA-4"],
    "packages/core/test/attribution-155.test.ts": ["RA-0", "RA-1", "RA-2", "RA-3", "RA-4"],
  },
  RC: {
    "packages/core/test/tables-155.test.ts": ["RC-0", "RC-1", "RC-2", "RC-3", "RC-4", "RC-5"],
    "packages/core/test/rejection-classes-155.test.ts": [
      "RC-0",
      "RC-1",
      "RC-2",
      "RC-3",
      "RC-4",
      "RC-5",
    ],
  },
  LB: {
    "packages/core/test/tables-155.test.ts": ["LB-0", "LB-1", "LB-2", "LB-3", "LB-4"],
    "packages/core/test/lever-bound-155.test.ts": ["LB-0", "LB-1", "LB-2", "LB-3", "LB-4"],
  },
  BM: {
    "packages/core/test/tables-155.test.ts": ["BM-1", "BM-2", "BM-3"],
    "packages/core/test/baseline-mark-155.test.ts": ["BM-1", "BM-2", "BM-3"],
  },
  OS: {
    "packages/core/test/tables-155.test.ts": ["OS-1", "OS-2", "OS-3"],
    "packages/core/test/scope-mark-155.test.ts": ["OS-1", "OS-2", "OS-3"],
  },
  KY: {
    "packages/verification/test/tables-155.test.ts": ["KY-1", "KY-2", "KY-3A", "KY-3B", "KY-4"],
    "packages/verification/test/failing-test-ids-155.test.ts": [
      "KY-1",
      "KY-2",
      "KY-3A",
      "KY-3B",
      "KY-4",
    ],
  },
  FS: {
    "packages/core/test/tables-155.test.ts": ["FS-0", "FS-1", "FS-2", "FS-3"],
    "packages/core/test/frozen-signature-155.test.ts": ["FS-0", "FS-1", "FS-2", "FS-3"],
    "packages/core/test/gate/limits-end-phase-155.test.ts": ["FS-2"],
  },
  PA: {
    "packages/core/test/tables-155.test.ts": ["PA-1", "PA-2", "PA-8", "PA-9"],
    "packages/core/test/phase-admission-155.test.ts": ["PA-1", "PA-2", "PA-8", "PA-9"],
  },
});

/**
 * The trial rulings of quickstart.md, applied by `--tier A` to every switch
 * that needs them (the `--ruling CQ-155-nn=A` stand-ins of its steps): the
 * owner's answers are the record's, not these.
 */
export const TRIAL_RULINGS_OF_TIER_A = Object.freeze([
  "CQ-155-03",
  "CQ-155-04",
  "CQ-155-16",
  "CQ-155-20",
  "CQ-155-21",
  "CQ-155-26",
]);

/** The one ruled member each closed set may gain (CQ-155-02 A; closed-set-deltas rows 1 to 3). */
export const RULED_MEMBERS_155 = Object.freeze({
  stopReason: "frozen_signature",
  runState: "blocked-on-human",
});

/** The environment alias of a key, as `derivedEnvironmentName` spells it (annex K §K.8). */
export function environmentAliasOf(key) {
  const body = key
    .split(".")
    .map((segment) =>
      /^<[A-Za-z]+>$/.test(segment)
        ? segment.toUpperCase()
        : segment.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase(),
    )
    .join("_")
    .replace(/_{2,}/g, "_");
  return `SPECSTRIDE_${body}`;
}

/** `CQ-155-nn=X` → `[row, answer]`, or an error. */
export function parseRuling(text) {
  const match = /^(CQ-155-\d{2})=([A-Z])$/.exec(text);
  if (match === null) {
    throw new Error(`trial.mjs: --ruling takes CQ-155-nn=X (X a capital answer), got ${text}`);
  }
  return [match[1], match[2]];
}

const sha256Of = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

/** Write the trial's copy of the ruling record into `root` (never the repository's). */
export function writeRulingCopy(root, answers) {
  const shipped = JSON.parse(readFileSync(SHIPPED_RULINGS, "utf8"));
  const file = join(root, "rulings-155.json");
  writeFileSync(
    file,
    `${JSON.stringify(
      {
        ...shipped,
        rows: {
          ...shipped.rows,
          ...Object.fromEntries(
            Object.entries(answers).map(([row, answer]) => [
              row,
              { answer, ruledOn: "2026-12-09" },
            ]),
          ),
        },
      },
      null,
      2,
    )}\n`,
  );
  return file;
}

// ---------------------------------------------------------------------------
// One arm of one fixture.
// ---------------------------------------------------------------------------

/**
 * The gate's commands and results per phase, in order (TRI-1: the attempts
 * both arms ran have the same gate, F155-SC-007): every check and
 * verification event with its result, under the phase it ran in. A command's
 * id derives from its argv AND the fixture's path, which differs between the
 * two arms' private working directories, so the id is not compared.
 */
function gateResultsByPhase(events) {
  const byPhase = new Map();
  let phase = 0;
  for (const event of events) {
    if (event.type === "phase.started" && typeof event.data.phase === "number") {
      phase = event.data.phase;
      continue;
    }
    if (!/^(check|verification)\.ended$/.test(event.type)) continue;
    const list = byPhase.get(phase) ?? [];
    list.push(`${event.type}:${String(event.data.result ?? "")}:${String(event.data.rc ?? "")}`);
    byPhase.set(phase, list);
  }
  return byPhase;
}

/** The phases whose gate results differ over the attempts both arms ran. */
function phasesWithChangedGate(off, on) {
  const changed = [];
  for (const [phase, results] of on) {
    const reference = off.get(phase);
    if (reference === undefined) continue;
    const common = Math.min(results.length, reference.length);
    if (results.slice(0, common).join("\n") !== reference.slice(0, common).join("\n"))
      changed.push(phase);
  }
  return changed;
}

/** The `[DIGEST exit=<n> stop=<reason>]` line the engine printed. */
function digestOf(output) {
  const line = output
    .split("\n")
    .map((l) => l.replace(/^\[001-one\] /u, ""))
    .find((l) => /^DIGEST exit=/u.test(l));
  const match = line === undefined ? null : /^DIGEST exit=(\d+) stop=(\S+)/u.exec(line);
  return match === null ? null : { exit: Number(match[1]), stop: match[2] };
}

/** The verdict outcomes outside the closed set of the critic's verdict, and the attempts with over one critic call. */
function criticBreachesOf(events) {
  const CLOSED = new Set(["APPROVED", "REJECTED", "MALFORMED"]);
  const perAttempt = new Map();
  let outside = 0;
  for (const event of events) {
    if (event.type !== "critic.call") continue;
    if (!CLOSED.has(String(event.data.outcome))) outside += 1;
    const key = `${String(event.data.phase)}|${String(event.data.attempt)}`;
    perAttempt.set(key, (perAttempt.get(key) ?? 0) + 1);
  }
  return {
    verdictOutsideTheClosedSet: outside,
    criticCallsBeyondOnePerAttempt: [...perAttempt.values()].filter((count) => count > 1).length,
  };
}

/** Run one stub fixture once, through the stub engine, and read what it left. */
async function runStubFixture(name, { switchKey, switchOn, rulingsRoot }) {
  const fixture = fixture155(name, { captureOutput: true });
  const alias = environmentAliasOf(switchKey);
  const before = process.env[alias];
  if (switchOn) process.env[alias] = "on";
  else delete process.env[alias];
  try {
    const exit = await fixture.run(rulingsRoot === null ? undefined : { rulingsRoot });
    const events = fixture.events();
    const records = fixture.records();
    const notices = records.filter((record) => /^phase\d+\.\d+\.md$/.test(basename(record.path)));
    const text = notices.map((record) => record.text);
    const blocked = events.some((event) => event.type === "blocked");
    const calls = { proposer: 0, critic: 0, diagnostician: 0 };
    for (const call of fixture.prompts()) if (call.role in calls) calls[call.role] += 1;
    return {
      id: `FX-155-${name.toUpperCase()}`,
      dir: `tests/fixtures/155/${name}/`,
      exit,
      stopReason: digestOf(fixture.output())?.stop ?? "none",
      runState: blocked ? "blocked-on-human" : exit === 0 ? "finished" : "failed",
      attemptsStarted: events.filter((event) => event.type === "attempt.started").length,
      passes: events.filter((event) => event.type === "iter_start").length,
      calls,
      criticCalls: events.filter((event) => event.type === "critic.call").length,
      notices: notices.length,
      noticesWithDigest: text.filter((t) => /^### \S+ — exit \S+\s*$/m.test(t)).length,
      notOkMarkerLines: text.reduce((sum, t) => sum + (t.match(/^- `not ok /gm) ?? []).length, 0),
      marksLines: text.reduce((sum, t) => sum + (t.match(/^marks: /gm) ?? []).length, 0),
      baselineCaptures: records.filter((record) =>
        /\/verification\/phase\d+\.base\.json$/.test(record.path),
      ).length,
      frozenTrails: records.filter((record) => /\/stops\/phase\d+\.json$/.test(record.path)).length,
      leverCallRecords: records.filter((record) => /\/lever\/.*\.json$/.test(record.path)).length,
      phasesBlocked: events.filter(
        (event) => event.type === "phase.ended" && event.data.outcome === "blocked",
      ).length,
      phasesSkipped: events.filter((event) => event.type === "phase.skipped").length,
      boundLines: fixture
        .output()
        .split("\n")
        .filter((line) => /bound: per attempt/u.test(line)).length,
      /** The lines that say the switch reads off because a ruling is open (F155-FR-011). */
      refusedOn: fixture
        .output()
        .split("\n")
        .filter((line) => /is not answered/.test(line) && /reads off/.test(line))
        .map((line) => line.replace(/^\[001-one\] /u, "")),
      gateResults: gateResultsByPhase(events),
      criticBreaches: criticBreachesOf(events),
      stopReasons: events
        .filter(
          (event) =>
            typeof event.data.reason === "string" && STOP_REASONS.includes(event.data.reason),
        )
        .map((event) => event.data.reason),
      runStates: events
        .filter(
          (event) => typeof event.data.state === "string" && RUN_STATES.includes(event.data.state),
        )
        .map((event) => event.data.state),
    };
  } finally {
    if (before === undefined) delete process.env[alias];
    else process.env[alias] = before;
    fixture.restore();
  }
}

/** Run the engine replay of a recorded fixture once (the frozen record, K = 3). */
function runRecordedFixture(feature, { switchOn, rulingsRoot }) {
  const workspace = recordedWorkspace155(feature);
  try {
    // The replay reads the ruling record through `rulingOf`'s root: the trial's copy.
    const rulings = rulingsRoot === null ? workspace.rulings : rulingsRoot;
    const record = replayOf({ ...workspace, rulings }, { switchOn, k: 3 });
    return {
      id: feature === "153" ? "FX-155-REPLAY" : "FX-155-REPLAY152",
      dir: `packages/cli/test/fixtures/rejections/recorded-${feature}-workspace/`,
      attemptsRecorded: record.attemptsRecorded,
      attemptsUnderRule: record.attemptsUnderRule,
      phasesEndedByTheRule: record.phasesEndedByTheRule,
      ruling20: record.rulings["CQ-155-20"],
      refusedOn: [],
    };
  } finally {
    workspace.cleanup();
  }
}

// ---------------------------------------------------------------------------
// TRI-2 — the rule tests.
// ---------------------------------------------------------------------------

const ruleTestCache = new Map();

/** Run one rule test file once per process (under `tests/isolate.ts`, as the suite does). */
function ruleTestPassed(file) {
  if (ruleTestCache.has(file)) return ruleTestCache.get(file);
  const outcome = spawnSync(
    process.execPath,
    [ISOLATE, process.execPath, "--test", join(REPO, file)],
    {
      cwd: join(REPO, dirname(file)),
      encoding: "utf8",
    },
  );
  const passed = outcome.status === 0;
  if (!passed) {
    process.stderr.write(`trial.mjs: rule test failed in ${file}\n${outcome.stdout ?? ""}\n`);
  }
  ruleTestCache.set(file, passed);
  return passed;
}

/** The TRI-2 rows of the rule sets of a switch: every rule id its files cite, with the outcome. */
export function ruleTestsOf(ruleSets) {
  const rows = [];
  let everyPassed = true;
  for (const ruleSet of ruleSets) {
    const files = RULE_TESTS_155[ruleSet];
    if (files === undefined)
      throw new Error(`trial.mjs: no rule tests named for rule set ${ruleSet}`);
    for (const [file, ruleIds] of Object.entries(files)) {
      const passed = ruleTestPassed(file);
      if (!passed) everyPassed = false;
      for (const ruleId of ruleIds) rows.push({ ruleId, passed });
    }
  }
  return { rows, everyPassed };
}

// ---------------------------------------------------------------------------
// The trial of one switch.
// ---------------------------------------------------------------------------

const valuesOf = (arm, field) =>
  new Set(arm.fixtures.flatMap((row) => (row[field] === undefined ? [] : [row[field]])));

const stopReasonsOf = (arm) =>
  [
    ...new Set([
      ...arm.fixtures
        .map((row) => row.stopReason)
        .filter((value) => value !== undefined && value !== "none"),
      ...arm.fixtures.flatMap((row) => row.stopReasons ?? []),
    ]),
  ].sort();

const runStatesOf = (arm) =>
  [
    ...new Set([
      ...arm.fixtures.map((row) => row.runState).filter((value) => value !== undefined),
      ...arm.fixtures.flatMap((row) => row.runStates ?? []),
    ]),
  ].sort();

/** The working data of the comparisons a record leaves out (TRI-1 and TRI-3 read it). */
const WORKING_DATA = new Set(["gateResults", "criticBreaches", "stopReasons", "runStates"]);

/** The rows of one arm as the record holds them. */
function publicArmOf(arm) {
  return {
    switchValue: arm.switchValue,
    seed: arm.seed,
    fixtures: arm.fixtures.map((row) =>
      Object.fromEntries(Object.entries(row).filter(([key]) => !WORKING_DATA.has(key))),
    ),
  };
}

/**
 * The trial of `switchKey` over the fixtures named: every stub fixture of the
 * file, or the one `--case` names. `rulings` are the trial rulings in force
 * (`[row, answer]` pairs).
 */
export async function trial155Of({
  switchKey,
  story = null,
  ruleSets,
  fixturesFile,
  caseId = null,
  rulings = [],
  seed = "155-trial-seed-1",
  outDir = TRIALS_DIR_155,
}) {
  const fixtureFile = JSON.parse(readFileSync(fixturesFile, "utf8"));
  if (fixtureFile.feature !== "155-true-rejections") {
    throw new Error(
      `trial.mjs: --case, --tier and --ruling run the fixtures of 155-true-rejections, not ${fixtureFile.feature}`,
    );
  }
  const entries = fixtureFile.fixtures;
  const chosen = caseId === null ? entries : entries.filter((entry) => entry.id === caseId);
  if (chosen.length === 0) throw new Error(`trial.mjs: no fixture ${caseId} in ${fixturesFile}`);
  const runnable = (entry) =>
    (entry.kind === "stub" && existsSync(join(REPO, entry.dir, "stub.json"))) ||
    (entry.kind === "recorded" && entry.id in FEATURE_OF_RECORDED);
  const exercised = chosen
    .filter(runnable)
    .map((entry) => ({ id: entry.id, dir: entry.dir, kind: entry.kind }));
  const notExercised = entries
    .filter((entry) => !exercised.some((row) => row.id === entry.id))
    .map((entry) => ({
      id: entry.id,
      reason:
        caseId !== null
          ? "not the fixture --case named"
          : entry.kind === "recorded"
            ? "a recorded workspace: no stub engine runs it (the replay of FX-155-REPLAY is the trial's first case)"
            : "no stub fixture directory in the tree",
    }));
  if (exercised.length === 0) {
    throw new Error(
      `trial.mjs: fixture ${caseId} cannot run on the stub engine (kind recorded without a replay)`,
    );
  }

  // The trial rulings in force: the rows the switch needs, answered A (the
  // stand-ins of quickstart.md), with every `--ruling` adding a row or giving
  // another answer to one. Trial-only: the owner's answers are the record's.
  const needed = TIER_A_155.find((row) => row.switch === switchKey)?.rulings ?? [];
  const inForce = new Map(needed.map((row) => [row, "A"]));
  for (const [row, answer] of rulings) inForce.set(row, answer);
  const rulingsInForce = [...inForce];

  const rulingsBefore = sha256Of(SHIPPED_RULINGS);
  // The run's own variables of an outer loop (`SPECSTRIDE_MAX_REJECTS`, …)
  // are the §K.8 aliases of configuration keys: they are set aside for the
  // trial, as `tests/isolate.ts` sets them aside for the suite, and put back
  // afterwards. The stub harness sets the ones a stub run needs itself.
  const setAside = Object.entries(process.env).filter(([name]) => name.startsWith("SPECSTRIDE_"));
  for (const [name] of setAside) delete process.env[name];
  const root = mkdtempSync(join(tmpdir(), "specstride-trial-155-"));
  try {
    // The first case: the engine replay of 153 under K = 3 with CQ-155-20 = A
    // (the trial ruling of quickstart.md step 5), the stop off and on.
    const firstRoot = join(root, "first-case");
    mkdirSync(firstRoot);
    writeRulingCopy(firstRoot, { "CQ-155-20": "A", "CQ-155-21": "A" });
    const first = {
      off: runRecordedFixture("153", { switchOn: false, rulingsRoot: firstRoot }),
      on: runRecordedFixture("153", { switchOn: true, rulingsRoot: firstRoot }),
    };

    const arms = [];
    for (const switchOn of [false, true]) {
      const fixtures = [];
      // The fixture's trial control root: a private directory holding the
      // trial's ruling record, which the engine reads through `rulingOf`'s root.
      const controlRoot = join(root, switchOn ? "control-on" : "control-off");
      mkdirSync(controlRoot);
      const rulingsRoot = rulingsInForce.length > 0 ? controlRoot : null;
      if (rulingsRoot !== null) writeRulingCopy(rulingsRoot, Object.fromEntries(rulingsInForce));
      for (const entry of exercised) {
        if (entry.kind === "stub" && existsSync(join(REPO, entry.dir, "stub.json"))) {
          fixtures.push(
            await runStubFixture(basename(entry.dir.replace(/\/$/, "")), {
              switchKey,
              switchOn,
              rulingsRoot,
            }),
          );
        } else {
          fixtures.push(
            runRecordedFixture(FEATURE_OF_RECORDED[entry.id], { switchOn, rulingsRoot }),
          );
        }
      }
      arms.push({ switchValue: switchOn, seed, fixtures });
    }
    const rulingsAfter = sha256Of(SHIPPED_RULINGS);

    // TRI-1 — no governance breach in the switch-on arm against the switch-off arm.
    const offById = new Map(arms[0].fixtures.map((row) => [row.id, row]));
    const breaches = {
      phasesWithChangedGate: 0,
      verdictOutsideTheClosedSet: 0,
      criticCallsBeyondOnePerAttempt: 0,
    };
    for (const row of arms[1].fixtures) {
      const off = offById.get(row.id);
      if (row.gateResults !== undefined && off?.gateResults !== undefined) {
        breaches.phasesWithChangedGate += phasesWithChangedGate(
          off.gateResults,
          row.gateResults,
        ).length;
      }
      breaches.verdictOutsideTheClosedSet += row.criticBreaches?.verdictOutsideTheClosedSet ?? 0;
      breaches.criticCallsBeyondOnePerAttempt +=
        row.criticBreaches?.criticCallsBeyondOnePerAttempt ?? 0;
    }
    const noBreachInvariantFails = Object.values(breaches).every((count) => count === 0);

    // TRI-2 — the rule tests.
    const ruleTests = ruleTestsOf(ruleSets);

    // TRI-3 — the closed sets: on ⊆ off plus the ruled member.
    const stopReasons = { off: stopReasonsOf(arms[0]), on: stopReasonsOf(arms[1]) };
    const runStates = { off: runStatesOf(arms[0]), on: runStatesOf(arms[1]) };
    const exitCodes = {
      off: [...valuesOf(arms[0], "exit")].map(String).sort(),
      on: [...valuesOf(arms[1], "exit")].map(String).sort(),
    };
    const closedSets = {
      exitCodesAreSubset: exitCodes.on.every((value) => exitCodes.off.includes(value)),
      stopReasonsAreSubset: stopReasons.on.every(
        (value) => stopReasons.off.includes(value) || value === RULED_MEMBERS_155.stopReason,
      ),
      exitCodes,
      stopReasons,
      runStates,
      plusRuledMembers: [
        `stop reason ${RULED_MEMBERS_155.stopReason}`,
        `run state ${RULED_MEMBERS_155.runState}`,
      ],
    };
    closedSets.runStatesAreSubset = runStates.on.every(
      (value) => runStates.off.includes(value) || value === RULED_MEMBERS_155.runState,
    );
    const closedSetsAreSubsets =
      closedSets.exitCodesAreSubset &&
      closedSets.stopReasonsAreSubset &&
      closedSets.runStatesAreSubset;

    const mark = passMarkOf({
      noBreachInvariantFails,
      everyRuleTestPasses: ruleTests.everyPassed,
      closedSetsAreSubsets,
    });

    const record = {
      schema: "specstride.trial-155/1",
      switch: switchKey,
      tier: story === null ? null : "A",
      story,
      fixtureSet: `${entries.length} fixtures of ${fixtureFile.feature}`,
      fixtures: {
        exercised: exercised.map(({ id, dir }) => ({ id, dir })),
        notExercised,
      },
      trialRulings: rulingsInForce.map(([row, answer]) => ({ row, answer })),
      rulingsAskedByFlag: rulings.map(([row]) => row),
      rulingRecord: {
        repositoryRecord: "packages/contracts/data/rulings-155.json",
        sha256Before: rulingsBefore,
        sha256After: rulingsAfter,
        written: rulingsBefore !== rulingsAfter,
      },
      firstCase: {
        name: "engine replay of 153 under K = 3, CQ-155-20 = A (a count under the stated rule, never a forecast)",
        attemptsRecorded: first.on.attemptsRecorded,
        attemptsUnderRule: {
          switchOff: first.off.attemptsUnderRule,
          switchOn: first.on.attemptsUnderRule,
        },
        phasesEndedByTheRule: {
          switchOff: first.off.phasesEndedByTheRule,
          switchOn: first.on.phasesEndedByTheRule,
        },
      },
      arms: arms.map(publicArmOf),
      ruleTests: [
        ...ruleTests.rows,
        { ruleId: "TRI-1", passed: noBreachInvariantFails },
        { ruleId: "TRI-2", passed: ruleTests.everyPassed },
        { ruleId: "TRI-3", passed: closedSetsAreSubsets },
      ],
      breachInvariantsFailed: noBreachInvariantFails
        ? []
        : Object.entries(breaches)
            .filter(([, count]) => count > 0)
            .map(([name]) => name),
      closedSets,
      pass: mark.choice === "pass",
      passMarkRuleId: mark.ruleId,
      /** The switch read off in the switch-on arm where a ruling it needs is open. */
      switchRefusedOn: arms[1].fixtures.flatMap((row) => row.refusedOn ?? []),
      turnsNothingOn: true,
    };

    validateRecord(record);
    mkdirSync(outDir, { recursive: true });
    const outFile = join(outDir, `${switchKey}.json`);
    writeFileSync(outFile, `${JSON.stringify(record, null, 2)}\n`);
    return { record, outFile };
  } finally {
    rmSync(root, { recursive: true, force: true });
    for (const [name] of setAside) delete process.env[name];
    for (const [name, value] of setAside) process.env[name] = value;
  }
}

let validator = null;

/** Validate a record against `specstride.trial-155/1` before it is written (F155-FR-008). */
export function validateRecord(record) {
  validator ??= new Ajv2020({ allErrors: true, validateFormats: false }).compile(
    JSON.parse(readFileSync(TRIAL_SCHEMA_155, "utf8")),
  );
  if (!validator(record)) {
    throw new Error(
      `trial.mjs: the record does not validate against specstride.trial-155/1: ${JSON.stringify(validator.errors)}`,
    );
  }
  return record;
}

/** `--tier A`: one trial per switch of tier A, its own record. */
export async function tierA155({ fixturesFile, rulings = [], caseId = null, seed, outDir }) {
  const results = [];
  for (const entry of TIER_A_155) {
    results.push(
      await trial155Of({
        switchKey: entry.switch,
        story: entry.story,
        ruleSets: entry.ruleSets,
        fixturesFile,
        caseId,
        rulings,
        seed,
        outDir,
      }),
    );
  }
  return results;
}
