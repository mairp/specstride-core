/**
 * T202 — NO NEW EXIT CODE (spec 155, F155-FR-002: "This feature MUST add no
 * exit code. … No attempt kind, kind of rejection, check condition, phase
 * outcome, run state or validation class is added"; anchors F100-FR-148,
 * F107-FR-040, tension (k)).
 *
 * What is observed, each the exit code of a process that really ran:
 *
 *  1. the ENGINE on every stub fixture of `contracts/fixtures-155.json`
 *     (nine), with EVERY switch of the feature on under trial rulings (all 13
 *     read ON; `quota` with its `once` critic) and with every switch off;
 *  2. the LAUNCH CONTRACT's commands on FX-155-SLICE with the slice check on:
 *     the validation of a draft that holds a slice blocker (the dry run and
 *     `contract validate`), and of one that holds only a warning.
 *
 * Every code observed must be a MEMBER of `packages/contracts/data/exit-codes.json`
 * (the engine table's `Code` rows; the runtime root and pipeline entry table's
 * `Code` rows; the per-command rows that name the command). The one stop
 * reason the stop proposes (`frozen_signature`, CQ-155-02 A: engine exit 2,
 * no new exit code) and the run state `blocked-on-human` are read where the
 * run ends by the stop, and are the ones the closed-set deltas name: no
 * other stop reason and no other run state appears with the switches on that
 * does not appear with them off (F155-SC-010). F155-FR-042: a run with an
 * unapproved phase ends `blocked-on-human`, never `finished`.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  dryRun,
  DRY_RUN_EXIT_CODES,
} from "../../../packages/pipeline/src/contract/launch/dry-run.ts";
import { validateContract } from "../../../packages/pipeline/src/contract/commands/validate.ts";
import {
  FILES_THE_FIXTURE_NAMES,
  aRulingsRoot,
  complete,
  proseOnlyTasks,
  sliceRepository,
} from "../../../packages/pipeline/test/contract/slice-155-helpers.ts";
import { digestOf, runStateOf } from "../../../packages/cli/test/engine/frozen-155-helpers.ts";
import { REPO, STUB_FIXTURES, runAllOn } from "./phase-20-helpers.ts";

type CodeRow = { Code?: string; "`exit_code`"?: string; Command?: string; Codes?: string };
const EXIT_CODES = JSON.parse(
  readFileSync(join(REPO, "packages/contracts/data/exit-codes.json"), "utf8"),
) as {
  engine: { rows: CodeRow[] }[];
  runtimeRootAndPipelineEntry: { Code: string; Meaning: string }[];
  perCommand: { Command: string; Codes: string }[];
};

/** The engine table's codes (annex E §E.4). */
const ENGINE_CODES: readonly number[] = EXIT_CODES.engine[0]!.rows.flatMap((row) =>
  (row.Code ?? "").split(",").map((code) => Number(code.trim())),
);
/** The runtime root and pipeline entry codes (annex F §F.8). */
const PIPELINE_CODES: readonly number[] = EXIT_CODES.runtimeRootAndPipelineEntry.flatMap((row) =>
  /^\d+$/u.test(row.Code) ? [Number(row.Code)] : [],
);
/** The per-command codes of the rows that name a command. */
const COMMAND_CODES: Readonly<Record<string, readonly number[]>> = Object.fromEntries(
  EXIT_CODES.perCommand.flatMap((row) => {
    const codes = [...row.Codes.matchAll(/\d+/gu)].map((m) => Number(m[0]));
    return [[row.Command, codes] as const];
  }),
);

function memberOf(codes: readonly number[], code: number, where: string): void {
  assert.ok(
    codes.includes(code),
    `${where}: exit ${String(code)} is a member of ${JSON.stringify([...codes])}`,
  );
}

test("T202 the exit-code file holds the three tables this test reads", () => {
  assert.deepEqual(ENGINE_CODES, [0, 1, 2, 3, 4, 5, 6, 70]);
  assert.deepEqual(PIPELINE_CODES, [0, 2, 20, 21, 22, 23, 24]);
  assert.ok(Array.isArray(COMMAND_CODES["Launch-contract commands"]));
});

const observed: { fixture: string; arm: string; exit: number; stop: string; state: string }[] = [];

for (const name of STUB_FIXTURES) {
  test(`T202 the engine on ${name}, every switch on under trial rulings and every switch off: the exit codes are members of the engine table`, async () => {
    const { f, exit, exitOff, refused } = await runAllOn(name);
    try {
      assert.deepEqual(refused, [], "all 13 switches read on in the switch-on arm");
      memberOf(ENGINE_CODES, exit, `${name}, every switch on`);
      memberOf(ENGINE_CODES, exitOff, `${name}, every switch off`);
      observed.push({
        fixture: name,
        arm: "every switch off",
        exit: exitOff,
        stop: "—",
        state: "—",
      });
      const digest = digestOf(f.output());
      assert.ok(digest !== undefined, `${name}: the run printed its DIGEST line`);
      assert.equal(digest.exit, exit, `${name}: the DIGEST line states the process's exit`);
      const state = runStateOf(f);
      observed.push({ fixture: name, arm: "every switch on", exit, stop: digest.stop, state });
      // F155-FR-042: a run that holds an unapproved phase never ends `finished`.
      const unapproved = f
        .events()
        .some(
          (e) =>
            e.type === "phase.ended" &&
            e.data.outcome !== "approved" &&
            e.data.outcome !== "skipped",
        );
      if (unapproved)
        assert.notEqual(state, "finished", `${name}: an unapproved phase, not finished`);
      // The only stop reason the feature proposes, and only with the stop on.
      if (digest.stop === "frozen_signature") assert.equal(exit, 2, "CQ-155-02 A: engine exit 2");
    } finally {
      f.restore();
    }
  });
}

test("T202 the stop reason and the run state with the switches on are the closed sets' own or the one ruled member", () => {
  const on = observed.filter((row) => row.arm === "every switch on");
  const stops = new Set(on.map((row) => row.stop));
  const states = new Set(on.map((row) => row.state));
  assert.deepEqual(
    [...stops].sort(),
    ["frozen_signature", "max_rejects", "none"],
    `stop reasons with every switch on: ${JSON.stringify([...stops])}`,
  );
  assert.deepEqual(
    [...states].sort(),
    ["blocked-on-human", "failed", "finished"],
    `run states with every switch on: ${JSON.stringify([...states])}`,
  );
  // The one proposed member (CQ-155-02 A, CQ-155-03) appears only where a phase ended `blocked`.
  for (const row of observed) {
    if (row.state === "blocked-on-human") assert.equal(row.stop, "frozen_signature");
    if (row.stop === "frozen_signature") assert.equal(row.state, "blocked-on-human");
  }
  assert.equal(
    observed.filter((row) => row.arm === "every switch on").length,
    STUB_FIXTURES.length,
    "every stub fixture was observed",
  );
});

test("T202 the launch contract's commands on FX-155-SLICE with the slice check on: the dry run's and the validation's exit codes are members", async () => {
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  // A blocker: the dry run stops, the validation refuses.
  const blocked = sliceRepository({ files: FILES_THE_FIXTURE_NAMES });
  try {
    complete(blocked, { on: true, rulingsRoot: rulings });
    const dry = await dryRun({
      contractFile: blocked.output,
      root: blocked.repo,
      launchChecks: [],
    });
    assert.equal(dry.exit, DRY_RUN_EXIT_CODES.noContract);
    memberOf(PIPELINE_CODES, dry.exit, "dry run, a slice blocker open (F155-FR-062: it stops)");
    const validation = await validateContract({ file: blocked.output, root: blocked.repo });
    assert.equal(validation.exitCode, 20);
    memberOf(
      COMMAND_CODES["Launch-contract commands"] ?? [],
      validation.exitCode,
      "contract validate, a slice blocker open",
    );
  } finally {
    blocked.remove();
  }
  // A warning only: the contract is valid; promotion is not refused by the check.
  const warned = sliceRepository({ tasks: proseOnlyTasks(), files: FILES_THE_FIXTURE_NAMES });
  try {
    complete(warned, { on: true, rulingsRoot: rulings });
    const validation = await validateContract({
      file: warned.output,
      root: warned.repo,
      promote: true,
    });
    assert.equal(validation.exitCode, 0, validation.stderr);
    memberOf(
      COMMAND_CODES["Launch-contract commands"] ?? [],
      validation.exitCode,
      "contract validate, a slice warning",
    );
  } finally {
    warned.remove();
  }
});
