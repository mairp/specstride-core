/**
 * Feature 158, T024 — the verb `orchestrate` launches (F158-FR-011,
 * F158-FR-012).
 *
 * The launch is `launchCommand` over the pipeline seam (T021, T023): the six
 * checks of §R.5 are `launchCommand`'s own and the verb restates none; the
 * injected `handshake` and `launchCheckContext` flow through the deps seam
 * untouched. Pinned over `orchestrateCommand` — the real derive, validate,
 * promote and render of phases 1 and 2 — with the environment scrubbed of
 * `SPECSTRIDE_*` and `XDG_*` and `HOME` redirected, as
 * `reverse-mount-156.test.ts` does. No test here calls a model or spawns a
 * real `dsh`.
 *
 * The comment pre-check of the run path: a `--comment` that differs from
 * the one the promoted contract recorded refuses `comment-changed` before
 * the launcher resolves and before the handshake is called (PT-158-026's
 * fourth subtest pins the refusal, its exit and the untouched handshake).
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { orchestrateCommand } from "../../src/commands/orchestrate.ts";
import {
  launchCommand,
  ENVIRONMENT_ALLOW_LIST,
} from "../../src/commands/launch.ts";
import type { LaunchHandshakeInput } from "../../src/commands/launch-handshake.ts";
import type { RouteIo } from "../../src/router/route.ts";
import { contractId, resolveFeatures } from "../../../pipeline/src/contract/inventory/features.ts";
import { launcherPathUnderState } from "../../../pipeline/src/contract/commands/render.ts";
import type { WorkspaceLockState } from "../../../pipeline/src/launch-checks/lock-state.ts";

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
  const home = mkdtempSync(join(tmpdir(), "specstride-158-launch-home-"));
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

/** A repository whose features derive: git, a spec, a plan with a verification block and prerequisites, tasks. */
function richRepo(): string {
  const repo = mkdtempSync(join(tmpdir(), "specstride-158-launch-repo-"));
  const feature = join(repo, "specs", "demo");
  mkdirSync(feature, { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: repo });
  writeFileSync(join(repo, "README.md"), "# demo\n");
  writeFileSync(join(feature, "spec.md"), "# Feature Specification: Demo\n\n- **FR-001**: it works.\n");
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

function featureDirsOf(repo: string): readonly string[] {
  return (resolveFeatures(repo, ["specs/demo"]) as { featureDirs: readonly string[] }).featureDirs;
}

/** A stub harness pass: answers the FIRST choice of the request's choices. */
function firstChoicePass(): (request: unknown) => Promise<string> {
  return async (request) => {
    const choices = (request as { choiceIds?: readonly string[] }).choiceIds ?? [];
    return (choices[0] as string) ?? "";
  };
}

/** The handshake of the tests: it records its input and answers `outcome`. */
function stubHandshake(
  seen: LaunchHandshakeInput[],
  outcome: "started" | "attached" | "refused",
  exit: number,
): (input: LaunchHandshakeInput) => Promise<{
  outcome: "started" | "attached" | "refused";
  exit: number;
  line: string;
  record: null;
  launchNonce: string;
  closedAsAbandoned: string[];
}> {
  return async (input) => {
    seen.push(input);
    return {
      outcome,
      exit,
      line: `[SPECSTRIDE-LAUNCH] outcome=${outcome}`,
      record: null,
      launchNonce: "nonce-158",
      closedAsAbandoned: [],
    };
  };
}

/** A launch-check context whose six checks pass and whose lock is pinned. */
function passingContext(launcherPath: string, lock: WorkspaceLockState = { state: "free" }) {
  return {
    launcherPath,
    contractValidation: { status: "validated", errorText: "" },
    repoRoot: "/",
    authorizedRoots: ["/"],
    syntaxProbe: () => ({ ok: true as const }),
    dryRun: () => ({ exitCode: 0, output: "" }),
    flags: {},
    lock,
  };
}

/** The same context with one check 2 failure named. */
function failingContext(reason: "invalid-contract" | "stale-sources", launcherPath: string) {
  const base = passingContext(launcherPath);
  if (reason === "stale-sources") {
    return { ...base, contractValidation: { status: "validated", errorText: "", staleSources: true } };
  }
  return {
    ...base,
    contractValidation: { status: "invalid", errorText: "the contract is not valid" },
  };
}

/** Call `orchestrateCommand` over the repo with injected deps. */
async function callVerb(
  argv: readonly string[],
  repo: string,
  deps: Partial<Parameters<typeof orchestrateCommand>[1]> = {},
): Promise<{ code: number } & Streams> {
  const { io, streams } = ioOf();
  const code = await orchestrateCommand(argv, {
    io,
    workdir: repo,
    controlRoot: join(repo, ".specstride"),
    ...deps,
  });
  return { code, ...streams };
}

const BASE_ARGS = ["specs/demo", "--repo"];

/* ------------------------------------------------------------------ *
 * PT-158-026 — the checks refuse before the handshake.
 * ------------------------------------------------------------------ */

test("PT-158-026: a failing check refuses with the pipeline code, the handshake never called", async () => {
  await withHome(async () => {
    const repo = richRepo();
    try {
      const cases: readonly [
        "invalid-contract" | "stale-sources" | "stale-lock",
        number,
      ][] = [
        ["invalid-contract", 20],
        ["stale-sources", 23],
        ["stale-lock", 24],
      ];
      for (const [reason, exit] of cases) {
        const seen: LaunchHandshakeInput[] = [];
        const launcher = launcherPathUnderState(repo, contractId(repo, featureDirsOf(repo)));
        const context =
          reason === "stale-lock"
            ? passingContext(launcher, { state: "stale", owner: "directory-lock" })
            : failingContext(reason, launcher);
        const answer = await callVerb(
          [...BASE_ARGS, repo, "--harness", "dsh:stub/model"],
          repo,
          {
            harnessPass: firstChoicePass(),
            termsGate: () => true,
            handshake: stubHandshake(seen, "started", 0),
            launchCheckContext: context,
          },
        );
        assert.equal(answer.code, exit, `reason ${reason}: exit ${String(answer.code)} — ${answer.err}`);
        assert.match(answer.out, /\[SPECSTRIDE-REFUSE\] action=launch reason=/);
        assert.equal(seen.length, 0, "the handshake is never called on a refused launch");
        // A refused launch happens after promote and render, so the next
        // case over the same repo still reaches the launch step with the
        // launcher of the render on disk.
        rmSync(join(repo, ".specstride"), { recursive: true, force: true });
      }
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

test("PT-158-026: with the six checks passing the handshake is called once, with the launcher of the render and the allow list", async () => {
  await withHome(async () => {
    const repo = richRepo();
    try {
      const seen: LaunchHandshakeInput[] = [];
      const answer = await callVerb(
        [...BASE_ARGS, repo, "--harness", "dsh:stub/model"],
        repo,
        {
          harnessPass: firstChoicePass(),
          termsGate: () => true,
          handshake: stubHandshake(seen, "started", 0),
          launchCheckContext: passingContext(
            launcherPathUnderState(repo, contractId(repo, featureDirsOf(repo))),
          ),
        },
      );
      assert.equal(answer.code, 0, `exit ${String(answer.code)}: ${answer.err}`);
      assert.equal(seen.length, 1, "the handshake is called exactly once");
      assert.equal(seen[0].requestKind, "pipeline");
      assert.equal(
        seen[0].request.launcher,
        launcherPathUnderState(repo, contractId(repo, featureDirsOf(repo))),
        "the launcher handed over is the one the render wrote",
      );
      assert.deepEqual(seen[0].environmentAllowList, ENVIRONMENT_ALLOW_LIST);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

test("PT-158-026: a differing --comment refuses comment-changed before the handshake", async () => {
  await withHome(async () => {
    const repo = richRepo();
    try {
      // Over `launchCommand` directly: a contract that recorded "alpha" and
      // a call that carries "beta" refuse before any handshake call.
      const seen: LaunchHandshakeInput[] = [];
      let printed = "";
      const print = (line: string): void => {
        printed += line;
      };
      const controlRoot = join(repo, ".specstride");
      mkdirSync(join(controlRoot, "state", "pipeline", "p"), { recursive: true });
      writeFileSync(join(controlRoot, "state", "pipeline", "p", "contract"), '{ "comment": "alpha" }\n');
      const launcher = join(repo, "launcher");
      writeFileSync(launcher, "// launcher\n");
      const result = await launchCommand(
        ["--mode", "run", "--launcher", launcher, "--comment", "beta"],
        {
          print,
          controlRoot,
          workspaceRealPath: repo,
          pipelineId: "p",
          launchCheckContext: passingContext(launcher),
          handshake: stubHandshake(seen, "started", 0),
        },
      );
      assert.equal(result.exit, 21);
      assert.equal(result.pipelineId, "p");
      assert.equal(result.handshakeCalled, false);
      assert.equal(result.launchRecordWritten, false);
      assert.equal(seen.length, 0, "the handshake is never called on a comment-changed refusal");
      assert.match(printed, /\[SPECSTRIDE-REFUSE\] action=launch reason=comment-changed/);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

/* ------------------------------------------------------------------ *
 * PT-158-027 — the outcomes and their exits.
 * ------------------------------------------------------------------ */

test("PT-158-027: a started launch exits 0; attached and refused exit 4 or the pipeline code", async () => {
  await withHome(async () => {
    const repo = richRepo();
    try {
      const launcher = launcherPathUnderState(repo, contractId(repo, featureDirsOf(repo)));
      const started = await callVerb([...BASE_ARGS, repo, "--harness", "dsh:stub/model"], repo, {
        harnessPass: firstChoicePass(),
        termsGate: () => true,
        handshake: stubHandshake([], "started", 0),
        launchCheckContext: passingContext(launcher),
      });
      assert.equal(started.code, 0, `started: ${started.err}`);
      assert.match(started.out, /\[SPECSTRIDE-LAUNCH\] outcome=started/);

      rmSync(join(repo, ".specstride"), { recursive: true, force: true });
      const attached = await callVerb([...BASE_ARGS, repo, "--harness", "dsh:stub/model"], repo, {
        harnessPass: firstChoicePass(),
        termsGate: () => true,
        handshake: stubHandshake([], "attached", 4),
        launchCheckContext: passingContext(launcher),
      });
      assert.equal(attached.code, 4, `attached: ${attached.err}`);

      rmSync(join(repo, ".specstride"), { recursive: true, force: true });
      const refused = await callVerb([...BASE_ARGS, repo, "--harness", "dsh:stub/model"], repo, {
        harnessPass: firstChoicePass(),
        termsGate: () => true,
        handshake: stubHandshake([], "refused", 4),
        launchCheckContext: passingContext(launcher),
      });
      assert.equal(refused.code, 4, `refused: ${refused.err}`);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

/* ------------------------------------------------------------------ *
 * PT-158-028 — `--detach` returns after the launch line.
 * ------------------------------------------------------------------ */

test("PT-158-028: --detach returns after the launch line with the handshake's exit and polls nothing", async () => {
  await withHome(async () => {
    const repo = richRepo();
    try {
      const seen: LaunchHandshakeInput[] = [];
      const launcher = launcherPathUnderState(repo, contractId(repo, featureDirsOf(repo)));
      const answer = await callVerb(
        [...BASE_ARGS, repo, "--harness", "dsh:stub/model", "--detach"],
        repo,
        {
          harnessPass: firstChoicePass(),
          termsGate: () => true,
          handshake: stubHandshake(seen, "started", 7),
          launchCheckContext: passingContext(launcher),
        },
      );
      // The handshake's exit, not a supervision exit.
      assert.equal(answer.code, 7);
      assert.equal(seen.length, 1, "one launch, one handshake call");
      assert.match(answer.out, /\[SPECSTRIDE-LAUNCH\] outcome=started/);
      // It polls nothing: no digest is printed and no wait ran.
      assert.ok(!answer.out.includes("[DIGEST]"), "no digest is printed under --detach");
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});
