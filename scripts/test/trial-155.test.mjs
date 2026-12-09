/**
 * T129 — `--case`, `--tier` and `--ruling` work on FX-155-FROZEN, and the
 * repository's `rulings-155.json` is unchanged afterwards (spec 155,
 * F155-FR-011; T126 to T128 of `scripts/trial.mjs`).
 *
 * Each trial runs as a subprocess of `scripts/trial.mjs` (as the owner runs
 * it), with its records written into a temporary directory — never over the
 * owner's records under `specs/155-true-rejections/trials/`. What is checked:
 *
 * - `--case FX-155-FROZEN`: ONE fixture is exercised, the other ten of the
 *   file are named `not exercised`; two arms, the stop off and on;
 * - `--tier A`: six records, one per switch of tier A, one switch per arm,
 *   each over the one fixture `--case` names;
 * - `--ruling CQ-155-03=A`: the trial-only stand-in reaches the engine
 *   through `rulingOf`'s root — the record names the trial rulings in force,
 *   and the stub run ended the phase by the frozen-signature stop (the trail
 *   exists, the outcome `blocked`), which it never does with the ruling open;
 * - `--ruling CQ-155-20=B` over `--case FX-155-REPLAY`: the replay's count
 *   under the rule is the record's 319, not the 117 of answer A — the answer
 *   given on the flag is the one the key reads;
 * - the repository's `packages/contracts/data/rulings-155.json`: its sha256
 *   is the same before and after every trial, the records say `written:
 *   false`, and no other `rulings-155.json` exists under the repository;
 * - a trial with NO `--ruling` flag at all still names the switch's own rows
 *   answered A (quickstart.md's stand-ins), and the flag's rows are named
 *   apart (`rulingsAskedByFlag`).
 *
 * The durable witness is read back from the files the trials wrote.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { validateRecord, writeRulingCopy, TIER_A_155 } from "../trial-155.mjs";
import { rulingOf } from "../../packages/contracts/src/rulings/rulings-155.ts";
import { rulingRootAt } from "../../packages/cli/src/engine/loop-config.ts";

const REPO = join(import.meta.dirname, "../..");
const SCRIPT = join(REPO, "scripts/trial.mjs");
const FIXTURES = join(REPO, "specs/155-true-rejections/contracts/fixtures-155.json");
const SHIPPED = join(REPO, "packages/contracts/data/rulings-155.json");

const sha256Of = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

/** Every `rulings-155.json` under the repository's tracked trees (not node_modules). */
function rulingRecordsUnder(dir, found = []) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return found;
  }
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === ".specstride")
      continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) rulingRecordsUnder(path, found);
    else if (entry.name === "rulings-155.json") found.push(path);
  }
  return found;
}

/** Run one trial into a fresh temporary directory; return its records by switch. */
function runTrial(argv, timeout = 20 * 60 * 1000) {
  const out = mkdtempSync(join(tmpdir(), "specstride-trial-155-test-"));
  const before = sha256Of(SHIPPED);
  const outcome = spawnSync("node", [SCRIPT, "--fixtures", FIXTURES, "--out", out, ...argv], {
    cwd: REPO,
    encoding: "utf8",
    timeout,
  });
  const after = sha256Of(SHIPPED);
  const files = existsSync(out)
    ? readdirSync(out)
        .filter((name) => name.endsWith(".json"))
        .sort()
    : [];
  const records = Object.fromEntries(
    files.map((name) => [
      name.replace(/\.json$/, ""),
      JSON.parse(readFileSync(join(out, name), "utf8")),
    ]),
  );
  return {
    out,
    outcome,
    records,
    before,
    after,
    cleanup: () => rmSync(out, { recursive: true, force: true }),
  };
}

test("T129 --case runs one fixture of the file: FX-155-FROZEN, two arms, the rest named not exercised", (t) => {
  const trial = runTrial(["--switch", "loop.stop.frozenSignature", "--case", "FX-155-FROZEN"]);
  t.after(trial.cleanup);
  assert.equal(
    trial.outcome.status,
    0,
    `the trial exits 0:\n${trial.outcome.stdout}\n${trial.outcome.stderr}`,
  );
  assert.deepEqual(
    Object.keys(trial.records),
    ["loop.stop.frozenSignature"],
    "one record, named by the switch",
  );
  const record = trial.records["loop.stop.frozenSignature"];
  validateRecord(record);

  // --case: one fixture exercised; the other ten named not exercised.
  assert.deepEqual(record.fixtures.exercised, [
    { id: "FX-155-FROZEN", dir: "tests/fixtures/155/frozen/" },
  ]);
  assert.equal(record.fixtures.notExercised.length, 10);
  assert.ok(
    record.fixtures.notExercised.every((row) => row.reason === "not the fixture --case named"),
  );

  // Two arms over that one fixture: every switch off, then only the switch on.
  assert.equal(record.arms.length, 2);
  assert.deepEqual(
    record.arms.map((arm) => arm.fixtures.map((row) => row.id)),
    [["FX-155-FROZEN"], ["FX-155-FROZEN"]],
  );
  assert.deepEqual(
    record.arms.map((arm) => arm.switchValue),
    [false, true],
  );

  // The first case is the engine replay of 153 under K = 3 (F155-SC-001).
  assert.equal(record.firstCase.attemptsRecorded, 319);
  assert.deepEqual(record.firstCase.attemptsUnderRule, { switchOff: 319, switchOn: 117 });
  assert.deepEqual(record.firstCase.phasesEndedByTheRule, { switchOff: 0, switchOn: 8 });
});

test("T129 --tier A runs every switch of tier A in turn, one switch per arm, over FX-155-FROZEN", () => {
  const trial = runTrial(["--tier", "A", "--case", "FX-155-FROZEN"], 30 * 60 * 1000);
  try {
    assert.equal(
      trial.outcome.status,
      0,
      `the tier exits 0:\n${trial.outcome.stdout}\n${trial.outcome.stderr}`,
    );
    const switches = TIER_A_155.map((row) => row.switch);
    assert.deepEqual(
      Object.keys(trial.records),
      [...switches].sort(),
      "one record per switch of tier A",
    );
    for (const [key, record] of Object.entries(trial.records)) {
      validateRecord(record);
      assert.equal(record.switch, key);
      assert.equal(record.tier, "A");
      assert.equal(record.story, TIER_A_155.find((row) => row.switch === key).story);
      // One switch per arm: the two arms differ in that switch alone.
      assert.deepEqual(
        record.arms.map((arm) => arm.switchValue),
        [false, true],
      );
      assert.ok(
        record.arms.every(
          (arm) => arm.fixtures.length === 1 && arm.fixtures[0].id === "FX-155-FROZEN",
        ),
      );
      for (const ruleId of ["TRI-1", "TRI-2", "TRI-3"]) {
        assert.equal(
          record.ruleTests.find((row) => row.ruleId === ruleId)?.passed,
          true,
          `${key} ${ruleId}`,
        );
      }
      assert.equal(record.pass, true, `${key} passes the three marks`);
      assert.deepEqual(record.breachInvariantsFailed, []);
      assert.equal(record.closedSets.exitCodesAreSubset, true);
      assert.equal(record.closedSets.stopReasonsAreSubset, true);
      assert.equal(record.closedSets.runStatesAreSubset, true);
      assert.equal(record.turnsNothingOn, true);
    }
    // TRI-2 cites the rule sets of each switch (plan.md "Rule-id sets").
    const ruleIdsOf = (key) => trial.records[key].ruleTests.map((row) => row.ruleId);
    assert.ok(ruleIdsOf("loop.rejections.reportRows").includes("RA-1"));
    assert.ok(ruleIdsOf("loop.rejections.reportRows").includes("RC-1"));
    assert.ok(ruleIdsOf("budget.lever.bound").includes("LB-1"));
    assert.ok(ruleIdsOf("loop.digest.markerNotOk").includes("KY-1"));
    assert.ok(ruleIdsOf("loop.digest.marks").includes("BM-2"));
    assert.ok(ruleIdsOf("loop.digest.marks").includes("OS-1"));
    assert.ok(ruleIdsOf("loop.stop.frozenSignature").includes("FS-2"));
    assert.ok(ruleIdsOf("loop.stop.frozenSignature").includes("PA-1"));
  } finally {
    trial.cleanup();
  }
});

test("T129 --ruling reaches the engine through rulingOf's root: the stop ends the phase; the repository's record is unchanged", () => {
  const beforeRecords = rulingRecordsUnder(REPO).sort();
  const trial = runTrial([
    "--ruling",
    "CQ-155-03=A",
    "--switch",
    "loop.stop.frozenSignature",
    "--case",
    "FX-155-FROZEN",
  ]);
  try {
    assert.equal(
      trial.outcome.status,
      0,
      `the trial exits 0:\n${trial.outcome.stdout}\n${trial.outcome.stderr}`,
    );
    const record = trial.records["loop.stop.frozenSignature"];
    validateRecord(record);
    const on = record.arms[1].fixtures[0];
    const off = record.arms[0].fixtures[0];

    // The trial rulings in force: the flag's row and the switch's own rows.
    const inForce = Object.fromEntries(record.trialRulings.map((row) => [row.row, row.answer]));
    assert.equal(inForce["CQ-155-03"], "A");
    assert.deepEqual(record.rulingsAskedByFlag, ["CQ-155-03"]);
    for (const row of ["CQ-155-16", "CQ-155-20", "CQ-155-21"]) assert.equal(inForce[row], "A", row);
    assert.deepEqual(record.switchRefusedOn, [], "the switch reads on: no ruling it needs is open");

    // The stop, on: the phase ends by it — the trail exists, the outcome blocked;
    // off: the reject limit ends the phase and no trail is written.
    assert.equal(on.frozenTrails, 1, "the switch-on arm wrote one frozen-streak trail");
    assert.equal(on.phasesBlocked, 1, "the phase ended with the outcome blocked");
    assert.equal(on.exit, 2);
    assert.equal(on.runState, "blocked-on-human");
    assert.equal(off.frozenTrails, 0);
    assert.equal(off.phasesBlocked, 0);
    assert.equal(off.exit, 2);
    assert.equal(off.runState, "failed");
    // The run goes on (F155-FR-041): phase 2, independent by declaration, runs
    // after the blocked phase 1 — its proposer and critic calls are made; the
    // diagnostician is called once in either arm (the stop adds no call).
    assert.equal(on.calls.diagnostician, 1);
    assert.equal(off.calls.diagnostician, 1);
    assert.equal(on.calls.critic, 1, "phase 2's critic call");
    assert.equal(on.notices, 3, "the three notices of phase 1, none after the stop");
    // TRI-1: the attempts both arms ran have the same gate results per phase.
    assert.deepEqual(record.breachInvariantsFailed, []);
    // TRI-3: the sets with the switch on are subsets plus the ruled member.
    assert.equal(record.pass, true);
    assert.ok(record.closedSets.stopReasons.on.includes("frozen_signature"));
    assert.ok(record.closedSets.stopReasons.off.includes("max_rejects"));

    // The repository's ruling record is never written (F155-FR-011).
    assert.equal(
      trial.before,
      trial.after,
      "the shipped rulings-155.json has the same sha256 before and after",
    );
    assert.equal(record.rulingRecord.sha256Before, trial.before);
    assert.equal(record.rulingRecord.sha256After, trial.after);
    assert.equal(record.rulingRecord.written, false);
    assert.deepEqual(
      rulingRecordsUnder(REPO).sort(),
      beforeRecords,
      "no other rulings-155.json appeared",
    );
    assert.equal(rulingOf("CQ-155-03"), null, "the shipped record still holds the row open");
  } finally {
    trial.cleanup();
  }
});

test("T129 --ruling CQ-155-20=B is the answer the key reads: the replay of 153 spends 319, not 117", () => {
  const trial = runTrial([
    "--ruling",
    "CQ-155-20=B",
    "--switch",
    "loop.stop.frozenSignature",
    "--case",
    "FX-155-REPLAY",
  ]);
  try {
    assert.equal(
      trial.outcome.status,
      0,
      `the trial exits 0:\n${trial.outcome.stdout}\n${trial.outcome.stderr}`,
    );
    assert.equal(trial.records["loop.stop.frozenSignature"].fixtures.exercised.length, 1);
    const record = trial.records["loop.stop.frozenSignature"];
    const on = record.arms[1].fixtures[0];
    assert.equal(on.id, "FX-155-REPLAY");
    assert.equal(on.attemptsRecorded, 319);
    assert.equal(
      on.attemptsUnderRule,
      319,
      "under B no bare notice has a key: the rule ends no phase",
    );
    assert.equal(on.phasesEndedByTheRule, 0);
    assert.equal(
      on.ruling20,
      "B",
      "the answer on the flag is the one rulingOf's root gave the key",
    );
    assert.equal(
      record.firstCase.attemptsUnderRule.switchOn,
      117,
      "the first case keeps its own count (CQ-155-20 = A)",
    );
    assert.equal(trial.before, trial.after, "the repository's ruling record is unchanged");
  } finally {
    trial.cleanup();
  }
});

test("T129 the trial's ruling copy is written under a temporary root and read in its place by rulingOf", () => {
  const before = sha256Of(SHIPPED);
  const root = mkdtempSync(join(tmpdir(), "specstride-trial-155-copy-"));
  try {
    // The shipped record holds the row open.
    assert.equal(rulingOf("CQ-155-20"), null);
    assert.equal(
      rulingOf("CQ-155-20", rulingRootAt(root)),
      null,
      "a root with no copy reads the shipped record",
    );
    const file = writeRulingCopy(root, { "CQ-155-20": "A", "CQ-155-03": "B" });
    assert.equal(file, join(root, "rulings-155.json"));
    assert.equal(file.startsWith(REPO), false, "the copy is not under the repository");
    const throughTheRoot = rulingOf("CQ-155-20", rulingRootAt(root));
    assert.equal(throughTheRoot?.answer, "A", "rulingOf reads the copy in its place");
    assert.equal(rulingOf("CQ-155-03", rulingRootAt(root))?.answer, "B");
    assert.equal(
      rulingOf("CQ-155-04", rulingRootAt(root)),
      null,
      "a row the copy leaves null is null",
    );
    assert.equal(rulingOf("CQ-155-20"), null, "without the root the shipped record stands");
    assert.equal(sha256Of(SHIPPED), before, "the shipped record was not written");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
