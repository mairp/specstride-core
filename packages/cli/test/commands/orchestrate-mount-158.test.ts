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

test("PT-158-001b: a feature that passes both guards answers 0 in this phase", async () => {
  await withHome(async () => {
    const repo = fixtureRepo();
    try {
      const before = snapshotOf(repo);
      const answer = await call(["orchestrate", "specs/demo", "--repo", repo], repo);
      assert.equal(answer.code, 0, "the skeleton returns 0 after the guards");
      assert.equal(answer.out, "");
      assert.deepEqual(snapshotOf(repo), before, "the guards wrote nothing");
      assert.ok(existsSync(join(repo, "specs", "demo", "spec.md")));
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});
