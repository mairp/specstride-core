/**
 * REGRESSION (014 phase 3, 2026-12-23) — two engine defects together turned a
 * working dsh proposer into a "no progress" halt:
 *
 *  1. `passOnDsh` gave `limitMs` a DEFAULT of 45 minutes, so the `undefined`
 *     that `proposerLimitMsOf` answers under SPECSTRIDE_LIMITS=off (no limit)
 *     became 45 minutes: every pass was killed mid-work.
 *  2. Progress was the `git status --porcelain` text alone. On a resumed phase
 *     whose tree is already dirty, a pass that rewrites changed files leaves
 *     the porcelain unchanged, so the pass counted as "changed nothing".
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { mock } from "node:test";

import {
  passMadeProgress,
  passOnDsh,
  workingTreeFingerprint,
} from "../../src/engine/run-feature.ts";

const MIN45 = 45 * 60 * 1000;

test("passOnDsh with an undefined limit sets no 45-minute timer (SPECSTRIDE_LIMITS=off)", async () => {
  const root = mkdtempSync(join(tmpdir(), "dsh-no-limit."));
  const bin = join(root, "bin");
  const work = join(root, "work");
  mkdirSync(bin);
  mkdirSync(work);
  // A pass that lasts a moment of REAL time, while the mocked clock jumps
  // past 45 minutes: a 45-minute timer would SIGTERM it.
  writeFileSync(join(bin, "dsh"), "#!/bin/sh\nsleep 1\nexit 0\n");
  chmodSync(join(bin, "dsh"), 0o755);
  const savedPath = process.env.PATH;
  process.env.PATH = `${bin}:${savedPath ?? ""}`;
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const pending = passOnDsh("provider/model", "prompt", work, () => undefined, undefined);
    mock.timers.tick(MIN45 + 60_000);
    const reply = await pending;
    assert.equal(reply.exit, 0, `the pass was cut: ${reply.stderr}`);
  } finally {
    mock.timers.reset();
    process.env.PATH = savedPath;
    rmSync(root, { recursive: true, force: true });
  }
});

test("passOnDsh with a finite limit still cuts the pass at that limit", async () => {
  const root = mkdtempSync(join(tmpdir(), "dsh-limit."));
  const bin = join(root, "bin");
  const work = join(root, "work");
  mkdirSync(bin);
  mkdirSync(work);
  writeFileSync(join(bin, "dsh"), "#!/bin/sh\nsleep 5\nexit 0\n");
  chmodSync(join(bin, "dsh"), 0o755);
  const savedPath = process.env.PATH;
  process.env.PATH = `${bin}:${savedPath ?? ""}`;
  try {
    const reply = await passOnDsh("provider/model", "prompt", work, () => undefined, 200);
    assert.notEqual(reply.exit, 0);
  } finally {
    process.env.PATH = savedPath;
    rmSync(root, { recursive: true, force: true });
  }
});

test("passMadeProgress: evidence, a moved porcelain or a moved tree each count", () => {
  const base = {
    evidenceAfterThePass: false,
    porcelainAtStart: " M a\n",
    porcelainAtEnd: " M a\n",
    treeAtStart: "t1",
    treeAtEnd: "t1",
  };
  assert.equal(passMadeProgress(base), false);
  assert.equal(passMadeProgress({ ...base, evidenceAfterThePass: true }), true);
  assert.equal(passMadeProgress({ ...base, porcelainAtEnd: " M a\n M b\n" }), true);
  assert.equal(passMadeProgress({ ...base, treeAtEnd: "t2" }), true);
  // git could not answer: an empty fingerprint is no change.
  assert.equal(passMadeProgress({ ...base, treeAtStart: "", treeAtEnd: "t2" }), false);
  assert.equal(passMadeProgress({ ...base, treeAtEnd: "" }), false);
});

test("an edit to an already-modified file moves the fingerprint but not the porcelain", () => {
  const repo = mkdtempSync(join(tmpdir(), "dirty-progress."));
  const git = (...argv: string[]): string =>
    spawnSync("git", ["-C", repo, ...argv], { encoding: "utf8" }).stdout ?? "";
  try {
    git("init", "-q");
    git("config", "user.email", "t@example.invalid");
    git("config", "user.name", "t");
    writeFileSync(join(repo, "a.txt"), "one\n");
    git("add", "a.txt");
    git("commit", "-qm", "base");
    writeFileSync(join(repo, "a.txt"), "two\n"); // the dirty tree a phase resumes on
    const porcelainAtStart = git("status", "--porcelain");
    const treeAtStart = workingTreeFingerprint(repo);
    writeFileSync(join(repo, "a.txt"), "three\n"); // the pass's own edit
    const porcelainAtEnd = git("status", "--porcelain");
    const treeAtEnd = workingTreeFingerprint(repo);
    assert.equal(porcelainAtEnd, porcelainAtStart);
    assert.notEqual(treeAtStart, "");
    assert.equal(
      passMadeProgress({
        evidenceAfterThePass: false,
        porcelainAtStart,
        porcelainAtEnd,
        treeAtStart,
        treeAtEnd,
      }),
      true,
    );
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});
