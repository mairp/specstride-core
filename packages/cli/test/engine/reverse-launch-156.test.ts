/**
 * Feature 156, T007 — the engine call of a REVERSE launch (F156-FR-009 to
 * F156-FR-015), pinned over the REAL executable on a fixture workspace whose
 * spec is a driver in the NATIVE format and whose gate is a declared
 * verification-commands document, with a stub `claude` for both roles (the
 * stub of `scripts/plugin-e2e.ts`):
 *
 *  - the front door accepts the five flags of the launch and the four
 *    pass-through flags, and refuses a format no grammar answers to, a
 *    setting the configuration refuses and an argument it does not know;
 *  - the phases come from the native grammar; the driver is ticked by nothing
 *    (byte for byte the same after two approvals);
 *  - the gate runs the declared commands; two phases are approved; the run
 *    ends with its digest at exit 0;
 *  - `--set loop.gitCommits=off` holds: no commit is made;
 *  - the plan for people and the scaffold list land where the launch named
 *    them, and nowhere else;
 *  - the critic's records name the format in force.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  exportFlagsOfTheLaunch,
  FLAGS_AND_THEIR_VARIABLES,
  setFlagsRefusalsOfTheLaunch,
  specFormatOfTheLaunch,
  valueOfTheLaunchFlag,
} from "../../src/engine/launch-flags.ts";
import {
  ENGINE_FLAGS_WITH_VALUE,
  ENGINE_FLAGS_WITHOUT_VALUE,
  engineUsageText,
  launchFlagsRefusalOf,
  parseEngineArgs,
} from "../../src/router/engine-args.ts";

const BIN = join(import.meta.dirname, "..", "..", "bin", "specstride");

const DRIVER = [
  "# Reverse-engineer `demo` into Spec Kit (as-is)",
  "",
  "## Run boundaries",
  "",
  "The output directory is `specs/001-as-is-demo`; the source is never written.",
  "",
  "## Phase 1: Make the thing",
  "",
  "### Work",
  "",
  "Write `made.txt` with the single line `work`.",
  "",
  "### Acceptance criteria",
  "",
  "- [ ] `made.txt` exists and holds `work`.",
  "",
  "## Phase 2: Keep the thing",
  "",
  "### Work",
  "",
  "Change nothing: the thing made in phase 1 stands.",
  "",
  "### Acceptance criteria",
  "",
  "- [ ] `made.txt` still holds `work`.",
  "",
].join("\n");

type Fixture = {
  readonly root: string;
  readonly home: string;
  readonly work: string;
  readonly driver: string;
  readonly document: string;
  readonly testPlan: string;
  readonly generated: string;
  readonly env: NodeJS.ProcessEnv;
  cleanup: () => void;
};

function fixtureOf(): Fixture {
  const root = mkdtempSync(join(tmpdir(), "specstride-156-launch-"));
  const home = join(root, "home");
  const work = join(root, "work");
  const bin = join(root, "bin");
  for (const dir of [home, work, bin, join(work, ".specstride", "reverse", "demo")]) {
    mkdirSync(dir, { recursive: true });
  }
  // The stub both roles run on: the proposer writes the evidence the prompt
  // names and the thing of the fixture; the critic approves with the nonce.
  const claude = join(bin, "claude");
  writeFileSync(
    claude,
    `#!/usr/bin/env node
const fs = require("node:fs"), path = require("node:path");
const argv = process.argv.slice(2);
if (argv.includes("--version")) { console.log("stub"); process.exit(0); }
const prompt = fs.readFileSync(0, "utf8");
const critic = argv.includes("--max-turns");
console.log(JSON.stringify({ type: "system", subtype: "init", tools: critic ? [] : ["Read"], session_id: argv[argv.indexOf("--session-id") + 1] }));
if (critic) {
  require("node:fs").appendFileSync(path.join(__dirname, "..", "critic-prompts.txt"), prompt + "\\n=====CALL=====\\n");
  const nonce = /VERDICT ([0-9a-f]+): APPROVED/.exec(prompt)[1];
  console.log(JSON.stringify({ type: "result", result: "VERDICT " + nonce + ": APPROVED", total_cost_usd: 0.01 }));
} else {
  const evidence = /write (\\.specstride\\S+?):/.exec(prompt)[1];
  fs.mkdirSync(path.dirname(evidence), { recursive: true });
  fs.writeFileSync(evidence, "the thing was made\\n");
  fs.mkdirSync(".specstride/reverse/demo/claims", { recursive: true });
  fs.writeFileSync(".specstride/reverse/demo/claims/root.md", "- observed claim in unit root\\n");
  fs.writeFileSync("made.txt", "work\\n");
  console.log(JSON.stringify({ type: "result", result: "ok", total_cost_usd: 0.02 }));
}
`,
  );
  chmodSync(claude, 0o755);
  const driver = join(work, ".specstride", "reverse", "demo", "DRIVER.md");
  writeFileSync(driver, DRIVER);
  writeFileSync(join(work, "checks.sh"), "#!/usr/bin/env bash\ntest -f made.txt\n");
  const document = join(root, "verification-commands.json");
  writeFileSync(
    document,
    JSON.stringify({
      schema_version: "1.0.0",
      discovery: "none",
      commands: [1, 2].map((phase) => ({
        id: `check-${String(phase)}`,
        phase,
        executable: "bash",
        cwd: work,
        args: ["checks.sh"],
        timeoutSec: 60,
      })),
      phaseTimeouts: {},
    }),
  );
  writeFileSync(join(work, ".gitignore"), ".specstride/\n");
  for (const argv of [
    ["init", "-q"],
    ["config", "user.email", "t@t"],
    ["config", "user.name", "t"],
    ["add", "-A"],
    ["commit", "-qm", "init"],
  ]) {
    const done = spawnSync("git", argv, { cwd: work, encoding: "utf8" });
    assert.equal(done.status, 0, done.stderr);
  }
  // A pre-existing untracked file already present before the reverse run
  // starts: it must NOT appear in the critic's change block while untouched.
  writeFileSync(join(work, "preexisting-untracked.md"), "already here before reverse\n");
  // The environment of the launch: the stub on the search path, a home of the
  // fixture's own, and nothing of the host's Specstride or XDG variables.
  const env: NodeJS.ProcessEnv = {};
  for (const [name, value] of Object.entries(process.env)) {
    if (value === undefined) continue;
    if (name.startsWith("SPECSTRIDE_") || name.startsWith("XDG_")) continue;
    env[name] = value;
  }
  env["HOME"] = home;
  env["PATH"] = `${bin}:${process.env["PATH"] ?? ""}`;
  // The stub critic keeps every prompt it was given at `<root>/critic-prompts.txt`
  // (its own directory's parent): the engine hands a harness child an
  // allow-listed environment, so no variable of the fixture reaches it.
  return {
    root,
    home,
    work,
    driver,
    document,
    testPlan: join(work, ".specstride", "reverse", "demo", "TEST_PLAN.md"),
    generated: join(work, ".specstride", "reverse", "demo", "generated"),
    env,
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  };
}

/** The flags a reverse launch carries, with stand-in values for the parse. */
const LAUNCH_FLAGS = [
  "--specs",
  "DRIVER.md",
  "--spec-format",
  "native",
  "--feature",
  "reverse-demo",
  "--verification-commands",
  "commands.json",
  "--test-plan",
  "TEST_PLAN.md",
  "--generate-tests",
  "generated",
  "--set",
  "loop.gitCommits=off",
  "--proposer",
  "claude",
  "--critic",
  "claude",
  "--max-rejects",
  "2",
  "--max-iter",
  "4",
] as const;

function engine(fixture: Fixture, argv: readonly string[], work = fixture.work) {
  const run = spawnSync(process.execPath, [BIN, ...argv], {
    cwd: work,
    env: fixture.env,
    encoding: "utf8",
    timeout: 240_000,
    maxBuffer: 64 * 1024 * 1024,
  });
  return { code: run.status, out: run.stdout, err: run.stderr };
}

function everyFileUnder(directory: string): string[] {
  const out: string[] = [];
  const walk = (at: string): void => {
    let entries;
    try {
      entries = readdirSync(at, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = join(at, entry.name);
      if (entry.isDirectory()) walk(path);
      else out.push(path);
    }
  };
  walk(directory);
  return out;
}

test("F156-FR-009 — the engine call knows the flags of a reverse launch and still refuses an argument it does not", () => {
  for (const flag of [
    "--feature",
    "--spec-format",
    "--test-plan",
    "--generate-tests",
    "--set",
    "--proposer",
    "--critic",
    "--max-rejects",
    "--max-iter",
  ]) {
    assert.ok(ENGINE_FLAGS_WITH_VALUE.includes(flag), flag);
  }
  assert.deepEqual(parseEngineArgs([...LAUNCH_FLAGS]), { kind: "launch", workdir: undefined });
  assert.deepEqual(parseEngineArgs(["--set=loop.gitCommits=off", "--telemetry"]), {
    kind: "launch",
    workdir: undefined,
  });
  assert.deepEqual(parseEngineArgs(["--max-rejects"]), {
    kind: "valueless",
    flag: "--max-rejects",
  });
  for (const flag of ["--telemetry", "--otel"]) {
    assert.ok(ENGINE_FLAGS_WITHOUT_VALUE.includes(flag), flag);
  }
  assert.deepEqual(parseEngineArgs(["--long-job-cmd", "x"]), {
    kind: "unknown",
    arg: "--long-job-cmd",
  });
  assert.match(engineUsageText(), /--feature SLUG\] \[--spec-format NAME\]/);
});

test("F156-FR-011, F156-FR-013 — a format no grammar answers to and a setting refused are refused before the launch", async () => {
  assert.equal(
    await launchFlagsRefusalOf(["--spec-format", "nope"]),
    "engine: unknown --spec-format 'nope'; the formats are native, speckit-tasks, openspec-change",
  );
  assert.equal(await launchFlagsRefusalOf(["--spec-format", "openspec"]), undefined);
  assert.equal(await launchFlagsRefusalOf(["--set", "loop.gitCommits=off"]), undefined);
  assert.match(
    (await launchFlagsRefusalOf(["--set", "loop.gitCommits=maybe"])) ?? "",
    /^engine: refused setting: .*loop\.gitCommits/,
  );
  assert.match(
    (await launchFlagsRefusalOf(["--set", "no.such.key=1"])) ?? "",
    /^engine: refused setting: .*no\.such\.key/,
  );
  assert.equal(setFlagsRefusalsOfTheLaunch(["--verbose"]).length, 0);
});

test("F156-FR-013 — the flags of a launch are exported under their variables and put back afterwards", () => {
  const environment: NodeJS.ProcessEnv = { SPECSTRIDE_GIT_COMMITS: "auto", KEEP: "me" };
  const restore = exportFlagsOfTheLaunch(
    [
      "--set",
      "loop.gitCommits=off",
      "--proposer",
      "claude",
      "--max-rejects",
      "3",
      "--test-plan",
      "/tmp/plan.md",
      "--generate-tests",
      "/tmp/generated",
    ],
    environment,
  );
  assert.equal(environment["SPECSTRIDE_GIT_COMMITS"], "off", "F108-FR-008: whatever was set");
  assert.equal(environment["SPECSTRIDE_PROPOSER"], "claude");
  assert.equal(environment["SPECSTRIDE_MAX_REJECTS"], "3");
  assert.equal(environment["SPECSTRIDE_TEST_PLAN"], "/tmp/plan.md");
  assert.equal(environment["SPECSTRIDE_GENERATE_TESTS"], "/tmp/generated");
  assert.equal(environment["KEEP"], "me");
  restore();
  assert.deepEqual(environment, { SPECSTRIDE_GIT_COMMITS: "auto", KEEP: "me" });
  for (const { flag } of FLAGS_AND_THEIR_VARIABLES) {
    assert.equal(valueOfTheLaunchFlag([flag], flag), undefined, "a flag with no value names none");
  }
  assert.equal(specFormatOfTheLaunch(["--specs", "x", "--spec-format=native"]), "native");
});

test("F156-FR-010, F156-FR-012 — a reverse launch runs its native driver to two approvals, ticks nothing and commits nothing", async () => {
  const fixture = fixtureOf();
  try {
    const before = {
      commits: spawnSync("git", ["rev-list", "--count", "HEAD"], {
        cwd: fixture.work,
        encoding: "utf8",
      }).stdout.trim(),
      driver: createHash("sha256").update(readFileSync(fixture.driver)).digest("hex"),
    };
    const run = engine(fixture, [
      "--specs",
      fixture.driver,
      "--spec-format",
      "native",
      "--feature",
      "reverse-demo",
      "--verification-commands",
      fixture.document,
      "--test-plan",
      fixture.testPlan,
      "--generate-tests",
      fixture.generated,
      "--set",
      "loop.gitCommits=off",
      "--proposer",
      "claude",
      "--critic",
      "claude",
      "--max-rejects",
      "2",
      "--max-iter",
      "4",
    ]);
    assert.equal(run.code, 0, `${run.out}\n${run.err}`);
    assert.match(run.out, /DIGEST exit=0 stop=none /);
    assert.equal(
      spawnSync("git", ["rev-list", "--count", "HEAD"], {
        cwd: fixture.work,
        encoding: "utf8",
      }).stdout.trim(),
      before.commits,
      "F108-FR-008 — the approval commit is never made",
    );
    assert.equal(
      createHash("sha256").update(readFileSync(fixture.driver)).digest("hex"),
      before.driver,
      "the native driver is ticked by nothing",
    );
    // The plan for people and the scaffold list, where the launch named them.
    assert.ok(existsSync(fixture.testPlan), "TEST_PLAN.md placed");
    assert.ok(
      existsSync(join(fixture.generated, "verification.generated.json")),
      "scaffolds placed",
    );
    assert.ok(!existsSync(join(fixture.work, "testautomation")), "nowhere else");
    // The records of the run name the feature, and the critic's the format.
    const workspaces = join(fixture.home, ".specstride", "workspaces");
    const files = everyFileUnder(workspaces);
    const approvals = files.filter((path) =>
      /features\/reverse-demo\/approvals\/phase-\d\.json$/.test(path),
    );
    assert.deepEqual(approvals.map((path) => /phase-(\d)\.json$/.exec(path)?.[1]).sort(), [
      "1",
      "2",
    ]);
    const events = files.filter((path) => path.endsWith("events.jsonl"));
    assert.ok(events.length > 0, "the run wrote its events");
    const text = events.map((path) => readFileSync(path, "utf8")).join("\n");
    assert.doesNotMatch(text, /tasks\.ticked/, "a native phase has no task to tick");
    // F156-FR-011 — the critic is told the format in force, and reads the
    // phase by its acceptance criteria.
    const prompts = readFileSync(join(fixture.root, "critic-prompts.txt"), "utf8");
    assert.match(prompts, /the spec is in the `native` format: judge its acceptance criteria/);
    assert.match(
      prompts,
      /--- \.specstride\/reverse\/demo\/claims\/root\.md \(new\)/,
      "the critic sees ignored reverse claims files in its change block",
    );
    assert.match(prompts, /\+- observed claim in unit root/);
    assert.doesNotMatch(
      prompts,
      /preexisting-untracked\.md/,
      "unchanged pre-existing untracked files do not pollute the critic change block",
    );
    assert.equal(prompts.split("\n=====CALL=====\n").filter((one) => one !== "").length, 2);
  } finally {
    fixture.cleanup();
  }
});

test("F156-FR-009 — the REAL front door refuses the values of a reverse launch before any state is touched", () => {
  const fixture = fixtureOf();
  try {
    const format = engine(fixture, [
      "--specs",
      fixture.driver,
      "--spec-format",
      "nope",
      "--feature",
      "reverse-demo",
    ]);
    assert.equal(format.code, 3);
    assert.match(format.err, /engine: unknown --spec-format 'nope'; the formats are /);
    const setting = engine(fixture, [
      "--specs",
      fixture.driver,
      "--feature",
      "reverse-demo",
      "--set",
      "loop.gitCommits=maybe",
    ]);
    assert.equal(setting.code, 3);
    assert.match(setting.err, /engine: refused setting: /);
    const valueless = engine(fixture, ["--specs", fixture.driver, "--max-rejects"]);
    assert.equal(valueless.code, 127);
    const unknown = engine(fixture, ["--specs", fixture.driver, "--long-job-cmd", "x"]);
    assert.equal(unknown.code, 3);
    assert.match(unknown.err, /engine: unknown arg: --long-job-cmd/);
    assert.ok(!existsSync(join(fixture.home, ".specstride")), "nothing was written");
  } finally {
    fixture.cleanup();
  }
});
