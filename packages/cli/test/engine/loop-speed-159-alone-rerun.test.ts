/**
 * Feature 159, T021 — `verification.gate.aloneRerunOfOne` (row 169,
 * F159-FR-005): the engine call site passes the key's resolved state to the
 * batch runner of feature 148, so a failed command of a BATCH OF ONE reruns
 * once alone too — and, F159-FR-006 of the pair, both executions are stated
 * (`flaky`, `observedResults`), the first exit stands, and the next attempt
 * clears the gate.
 *
 *  - PT-159-005 — with the key on (its default), an UNDECLARED gate command
 *    that fails in its batch of one (parallelism 2, two undeclared commands:
 *    the second is refused from the first's batch, rule B1) is executed a
 *    second time ALONE, the gate record holds the pair of observations
 *    (`in the batch`, then `alone`) with `flaky`, the gate still fails, and
 *    the next attempt — where the command passes — clears the gate;
 *  - PT-159-006 — with the key off, the same failure reruns nothing: one
 *    execution per attempt, no `rerun`, no `flaky`.
 *
 * No paid or external model API is called (F153-FR-060): the proposer and
 * the critic are a stub `claude`, the commands are `node`.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { runFeature } from "../../src/engine/run-feature.ts";
import { workspaceIdOfWorkspace } from "../../src/engine/workspace-control-root.ts";

/** The stub of `loop-speed-helpers.ts`, inlined: a proposer that writes the
 * evidence and ticks the task, a critic that approves. */
function stub(): string {
  return `#!/usr/bin/env node
const fs = require("node:fs"), path = require("node:path");
const argv = process.argv.slice(2);
const prompt = fs.readFileSync(0, "utf8");
const session = argv[argv.indexOf("--session-id") + 1];
const critic = argv.includes("--max-turns") || prompt.startsWith("You are the CRITIC");
fs.appendFileSync("prompts.jsonl", JSON.stringify({ role: critic ? "critic" : "proposer", prompt }) + "\\n");
console.log(JSON.stringify({ type: "system", subtype: "init", tools: [], session_id: session }));
if (critic) {
  const nonce = /VERDICT ([0-9a-f]+): APPROVED/.exec(prompt)[1];
  console.log(JSON.stringify({ type: "result", result: "T001 judged.\\nVERDICT " + nonce + ": APPROVED" }));
} else {
  const evidence = /write (\\.specstride\\S+?):/i.exec(prompt)[1];
  fs.mkdirSync(path.dirname(evidence), { recursive: true });
  fs.writeFileSync(evidence, "T001 done\\n");
  const tasks = "specs/001-one/tasks.md";
  fs.writeFileSync(tasks, fs.readFileSync(tasks, "utf8").replace("[ ]", "[x]"));
  console.log(JSON.stringify({ type: "result", result: "ok" }));
}
`;
}

const TASKS = "# Tasks\n\n## Phase 1: One\n\n- [ ] T001 Do it\n";

/** verify-a passes; verify-b fails on its FIRST execution and passes on any
 * later one, counting every execution. */
const FLAKY_B =
  `const fs = require("node:fs"); fs.mkdirSync("pkgs/b", { recursive: true }); ` +
  `fs.appendFileSync("pkgs/b/execs.txt", "x\\n"); ` +
  `if (!fs.existsSync("pkgs/b/ran-once")) { fs.writeFileSync("pkgs/b/ran-once", "1"); process.exit(1); } ` +
  `process.exit(0);`;

const PASS_A = `process.exit(0);`;

/** The commands document the fixture writes into the control plane. */
function commandsDocument(work: string): string {
  const command = (id: string, code: string) => ({
    id,
    phase: 1,
    executable: "node",
    args: ["-e", code],
    cwd: work,
    timeoutSec: 30,
  });
  return JSON.stringify({
    schema_version: "specstride.verification-commands/1",
    discovery: "none",
    commands: [command("verify-a", PASS_A), command("verify-b", FLAKY_B)],
  });
}

/** The fixture: a git workspace with the stub, a user config naming the
 * parallelism and the switch, and the two UNDECLARED commands. */
function aloneRerunFixture(switchValue: "on" | "off"): {
  readonly work: string;
  readonly control: string;
  readonly restore: () => void;
} {
  const root = mkdtempSync(join(tmpdir(), "specstride-alone-rerun-"));
  const bin = join(root, "bin");
  const work = join(root, "work");
  mkdirSync(bin);
  mkdirSync(join(work, "specs", "001-one"), { recursive: true });
  writeFileSync(join(bin, "claude"), stub());
  chmodSync(join(bin, "claude"), 0o755);
  writeFileSync(join(work, "specs", "001-one", "tasks.md"), TASKS);
  mkdirSync(join(work, "pkgs", "a"), { recursive: true });
  writeFileSync(join(work, "pkgs", "a", "package.json"), JSON.stringify({ name: "@fixture/a" }));
  for (const argv of [
    ["init", "-q"],
    ["config", "user.email", "t@t"],
    ["config", "user.name", "t"],
    ["add", "-A"],
    ["commit", "-qm", "init"],
  ]) {
    spawnSync("git", ["-C", work, ...argv]);
  }
  const homeBefore = process.env.HOME;
  const pathBefore = process.env.PATH;
  const proposerBefore = process.env.SPECSTRIDE_PROPOSER;
  const criticBefore = process.env.SPECSTRIDE_CRITIC;
  const pauseBefore = process.env.SPECSTRIDE_PROPOSER_PAUSE_SEC;
  const limitsBefore = process.env.SPECSTRIDE_LIMITS;
  process.env.HOME = root;
  process.env.PATH = `${bin}:${pathBefore ?? ""}`;
  process.env.SPECSTRIDE_PROPOSER = "claude";
  process.env.SPECSTRIDE_CRITIC = "claude";
  process.env.SPECSTRIDE_PROPOSER_PAUSE_SEC = "0";
  process.env.SPECSTRIDE_LIMITS = "on";
  const control = join(root, ".specstride", "workspaces", workspaceIdOfWorkspace(work));
  mkdirSync(join(control, "features", "001-one", "verification"), { recursive: true });
  writeFileSync(
    join(control, "features", "001-one", "verification", "verification-commands.json"),
    commandsDocument(work),
  );
  const userConfig = join(root, ".config", "specstride");
  mkdirSync(userConfig, { recursive: true });
  writeFileSync(
    join(userConfig, "config.yaml"),
    `schema: 1\nverification:\n  parallelism: 2\n  gate:\n    aloneRerunOfOne: ${switchValue === "on" ? "true" : "false"}\n`,
  );
  return {
    work,
    control,
    restore: () => {
      if (homeBefore === undefined) delete process.env.HOME;
      else process.env.HOME = homeBefore;
      process.env.PATH = pathBefore;
      if (proposerBefore === undefined) delete process.env.SPECSTRIDE_PROPOSER;
      else process.env.SPECSTRIDE_PROPOSER = proposerBefore;
      if (criticBefore === undefined) delete process.env.SPECSTRIDE_CRITIC;
      else process.env.SPECSTRIDE_CRITIC = criticBefore;
      if (pauseBefore === undefined) delete process.env.SPECSTRIDE_PROPOSER_PAUSE_SEC;
      else process.env.SPECSTRIDE_PROPOSER_PAUSE_SEC = pauseBefore;
      if (limitsBefore === undefined) delete process.env.SPECSTRIDE_LIMITS;
      else process.env.SPECSTRIDE_LIMITS = limitsBefore;
      if (process.env.SPECSTRIDE_KEEP === undefined) rmSync(root, { recursive: true, force: true });
    },
  };
}

type RecordedCommand = {
  readonly declaredId?: string;
  readonly exitCode: number | null;
  readonly passed?: boolean;
  readonly flaky?: boolean;
  readonly rerun?: {
    readonly at: string;
    readonly exitCode: number | null;
    readonly passed: boolean;
  };
  readonly observedResults?: readonly {
    readonly at: string;
    readonly exitCode: number | null;
    readonly passed: boolean;
  }[];
};

/** Every gate record the control plane holds, flattened. */
function recordedCommands(control: string): readonly RecordedCommand[] {
  const all: RecordedCommand[] = [];
  const walk = (dir: string): void => {
    for (const name of existsSync(dir) ? readdirSync(dir).sort() : []) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name.startsWith("verification") && name.endsWith(".json")) {
        const parsed = JSON.parse(readFileSync(path, "utf8")) as {
          commands?: readonly RecordedCommand[];
        };
        all.push(...(parsed.commands ?? []));
      }
    }
  };
  walk(join(control, "features", "001-one"));
  return all;
}

/** How many times verify-b executed, from its own counter. */
function executionsOfB(work: string): number {
  const file = join(work, "pkgs", "b", "execs.txt");
  return existsSync(file) ? readFileSync(file, "utf8").trim().split("\n").length : 0;
}

test("PT-159-005 a failure in a batch of one reruns once alone, is stated flaky, and the next attempt clears", async () => {
  const g = aloneRerunFixture("on");
  try {
    const exit = await runFeature({ argv: [], workdir: g.work });
    // Attempt 1: the gate stays failed (the FIRST exit stands, the passing
    // rerun never substitutes it); attempt 2 the command passes and the run
    // ends approved.
    assert.equal(exit, 0, `the run ends approved: ${String(exit)}`);
    // Executed twice on attempt 1 (the batch-of-one failure and the alone
    // rerun) and once on attempt 2: three lines.
    assert.equal(
      executionsOfB(g.work),
      3,
      `verify-b executed three times: ${String(executionsOfB(g.work))}`,
    );
    // The record of the attempt that caught the flake holds BOTH executions:
    // the first in the batch of one (exit 1, failed), the second alone
    // (exit 0, passed), with `flaky` beside the pair of observations.
    const flaky = recordedCommands(g.control).find(
      (command) => command.declaredId === "verify-b" && command.flaky === true,
    );
    assert.ok(flaky !== undefined, "a gate record states verify-b as flaky");
    assert.equal(flaky.exitCode, 1, "the FIRST execution's exit stands");
    assert.equal(flaky.passed, false, "the first execution failed, and the verdict is its own");
    assert.ok(flaky.rerun !== undefined, "the rerun is stated beside the first execution");
    assert.equal(flaky.rerun.at, "alone", "the rerun ran alone");
    assert.equal(flaky.rerun.exitCode, 0, "the rerun passed with exit 0");
    assert.equal(flaky.rerun.passed, true, "the rerun passed");
    assert.deepEqual(
      flaky.observedResults?.map((one) => [one.at, one.exitCode, one.passed]),
      [
        ["in the batch", 1, false],
        ["alone", 0, true],
      ],
      "the observations state the batch failure and the alone pass",
    );
    // The gate itself stayed failed on the attempt that caught the flake:
    // some record of verify-b folds the standing exit 1.
    assert.ok(
      recordedCommands(g.control).some(
        (command) => command.declaredId === "verify-b" && command.exitCode === 1,
      ),
      "the gate stayed failed on the flaky attempt",
    );
  } finally {
    g.restore();
  }
});

test("PT-159-006 with the key off, a failure in a batch of one reruns nothing", async () => {
  const g = aloneRerunFixture("off");
  try {
    const exit = await runFeature({ argv: [], workdir: g.work });
    assert.equal(exit, 0, `the run ends approved: ${String(exit)}`);
    // A failing batch-of-one member is never executed a second time
    // (F148-FR-016 as it stood): no record states a rerun, a pair of
    // observations or `flaky`, and the failure itself stands in the record.
    assert.ok(
      recordedCommands(g.control).every(
        (command) => !(command.declaredId === "verify-b" && command.flaky === true),
      ),
      "no record states verify-b as flaky",
    );
    assert.ok(
      recordedCommands(g.control).every((command) => command.rerun === undefined),
      "no record states a rerun",
    );
    assert.ok(
      recordedCommands(g.control).some(
        (command) =>
          command.declaredId === "verify-b" && command.exitCode === 1 && command.passed === false,
      ),
      "the batch-of-one failure stands, unstated twice",
    );
  } finally {
    g.restore();
  }
});
