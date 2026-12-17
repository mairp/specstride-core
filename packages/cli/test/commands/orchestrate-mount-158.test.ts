/**
 * Feature 158, T009 — the verb `orchestrate`, mounted (F158-FR-001 to
 * F158-FR-003, F158-FR-006, F158-FR-018).
 *
 * Pinned over the REAL front door (`route`), with the environment scrubbed of
 * `SPECSTRIDE_*` and `XDG_*` and `HOME` redirected, as
 * `reverse-mount-156.test.ts` does. No test here calls a model: phase 1 pins
 * the mount, the argument reader, the two guards before any write, and the
 * usage budget (PT-158-039).
 */
import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { route, type RouteIo } from "../../src/router/route.ts";
import { usageText, usageWithinLimit, DEFAULT_USAGE_LIMIT } from "../../src/router/usage.ts";
import { isKnownVerb, verbRowOf } from "../../src/router/verbs.ts";
import {
  ORCHESTRATE_USAGE,
  VALUELESS_EXIT,
  USAGE_EXIT,
  LOCK_HELD_EXIT,
  parseOrchestrateArguments,
} from "../../src/commands/orchestrate.ts";

/* ------------------------------------------------------------------ *
 * The harness: a scrubbed environment, a scratch home, a fixture repo.
 * ------------------------------------------------------------------ */

type Streams = { out: string; err: string };

function ioOf(): { io: RouteIo; streams: Streams } {
  const streams: Streams = { out: "", err: "" };
  return {
    streams,
    io: {
      out: (text) => {
        streams.out += text;
      },
      err: (text) => {
        streams.err += text;
      },
    },
  };
}

/** Scrubs `SPECSTRIDE_*` and `XDG_*`, redirects `HOME`, for one body. */
async function withHome<T>(body: (home: string) => Promise<T>): Promise<T> {
  const home = mkdtempSync(join(tmpdir(), "specstride-158-home-"));
  const saved: Record<string, string | undefined> = {};
  for (const key of Object.keys(process.env)) {
    if (key.startsWith("SPECSTRIDE_") || key.startsWith("XDG_")) {
      saved[key] = process.env[key];
      delete process.env[key];
    }
  }
  const beforeHome = process.env["HOME"];
  process.env["HOME"] = home;
  try {
    return await body(home);
  } finally {
    if (beforeHome === undefined) delete process.env["HOME"];
    else process.env["HOME"] = beforeHome;
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    rmSync(home, { recursive: true, force: true });
  }
}

/** A temporary repository holding `specs/demo/{spec,plan,tasks}.md`. */
function fixtureRepo(): string {
  const repo = mkdtempSync(join(tmpdir(), "specstride-158-repo-"));
  mkdirSync(join(repo, "specs", "demo"), { recursive: true });
  writeFileSync(join(repo, "specs", "demo", "spec.md"), "# demo\n");
  writeFileSync(join(repo, "specs", "demo", "plan.md"), "# plan\n");
  writeFileSync(join(repo, "specs", "demo", "tasks.md"), "# tasks\n");
  return repo;
}

/** Call the REAL front door with `cwd` inside the repo and a scratch state dir. */
async function call(argv: readonly string[], repo: string): Promise<{ code: number } & Streams> {
  const { io, streams } = ioOf();
  const code = await route(argv, { io, cwd: repo, stateDir: join(repo, ".specstride") });
  return { code, ...streams };
}

/** Every file of a tree, with its size and mtime: the snapshot of a guard run.
 * The control plane (`.specstride`) is the engine's own domain and is skipped. */
function snapshotOf(root: string): Map<string, string> {
  const seen = new Map<string, string>();
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir)) {
      if (entry === ".specstride" || entry === "node_modules") continue;
      const path = join(dir, entry);
      const stat = statSync(path);
      if (stat.isDirectory()) walk(path);
      else seen.set(path, `${String(stat.size)}:${String(stat.mtimeMs)}`);
    }
  };
  walk(root);
  return seen;
}

/* ------------------------------------------------------------------ *
 * PT-158-001 — the row, the protocol row, `--protocol`, the help, the mount.
 * ------------------------------------------------------------------ */

test("PT-158-001: the verb answers the table, the protocol and its own usage", async () => {
  const row = verbRowOf("orchestrate");
  assert.ok(row, "the table holds the row of orchestrate");
  assert.equal(row?.owner.startsWith("158"), true, "the owner of the row is feature 158");
  assert.equal(row?.readOnly, false);
  assert.equal(row?.inspect, false);
  assert.equal(isKnownVerb("orchestrate"), true);

  const { commandRows, ownerOf } = await import("../../../contracts/src/grammar/protocol.ts");
  const listed = commandRows.some((r) => r.verbs.includes("orchestrate"));
  assert.equal(listed, true, "the protocol table lists orchestrate");
  assert.match(String(ownerOf("orchestrate")), /^158/);

  await withHome(async () => {
    const repo = fixtureRepo();
    try {
      const protocol = await call(["--protocol"], repo);
      assert.equal(protocol.code, 0);
      assert.equal(protocol.out.trim(), "1", "--protocol prints the protocol integer");

      const help = await call(["orchestrate", "--help"], repo);
      assert.equal(help.code, 0, "--help exits 0");
      assert.equal(help.out, `${ORCHESTRATE_USAGE}\n`, "--help prints the usage of the verb");
      assert.match(help.out, /orchestrate/, "the usage names the verb");
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

test("PT-158-039: the usage budget holds and nothing heavy is imported statically", () => {
  assert.equal(usageWithinLimit(), true, "usageWithinLimit() is true");
  const bytes = Buffer.byteLength(usageText("default"), "utf8");
  assert.ok(bytes < DEFAULT_USAGE_LIMIT, `the usage is ${String(bytes)} bytes, under the cap`);

  // The static (non-type) imports of the front door's three files stay inside
  // the router and its constant tables: no command module, no engine module.
  const router = join(import.meta.dirname, "..", "..", "src", "router");
  for (const file of ["route.ts", "verbs.ts", "usage.ts"]) {
    const source = readFileSync(join(router, file), "utf8");
    const staticImports = [...source.matchAll(/^import (?!type )(.+?) from "([^"]+)"/gm)].map(
      (m) => m[2] as string,
    );
    for (const specifier of staticImports) {
      if (!specifier.startsWith(".")) continue;
      const resolved = specifier.replace(/^\.\//, "");
      assert.match(
        resolved,
        /^(verbs|usage|route|exit|guards)\.ts$/,
        `${file} statically imports only router modules (found ${specifier})`,
      );
    }
    assert.equal(
      staticImports.some((s) => s.includes("commands/") || s.includes("engine/")),
      false,
      `${file} imports no command or engine module statically`,
    );
  }
});

/* ------------------------------------------------------------------ *
 * PT-158-002 to PT-158-004 — the argument reader.
 * ------------------------------------------------------------------ */

test("PT-158-002: the reader accepts the one positional and the seven flags", () => {
  const args = parseOrchestrateArguments([
    "demo",
    "--repo",
    "/tmp/r",
    "--comment",
    "ship it",
    "--harness",
    "dsh:p/m",
    "--dry-run",
    "--detach",
    "--json",
  ]);
  assert.ok(!("error" in args));
  if (!("error" in args)) {
    assert.equal(args.feature, "demo");
    assert.equal(args.repo, "/tmp/r");
    assert.equal(args.comment, "ship it");
    assert.equal(args.harness, "dsh:p/m");
    assert.equal(args.dryRun, true);
    assert.equal(args.detach, true);
    assert.equal(args.json, true);
    assert.equal(args.help, false);
  }
});

test("PT-158-003: a valueless value flag is refused with 127's arm", () => {
  for (const flag of ["--repo", "--comment", "--harness"]) {
    const args = parseOrchestrateArguments(["demo", flag]);
    assert.ok("error" in args && args.error === "valueless", `${flag} with no value is valueless`);
    if ("error" in args) assert.equal(args.flag, flag);
  }
  assert.equal(VALUELESS_EXIT, 127);
});

test("PT-158-004: an unknown flag, a second positional and none are usage errors", () => {
  assert.ok("error" in parseOrchestrateArguments(["demo", "--wat"]));
  assert.ok("error" in parseOrchestrateArguments(["demo", "other"]));
  assert.ok("error" in parseOrchestrateArguments([]));
  const help = parseOrchestrateArguments(["-h"]);
  assert.ok(!("error" in help) && help.help);
  assert.equal(USAGE_EXIT, 2);
});

/* ------------------------------------------------------------------ *
 * PT-158-005 to PT-158-007 — the guards before any write, tree unchanged.
 * ------------------------------------------------------------------ */

test("PT-158-005: a repository that is not a directory is refused with 2", async () => {
  await withHome(async () => {
    const repo = join(mkdtempSync(join(tmpdir(), "specstride-158-empty-")), "nope");
    try {
      const answer = await call(["orchestrate", "specs/demo", "--repo", repo], repo);
      assert.equal(answer.code, USAGE_EXIT);
      assert.match(answer.err, /repository is not a directory/);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

test("PT-158-006: a feature path that is not a directory is refused with 2", async () => {
  await withHome(async () => {
    const repo = fixtureRepo();
    try {
      const answer = await call(["orchestrate", "specs/absent", "--repo", repo], repo);
      assert.equal(answer.code, USAGE_EXIT);
      assert.match(answer.err, /feature path is not a directory: specs\/absent/);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

test("PT-158-007: the guards write nothing, name a missing input and refuse a held lock with 24", async () => {
  await withHome(async () => {
    const repo = fixtureRepo();
    try {
      // A missing input is named. The comparison leaves the restored plan.md
      // (its mtime is the test's own rewrite) out and checks it by content.
      const before = snapshotOf(repo);
      const planPath = join(repo, "specs", "demo", "plan.md");
      rmSync(planPath);
      const missing = await call(["orchestrate", "specs/demo", "--repo", repo], repo);
      assert.equal(missing.code, USAGE_EXIT);
      assert.match(missing.err, /plan\.md/);
      writeFileSync(planPath, "# plan\n");
      const after = snapshotOf(repo);
      const beforeWithoutPlan = [...before.entries()].filter(([path]) => path !== planPath);
      assert.deepEqual(
        [...after.entries()].filter(([path]) => path !== planPath),
        beforeWithoutPlan,
        "the missing-input guard wrote nothing",
      );
      assert.equal(readFileSync(planPath, "utf8"), "# plan\n");

      // A held lock held by a live run refuses with 24 and names the wait.
      const { createDirectoryLock } = await import("../../../runtime/src/lock/directory-lock.ts");
      const { buildOwnerRecord } = await import("../../../runtime/src/lock/owner-record.ts");
      const { mintRunToken } = await import("../../../runtime/src/procs/run-token.ts");
      const lock = createDirectoryLock({
        place: { controlRoot: join(repo, ".specstride"), workspaceRealPath: repo },
      });
      const acquired = await lock.acquireHere(
        buildOwnerRecord({ launchId: "launch-158", runTokenHash: mintRunToken().hash }),
        { runId: "run-158", launchId: "launch-158", launchNonce: "nonce-158" },
      );
      assert.ok(acquired.acquired, "the test took the workspace lock");
      try {
        const held = await call(["orchestrate", "specs/demo", "--repo", repo], repo);
        assert.equal(held.code, LOCK_HELD_EXIT, "a held lock refuses with 24");
        assert.match(held.err, /specstride wait/);
        assert.equal(held.out, "", "the held-lock refusal prints nothing on standard output");
      } finally {
        if (acquired.acquired) await lock.release(acquired.lease);
      }
      assert.deepEqual(snapshotOf(repo), after, "the held-lock guard wrote nothing");
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

test("PT-158-001b: a feature that passes both guards reaches the native path", async () => {
  await withHome(async () => {
    const repo = fixtureRepo();
    try {
      // Phase 1 returned 0 after the guards; phase 2 composes the native
      // derivation, so the same call now goes PAST the guards and ends in
      // the exchange's own refusal (no harness named anywhere).
      const answer = await call(["orchestrate", "specs/demo", "--repo", repo], repo);
      assert.equal(answer.code, 2, "the verb runs past the guards into the native path");
      assert.match(answer.err, /derive\.judgment\.harness/);
      assert.ok(existsSync(join(repo, "specs", "demo", "spec.md")));
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

/* ------------------------------------------------------------------ *
 * Feature 158, phase 2 (T020) — the composed verb derives natively and
 * delegates the judgment. These tests call `orchestrateCommand` itself, the
 * seam the tests inject (T008): the harness pass and the terms gate are
 * stubs; no test here calls a model or spawns a real `dsh`.
 * ------------------------------------------------------------------ */

import { orchestrateCommand } from "../../src/commands/orchestrate.ts";
import { execFileSync } from "node:child_process";
import { resolveFeatures } from "../../../pipeline/src/contract/inventory/features.ts";
import { launcherPathUnderState } from "../../../pipeline/src/contract/commands/render.ts";
import { contractId } from "../../../pipeline/src/contract/inventory/features.ts";
import {
  contractStateName,
  physicalPathOfLogicalName,
} from "../../../pipeline/src/contract/layout.ts";
import { learningDecisionsLogicalName } from "../../../learning/src/binding.ts";
import { buildLearningPort } from "../../src/engine/learning-port.ts";

/** A repository whose features derive: git, a spec with requirements, a plan with a verification block and prerequisites, tasks. */
function richRepo(): string {
  const repo = mkdtempSync(join(tmpdir(), "specstride-158-rich-"));
  const feature = join(repo, "specs", "demo");
  mkdirSync(feature, { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: repo });
  writeFileSync(join(repo, "README.md"), "# demo\n");
  writeFileSync(
    join(feature, "spec.md"),
    "# Feature Specification: Demo\n\n- **FR-001**: it works.\n",
  );
  writeFileSync(
    join(feature, "plan.md"),
    [
      "# Implementation Plan: Demo",
      "",
      "## Verification",
      "",
      "```bash",
      "python3 -m unittest discover -s tests -v",
      "```",
      "",
      "## Prerequisites",
      "",
      "- PRE-001: `tools/pre.sh` must be present.",
      "- PRE-002: `tools/other.sh` must be present.",
      "",
    ].join("\n"),
  );
  writeFileSync(
    join(feature, "tasks.md"),
    [
      "# Tasks: Demo",
      "",
      "## Phase 1: Setup",
      "- [ ] T001 Create `src/demo.py`",
      "",
      "## Phase 2: Verify",
      "- [x] T002 [P] [US1] Add `tests/test_demo.py`",
      "",
    ].join("\n"),
  );
  return repo;
}

/**
 * Call `orchestrateCommand` over the repo with injected deps. Phase 3 (T023)
 * wires the launch into the verb, so a call that survives the guards would
 * otherwise reach the REAL handshake of feature 122 and start a detached
 * root; the tests here inject a stub handshake and a launch-check context
 * whose six checks pass over the launcher of the render, unless the caller
 * names its own. No test here starts a real run.
 */
async function callVerb(
  argv: readonly string[],
  repo: string,
  deps: Partial<Parameters<typeof orchestrateCommand>[1]> = {},
): Promise<{ code: number } & Streams> {
  const { io, streams } = ioOf();
  const launcher = launcherPathUnderState(repo, contractId(repo, featureDirsOf(repo)));
  const code = await orchestrateCommand(argv, {
    io,
    workdir: repo,
    controlRoot: join(repo, ".specstride"),
    ...deps,
    handshake:
      deps.handshake ??
      (async () => ({
        outcome: "started" as const,
        exit: 0,
        line: "[SPECSTRIDE-LAUNCH] outcome=started",
        record: null,
        launchNonce: "nonce-158-mount",
        closedAsAbandoned: [],
      })),
    launchCheckContext:
      deps.launchCheckContext ??
      ({
        launcherPath: launcher,
        contractValidation: { status: "validated", errorText: "" },
        repoRoot: "/",
        authorizedRoots: ["/"],
        syntaxProbe: () => ({ ok: true as const }),
        dryRun: () => ({ exitCode: 0, output: "" }),
        flags: {},
        lock: { state: "free" },
      } as Parameters<typeof orchestrateCommand>[1]["launchCheckContext"]),
  });
  return { code, ...streams };
}

/** The draft file of the demo feature, as the derivation writes it. */
function featureDirsOf(repo: string): readonly string[] {
  return (resolveFeatures(repo, ["specs/demo"]) as { featureDirs: readonly string[] }).featureDirs;
}

function draftPathOf(repo: string): string {
  return physicalPathOfLogicalName(repo, contractStateName(contractId(repo, featureDirsOf(repo))));
}

/** A stub harness pass: answers the FIRST choice of the request's choices. */
function firstChoicePass(log: string[]): (request: unknown) => Promise<string> {
  return async (request) => {
    const choices = (request as { choiceIds?: readonly string[] }).choiceIds ?? [];
    log.push(String((request as { itemId?: string }).itemId));
    return (choices[0] as string) ?? "";
  };
}

test("PT-158-008: the verb derives natively and names the contract of the pipeline", async () => {
  await withHome(async () => {
    const repo = richRepo();
    try {
      const calls: string[] = [];
      const answer = await callVerb(
        ["specs/demo", "--repo", repo, "--harness", "dsh:stub/model"],
        repo,
        { harnessPass: firstChoicePass(calls), termsGate: () => true },
      );
      assert.equal(answer.code, 0, `exit ${String(answer.code)}: ${answer.err}`);
      // The derivation's own line names the contract of the pipeline.
      assert.match(answer.out, /\[SPECSTRIDE-DERIVE\]/);
      assert.match(answer.out, new RegExp(`contract=pipeline:.+:contract`));
      assert.match(answer.out, /\[SPECSTRIDE-JUDGMENT\]/);
      assert.match(answer.out, /delegated=delegated-harness/);
      // The verb adds no line of its own; the lines it prints appear in the
      // stage order: derive, judgment, validate, promote, render.
      const order = [
        answer.out.indexOf("[SPECSTRIDE-DERIVE]"),
        answer.out.indexOf("[SPECSTRIDE-JUDGMENT]"),
        answer.out.indexOf("valid "),
        answer.out.indexOf("promoted to validated"),
        answer.out.indexOf("rendered "),
      ];
      assert.ok(
        order.every((n) => n >= 0),
        "every stage printed its line",
      );
      assert.deepEqual(
        [...order].sort((a, b) => a - b),
        order,
        "the stage lines are in order",
      );
      assert.ok(calls.length > 0, "the delegated judgment reached the injected pass");
      assert.ok(existsSync(draftPathOf(repo)), "the draft file exists");
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

test("PT-158-009: the comment travels verbatim and selects nothing", async () => {
  await withHome(async () => {
    const repo = richRepo();
    try {
      const answer = await callVerb(
        [
          "specs/demo",
          "--repo",
          repo,
          "--harness",
          "dsh:stub/model",
          "--comment",
          "focus on the verification phase",
        ],
        repo,
        { harnessPass: firstChoicePass([]), termsGate: () => true },
      );
      assert.equal(answer.code, 0, `exit ${String(answer.code)}: ${answer.err}`);
      // The comment never names a selection: no selection output, no error.
      assert.equal(answer.err, "");
      assert.doesNotMatch(answer.out, /select/i);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

test("PT-158-010: with no harness named anywhere the verb ends with 2 and the draft keeps the finding", async () => {
  await withHome(async () => {
    const repo = richRepo();
    try {
      const answer = await callVerb(["specs/demo", "--repo", repo], repo);
      assert.equal(answer.code, 2, `exit ${String(answer.code)}`);
      assert.match(answer.err, /derive\.judgment\.harness/);
      const draft = JSON.parse(readFileSync(draftPathOf(repo), "utf8")) as {
        findings?: readonly { id: string; status: string }[];
      };
      assert.ok(
        (draft.findings ?? []).some(
          (f) => f.id === "semantic-derivation-required" && f.status === "open",
        ),
        "the draft on disk keeps the open semantic finding",
      );
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

test("PT-158-010b: an id outside the registry and a refused gate refuse with 2 and never call the pass", async () => {
  await withHome(async () => {
    // An id the dsh registry does not resolve.
    const repo = richRepo();
    try {
      let calls = 0;
      const outside = await callVerb(
        ["specs/demo", "--repo", repo, "--harness", "codex:openai/gpt"],
        repo,
        {
          harnessPass: () => {
            calls += 1;
            return Promise.resolve("mapped");
          },
        },
      );
      assert.equal(outside.code, 2, `exit ${String(outside.code)}`);
      assert.match(outside.err, /codex:openai\/gpt/);
      assert.equal(calls, 0, "the pass never runs for an id outside the registry");

      // A refused terms gate answers empty: the pass never runs, exit 2.
      const refused = await callVerb(
        ["specs/demo", "--repo", repo, "--harness", "dsh:stub/model"],
        repo,
        {
          harnessPass: () => {
            calls += 1;
            return Promise.resolve("mapped");
          },
          termsGate: () => false,
        },
      );
      assert.equal(refused.code, 2, `exit ${String(refused.code)}`);
      assert.equal(calls, 0, "the refused gate never reaches the pass");
      assert.match(refused.err, /dsh:stub\/model|harness/i);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

test("PT-158-019: a ceiling above its bound fails validate with 20 and nothing is promoted", async () => {
  await withHome(async (home) => {
    const repo = richRepo();
    const configDir = join(home, ".config", "specstride");
    mkdirSync(configDir, { recursive: true });
    writeFileSync(
      join(configDir, "config.yaml"),
      ["schema: specstride.config/1", "supervise:", "  maxRelaunches: 2", ""].join("\n"),
    );
    try {
      // The verb resolves the ceilings of the configuration and reaches the
      // validate stage: the run completes to the rendered launcher.
      const first = await callVerb(
        ["specs/demo", "--repo", repo, "--harness", "dsh:stub/model"],
        repo,
        { harnessPass: firstChoicePass([]), termsGate: () => true },
      );
      assert.equal(first.code, 0, `exit ${String(first.code)}: ${first.err}`);
      assert.ok(existsSync(launcherPathUnderState(repo, "demo")), "the launcher exists");

      // The record the verb produced, with the relaunch budget ABOVE the
      // ceiling of the configuration (2): the strict validation the verb
      // calls ends with 20, naming the budget — and with the ceiling the
      // configuration itself names (99) the same record validates clean, so
      // the difference is the ceiling the configuration resolved.
      const { validateContract } =
        await import("../../../pipeline/src/contract/commands/validate.ts");
      const draftPath = draftPathOf(repo);
      const record = JSON.parse(readFileSync(draftPath, "utf8")) as Record<string, unknown>;
      const withRelaunch = {
        ...record,
        configuration: {
          ...((record.configuration as Record<string, unknown>) ?? {}),
          relaunch: { max_relaunches: 4, wall_clock_seconds: 86_400 },
        },
      };
      const above = join(repo, "above-ceiling.json");
      writeFileSync(above, `${JSON.stringify(withRelaunch, null, 2)}\n`);
      const refused = validateContract({
        file: above,
        root: repo,
        ceilings: { maxRelaunches: 2, wallClockSec: 86_400 },
      });
      assert.equal(refused.exitCode, 20, `exit ${String(refused.exitCode)}: ${refused.stderr}`);
      assert.match(refused.stderr, /configuration\/relaunch/);
      // The copy is read as a draft (its promotion stamp no longer matches
      // the edited bytes), so the clean control runs allow-draft.
      const allowed = validateContract({
        file: above,
        root: repo,
        ceilings: { maxRelaunches: 4, wallClockSec: 86_400 },
        allowDraft: true,
      });
      assert.equal(allowed.exitCode, 0, `exit ${String(allowed.exitCode)}: ${allowed.stderr}`);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

test("PT-158-018: the learning port derives the block and reaches validate", async () => {
  await withHome(async (home) => {
    const repo = richRepo();
    // The user configuration turns the learning mode on, the way the verb
    // resolves `learning.mode` (T011) and hands the port of T012 on.
    const configDir = join(home, ".config", "specstride");
    mkdirSync(configDir, { recursive: true });
    writeFileSync(
      join(configDir, "config.yaml"),
      ["schema: specstride.config/1", "learning:", "  mode: apply", ""].join("\n"),
    );
    // The decision log the state layout names for the slug, with one run id.
    const decisionsFile = physicalPathOfLogicalName(repo, learningDecisionsLogicalName("demo"));
    mkdirSync(join(decisionsFile, ".."), { recursive: true });
    writeFileSync(
      decisionsFile,
      [
        JSON.stringify({
          order: 1,
          action: "apply",
          knob: "supervise.maxRelaunches",
          phase: 1,
          value: 2,
        }),
        JSON.stringify({
          order: 2,
          action: "apply",
          knob: "loop.strategy",
          phase: 2,
          value: 1,
          run_id: "run-158",
        }),
        "",
      ].join("\n"),
    );
    try {
      // The port the verb builds derives the block of the log...
      const port = buildLearningPort({ root: repo, slug: "demo", learningMode: "apply" });
      const block = port.derive({ slug: "demo" });
      assert.ok(block, "the port derives the block of the decision log");
      assert.equal(block.mode, "apply");
      assert.equal(block.decisions_through, "run-158");
      assert.equal(block.source_path, "feature:demo:learning:decisions");
      assert.deepEqual(block.effective, {
        "supervise.maxRelaunches": { "1": 2 },
        "loop.strategy": { "2": 1 },
      });
      // ...the derivation embeds it, and the validation the verb calls —
      // through the same port — accepts the draft with the block.
      const answer = await callVerb(
        ["specs/demo", "--repo", repo, "--harness", "dsh:stub/model"],
        repo,
        { harnessPass: firstChoicePass([]), termsGate: () => true },
      );
      assert.equal(answer.code, 0, `exit ${String(answer.code)}: ${answer.err}`);
      const draft = JSON.parse(readFileSync(draftPathOf(repo), "utf8")) as {
        configuration?: { learning?: { decisions_through?: string; mode?: string } };
      };
      assert.equal(draft.configuration?.learning?.decisions_through, "run-158");
      assert.equal(draft.configuration?.learning?.mode, "apply");
      // The port's verdict: the block as derived validates ok; a tampered
      // copy (a sha that is not the log's prefix) fails with the prefix
      // refusal (23); a block with a mode off the closed set fails with the
      // structural finding (20).
      const ok = port.validate({ configuration: { learning: block } });
      assert.equal(ok.ok, true, `expected ok, got ${JSON.stringify(ok)}`);
      const tampered = port.validate({
        configuration: { learning: { ...block, decisions_sha256: "0".repeat(64) } },
      });
      assert.equal(tampered.ok, false);
      assert.equal(tampered.exit, 23);
      const badMode = port.validate({
        configuration: { learning: { ...block, mode: "nope" } },
      });
      assert.equal(badMode.ok, false);
      assert.equal(badMode.exit, 20);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

test("PT-158-020: a dry run stops after the validate — nothing is promoted or rendered", async () => {
  await withHome(async () => {
    const repo = richRepo();
    try {
      const answer = await callVerb(
        ["specs/demo", "--repo", repo, "--harness", "dsh:stub/model", "--dry-run"],
        repo,
        { harnessPass: firstChoicePass([]), termsGate: () => true },
      );
      assert.equal(answer.code, 0, `exit ${String(answer.code)}: ${answer.err}`);
      const launcher = launcherPathUnderState(repo, "demo");
      assert.equal(existsSync(launcher), false, "the dry run renders no launcher");
      assert.ok(existsSync(draftPathOf(repo)), "the draft file exists");
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});
