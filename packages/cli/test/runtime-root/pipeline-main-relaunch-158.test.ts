/**
 * The runtime root's own supervision loop (feature 158, T026 to T028): with
 * `relaunch.owner: root` — the default — the stage loop becomes the first
 * pass of `runRootSupervisionLoop`, the engine's terminal record
 * `run:<runId>:terminal` feeds the observed signals, the budget is the
 * contract's `configuration.relaunch`, and a hold request parks the run in
 * `relaunching` until a release lifts it. With `supervise` (configured, or
 * under the `parity` profile, row 14 of annex X §X.7) the root takes
 * today's path and relaunches nothing; an unknown value ends the root with
 * 2 before the lock.
 *
 * The fixture is the one of `pipeline-main.test.ts` copied: the root runs in
 * process as its own child over a throwaway repository, the engine is the
 * node binary named by `SPECSTRIDE_ENGINE`, and no test calls a model.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { contentHash } from "@specstride/kernel";

import { controlPlaneOf } from "../../src/router/guards.ts";
import { controlPathOf } from "../../src/status/state-readers.ts";

/** The module under test, by absolute path — the child process imports it. */
const MAIN_PATH = fileURLToPath(
  new URL("../../src/runtime-root/pipeline-main.ts", import.meta.url),
);

/** The input of one run, handed to the child through the environment. */
const INPUT_VARIABLE = "STEP4_ROOT_INPUT";

/** One throwaway repository with a control plane. */
function makeRepo(): string {
  const repo = mkdtempSync(join(tmpdir(), "step4-relaunch-"));
  mkdirSync(join(repo, ".specstride"), { recursive: true });
  return repo;
}

/** The bundle of one contract, under its logical name; the logical name back. */
function writeBundle(
  repo: string,
  contract: Record<string, unknown>,
): { logicalName: string; hash: string } {
  const id = String(contract["id"]);
  const address = "0123456789abcdef0123";
  const bundlePath = join(repo, ".specstride", "state", "pipeline", id, "bundle", address);
  mkdirSync(bundlePath, { recursive: true });
  writeFileSync(
    join(bundlePath, "launch-contract.json"),
    `${JSON.stringify(contract, null, 2)}\n`,
    "utf8",
  );
  return { logicalName: `pipeline:${id}:bundle:${address}`, hash: "f".repeat(64) };
}

/** A completed launch contract whose stages take the fixture's shape. */
function contractOf(
  repo: string,
  stages: Record<string, unknown>[],
  configuration: Record<string, unknown> = {},
): Record<string, unknown> {
  const tasks = join(repo, "specs", "demo", "tasks.md");
  mkdirSync(dirname(tasks), { recursive: true });
  writeFileSync(tasks, "# Tasks\n\n## Phase 1: Create\n\n- [ ] T001 Create `made.txt`\n");
  return {
    schema: "specstride.launch-contract/1",
    id: "demo",
    status: "draft",
    generated_by: { tool: "contract-derive", version: "1.0" },
    repository: { root: repo, revision: null, dirty: null },
    authorized_roots: [repo],
    features: [
      {
        path: "specs/demo",
        slug: "demo",
        phases: [],
        task_count: 1,
        artifacts_present: ["tasks.md"],
        artifacts_absent: [],
      },
    ],
    sources: [
      {
        path: "specs/demo/tasks.md",
        kind: "tasks",
        sha256: contentHash(readFileSync(tasks)),
        lines: 5,
        semantic_sha256: contentHash(readFileSync(tasks)),
      },
    ],
    inventory: { prerequisites: [], shell_candidates: [], tasks: [], verification_documents: [] },
    configuration: { verification: { mode: "off", reason: "configured" }, ...configuration },
    coverage: [],
    findings: [],
    stages,
  };
}

/** One stage of the contract: the action is the argument list itself. */
function engineStage(repo: string, script: string, timeLimitSec?: number): Record<string, unknown> {
  const action = ["specstride", "-e", script];
  return {
    id: "run-demo",
    kind: "specstride",
    depends_on: [],
    cwd: repo,
    action,
    resume: action,
    preconditions: [],
    postconditions: [{ check: "dir_exists", timing: "stage", target: ".specstride" }],
    recovery: {},
    ...(timeLimitSec === undefined ? {} : { time_limit_sec: timeLimitSec }),
    evidence: ["run-demo"],
  };
}

/**
 * A stage script that writes the engine's terminal record — retryable, the
 * stop reason `wall_budget` — and exits 1 while the mark file is absent,
 * else exits 0. The first pass fails retryably, the relaunch succeeds.
 */
function retryableOnceScript(term: string, mark: string, runId: string): string {
  const record = JSON.stringify({
    schema: "specstride.terminal/1",
    run: runId,
    stop_reason: "wall_budget",
    retryable: true,
    blocked: null,
  });
  return [
    'const fs = require("node:fs");',
    'const path = require("node:path");',
    `if (fs.existsSync(${JSON.stringify(mark)})) process.exit(0);`,
    `fs.mkdirSync(path.dirname(${JSON.stringify(term)}), { recursive: true });`,
    `fs.writeFileSync(${JSON.stringify(term)}, ${JSON.stringify(record)});`,
    `fs.writeFileSync(${JSON.stringify(mark)}, "1");`,
    "process.exit(1);",
  ].join(" ");
}

/** A stage script that always fails retryably: the relaunch never recovers. */
function alwaysRetryableScript(term: string, runId: string): string {
  const record = JSON.stringify({
    schema: "specstride.terminal/1",
    run: runId,
    stop_reason: "wall_budget",
    retryable: true,
    blocked: null,
  });
  return [
    'const fs = require("node:fs");',
    'const path = require("node:path");',
    `fs.mkdirSync(path.dirname(${JSON.stringify(term)}), { recursive: true });`,
    `fs.writeFileSync(${JSON.stringify(term)}, ${JSON.stringify(record)});`,
    "process.exit(1);",
  ].join(" ");
}

/** The root's environment for one launch; the previous values back. */
function launchEnvironment(
  over: Readonly<Record<string, string>>,
): Readonly<Record<string, string>> {
  const env = { ...process.env, ...over } as Record<string, string>;
  // No state dir from the harness: the root computes the control plane from
  // its own working directory, and the test computes the same place.
  delete env["SPECSTRIDE_STATE_DIR"];
  return env;
}

/** Run the root as its own process over the repository, and capture it. */
async function runRoot(
  repo: string,
  input: Parameters<typeof import("../../src/runtime-root/pipeline-main.ts").main>[0],
  env: Readonly<Record<string, string>>,
): Promise<{ exit: number; out: string[]; err: string[] }> {
  const driver = [
    `const root = await import(${JSON.stringify(pathToFileURL(MAIN_PATH).href)});`,
    `const input = JSON.parse(process.env.${INPUT_VARIABLE} ?? "{}");`,
    "process.exitCode = await root.main(input);",
  ].join(" ");
  const child = spawn(process.execPath, ["--input-type=module", "-e", driver], {
    cwd: repo,
    env: { ...env, [INPUT_VARIABLE]: JSON.stringify(input) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const out: string[] = [];
  const err: string[] = [];
  child.stdout.on("data", (chunk) => out.push(String(chunk)));
  child.stderr.on("data", (chunk) => err.push(String(chunk)));
  return await new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({
        exit: code ?? -1,
        out: out
          .join("")
          .split("\n")
          .filter((one) => one !== ""),
        err: err
          .join("")
          .split("\n")
          .filter((one) => one !== ""),
      });
    });
  });
}

/** The run directory of one launch, as the layout resolves it. */
function runDirOf(repo: string): string {
  return join(repo, ".specstride", "state", "pipeline", "demo", "runs", "launch-test");
}

/** The control place of a repository, exactly as the root computes it. */
function placeOf(repo: string): { controlRoot: string; workspaceRealPath: string } {
  const cp = controlPlaneOf(repo, undefined);
  return { controlRoot: cp.stateDir, workspaceRealPath: realpathSync(repo) };
}

/** The events of one run, in order, parsed. */
function eventsOf(repo: string): ReadonlyArray<Record<string, unknown>> {
  return readFileSync(join(runDirOf(repo), "events.jsonl"), "utf8")
    .split("\n")
    .filter((one) => one !== "")
    .map((one) => JSON.parse(one) as Record<string, unknown>);
}

/** The supervision record of the launch, parsed. */
function supervisionOf(repo: string): Record<string, unknown> {
  return JSON.parse(
    readFileSync(join(repo, ".specstride", "launches", "launch-test", "supervision.json"), "utf8"),
  ) as Record<string, unknown>;
}

/** The run-state record of the root's loop, or null while it is absent. */
function runStateOf(repo: string): Record<string, unknown> | null {
  try {
    return JSON.parse(readFileSync(join(runDirOf(repo), "run-state.json"), "utf8")) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}

/** Poll until the run-state record reaches the state named, or time runs out. */
async function untilRunState(repo: string, state: string): Promise<Record<string, unknown>> {
  const deadline = Date.now() + 15_000;
  for (;;) {
    const record = runStateOf(repo);
    if (record !== null && record["state"] === state) return record;
    if (Date.now() > deadline) {
      assert.fail(`the run never reached ${state}: ${JSON.stringify(record)}`);
    }
    await new Promise((done) => setTimeout(done, 50));
  }
}

test("one retryable failure relaunches once and completes; the owner is recorded (PT-158-034, PT-158-035, PT-158-037)", async () => {
  const repo = makeRepo();
  const runId = "run-launch-test";
  const place = placeOf(repo);
  const term = controlPathOf(place, "run:<runId>:terminal", {
    "<slug>": "demo",
    "<runId>": runId,
  });
  const mark = join(repo, "mark.txt");
  const bundle = writeBundle(
    repo,
    contractOf(repo, [engineStage(repo, retryableOnceScript(term, mark, runId))]),
  );
  const env = launchEnvironment({
    SPECSTRIDE_LAUNCH_ID: "launch-test",
    SPECSTRIDE_LAUNCH_NONCE: "nonce-test",
    SPECSTRIDE_ENGINE: process.execPath,
  });
  try {
    const run = await runRoot(
      repo,
      {
        bundleLogicalName: bundle.logicalName,
        bundleHash: bundle.hash,
        mode: "run",
        args: ["--no-color"],
      },
      env,
    );
    assert.equal(run.exit, 0, run.err.join("") + " " + JSON.stringify(runStateOf(repo)));

    // One relaunch, then `completed`: the digest is the last line.
    assert.match(run.out.at(-1) ?? "", /^\[DIGEST\] state=completed exit=0 last-stage=run-demo /);

    // The supervision record carries the owner the root read (F158-FR-015).
    assert.equal(supervisionOf(repo)["relaunchOwner"], "root");

    // The events hold the observed decision and the relaunch, with the rule
    // id of table 2 and the table version.
    const events = eventsOf(repo);
    const observed = events.filter((one) => one["name"] === "supervisor.observed");
    assert.ok(observed.length > 0, "an observed event was written");
    const relaunch = events.find((one) => one["name"] === "supervisor.relaunch") as
      Record<string, unknown> | undefined;
    assert.ok(relaunch !== undefined, "a relaunch event was written");
    const relaunchFields = relaunch["fields"] as Record<string, unknown>;
    assert.equal(relaunchFields["ruleId"], "R-24");
    assert.equal(relaunchFields["tableVersion"], "1.0.0");
    assert.equal(relaunchFields["attempt"], 2);
    assert.equal(relaunchFields["maximum"], 2, "the default budget is 2 relaunches");
    assert.equal(relaunchFields["remaining"], 1);

    // The observed signals carry the terminal record's retryable flag.
    const withRetryable = observed.find(
      (one) =>
        typeof (
          (one["fields"] as Record<string, unknown> | undefined)?.["signals"] as
            Record<string, unknown> | undefined
        )?.["retryable"] === "boolean",
    ) as Record<string, unknown> | undefined;
    assert.ok(withRetryable !== undefined, "an observed event carries a retryable signal");
    const signals = (withRetryable["fields"] as Record<string, unknown>)["signals"] as Record<
      string,
      unknown
    >;
    assert.equal(signals["retryable"], true, "the terminal record said retryable");

    // The run-state record of the loop ends `finished` (T15), attempt 2.
    const runState = runStateOf(repo) as Record<string, unknown>;
    assert.equal(runState["state"], "finished");
    assert.equal(runState["relaunchAttempt"], 1);

    // The budget was the contract's default: exactly one relaunch happened.
    assert.equal(
      events.filter((one) => one["name"] === "supervisor.relaunch").length,
      1,
      "the default budget allowed exactly the one relaunch",
    );
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("a declared budget of 0 refuses the relaunch with R-20 (PT-158-037)", async () => {
  const repo = makeRepo();
  const runId = "run-launch-test";
  const place = placeOf(repo);
  const term = controlPathOf(place, "run:<runId>:terminal", {
    "<slug>": "demo",
    "<runId>": runId,
  });
  const bundle = writeBundle(
    repo,
    contractOf(repo, [engineStage(repo, alwaysRetryableScript(term, runId), 1)], {
      relaunch: { max_relaunches: 0, wall_clock_seconds: 1 },
    }),
  );
  const env = launchEnvironment({
    SPECSTRIDE_LAUNCH_ID: "launch-test",
    SPECSTRIDE_LAUNCH_NONCE: "nonce-test",
    SPECSTRIDE_ENGINE: process.execPath,
  });
  try {
    const run = await runRoot(
      repo,
      {
        bundleLogicalName: bundle.logicalName,
        bundleHash: bundle.hash,
        mode: "run",
        args: ["--no-color"],
      },
      env,
    );
    assert.equal(run.exit, 22, `the pipeline code of a failed run (got ${run.exit})`);
    const events = eventsOf(repo);
    assert.equal(
      events.filter((one) => one["name"] === "supervisor.relaunch").length,
      0,
      "a budget of 0 relaunches nothing",
    );
    const refused = events.find(
      (one) =>
        one["name"] === "supervisor.observed" &&
        ((one["fields"] as Record<string, unknown> | undefined)?.["choice"] as string) ===
          "budget-exhausted",
    ) as Record<string, unknown> | undefined;
    assert.ok(refused !== undefined, "the budget refusal was observed");
    assert.equal((refused["fields"] as Record<string, unknown>)["ruleId"], "R-20");
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("`supervise` — configured, or under parity — relaunches nothing; an unknown value exits 2 (PT-158-036)", async () => {
  const runCase = async (
    project: string,
    over: Readonly<Record<string, string>>,
    label: string,
  ): Promise<void> => {
    const repo = makeRepo();
    const runId = "run-launch-test";
    const place = placeOf(repo);
    const term = controlPathOf(place, "run:<runId>:terminal", {
      "<slug>": "demo",
      "<runId>": runId,
    });
    if (project !== "") writeFileSync(join(repo, "specstride.yaml"), project, "utf8");
    const bundle = writeBundle(
      repo,
      contractOf(repo, [engineStage(repo, alwaysRetryableScript(term, runId), 1)]),
    );
    const env = launchEnvironment({
      SPECSTRIDE_LAUNCH_ID: "launch-test",
      SPECSTRIDE_LAUNCH_NONCE: "nonce-test",
      SPECSTRIDE_ENGINE: process.execPath,
      ...over,
    });
    try {
      const run = await runRoot(
        repo,
        {
          bundleLogicalName: bundle.logicalName,
          bundleHash: bundle.hash,
          mode: "run",
          args: ["--no-color"],
        },
        env,
      );
      if (project.includes("nobody")) {
        // An unknown value ends the root with 2 BEFORE the lock.
        assert.equal(run.exit, 2, `${label}: expected 2, got ${run.exit}`);
        assert.match(run.err.join(""), /unknown relaunch\.owner/);
        assert.equal(existsSync(join(repo, ".specstride", "lock")), false, "no lock was taken");
        return;
      }
      assert.equal(run.exit, 22, `${label}: expected 22, got ${run.exit} ${run.err.join("")}`);
      assert.equal(supervisionOf(repo)["relaunchOwner"], "supervise");
      assert.equal(
        eventsOf(repo).filter((one) => one["name"] === "supervisor.relaunch").length,
        0,
        `${label}: the root relaunched nothing`,
      );
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  };
  await runCase(
    "schema: specstride.config/1\nrelaunch.owner: supervise\n",
    {},
    "configured supervise",
  );
  await runCase("", { SPECSTRIDE_PROFILE: "parity" }, "the parity profile");
  await runCase("schema: specstride.config/1\nrelaunch.owner: nobody\n", {}, "an unknown value");
});

test("a hold request parks the run in `relaunching` until a release lifts it (PT-158-038)", async () => {
  const repo = makeRepo();
  const runId = "run-launch-test";
  const place = placeOf(repo);
  const term = controlPathOf(place, "run:<runId>:terminal", {
    "<slug>": "demo",
    "<runId>": runId,
  });
  const holdPath = controlPathOf(place, "inbox:hold-relaunch", {});
  const bundle = writeBundle(
    repo,
    contractOf(repo, [engineStage(repo, alwaysRetryableScript(term, runId), 1)]),
  );
  mkdirSync(dirname(holdPath), { recursive: true });
  writeFileSync(holdPath, `${JSON.stringify({ hold: true, reason: "testing" })}\n`, "utf8");
  const env = launchEnvironment({
    SPECSTRIDE_LAUNCH_ID: "launch-test",
    SPECSTRIDE_LAUNCH_NONCE: "nonce-test",
    SPECSTRIDE_ENGINE: process.execPath,
  });
  try {
    const driver = [
      `const root = await import(${JSON.stringify(pathToFileURL(MAIN_PATH).href)});`,
      `const input = JSON.parse(process.env.${INPUT_VARIABLE} ?? "{}");`,
      "process.exitCode = await root.main(input);",
    ].join(" ");
    const child = spawn(process.execPath, ["--input-type=module", "-e", driver], {
      cwd: repo,
      env: {
        ...env,
        [INPUT_VARIABLE]: JSON.stringify({
          bundleLogicalName: bundle.logicalName,
          bundleHash: bundle.hash,
          mode: "run",
          args: ["--no-color"],
        }),
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let exit = -1;
    child.on("close", (code) => {
      exit = code ?? -1;
    });

    // The first retryable failure parks the run in `relaunching` (T10) —
    // the hold is in force, so the budget is not consumed.
    const parked = await untilRunState(repo, "relaunching");
    assert.equal(parked["decisionRuleId"], "R-22");
    assert.equal(parked["relaunchAttempt"], 0, "a held relaunch consumes no budget");

    // The release lifts the hold: the loop relaunches, twice (the default
    // budget), and the third decision refuses with the budget exhausted.
    writeFileSync(holdPath, `${JSON.stringify({ hold: false, reason: null })}\n`, "utf8");
    const deadline = Date.now() + 60_000;
    while (exit === -1 && Date.now() < deadline) {
      await new Promise((done) => setTimeout(done, 100));
    }
    assert.notEqual(exit, -1, "the root ended");
    assert.equal(exit, 22, `the pipeline code of a failed run (got ${exit})`);
    const events = eventsOf(repo);
    assert.equal(
      events.filter((one) => one["name"] === "supervisor.relaunch").length,
      2,
      "the default budget of 2 was spent after the hold lifted",
    );
    const runState = runStateOf(repo) as Record<string, unknown>;
    assert.equal(runState["state"], "failed");
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});
