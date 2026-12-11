/**
 * T045 — the report writes no file and prints no forecast (spec 155,
 * F155-FR-009, F155-FR-018), with T044's label of the totals.
 *
 * The control root is a copy of `recorded-153-workspace/`, opened as the control
 * plane through `controlPlaneOf`. The workdir of the call is a git repository,
 * the project's repository. Each call is checked as follows:
 * - a listing of the workspace (the copy) and of the repository (every file, with
 *   its size and hash, plus `git status --porcelain`) is equal before and after;
 * - the engine's own root of the workdir (`controlRootOfWorkspace`) is not created;
 * - no word of a forecast (`faster`, `save`, `speed-up`, `will`) is printed, in the
 *   terse form or in `--json`;
 * - T044: every total is labelled with the attributed run files it counts. The
 *   label comes before the first total and names each counted file. A segment (one
 *   attributable run of three) is labelled as one run file, never as the feature's
 *   total.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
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
import { controlPlaneOf } from "../../src/router/guards.ts";
import { reportHandler } from "../../src/inspect/report.ts";
import { controlRootOfWorkspace } from "../../src/engine/workspace-control-root.ts";

const FIXTURE = join(import.meta.dirname, "../fixtures/rejections/recorded-153-workspace");
const SLUG = "153-loop-feedback-speed";
const FORECAST = /\b(faster|save|speed-up|will)\b/i;

/** Every file of a tree, with its size and content hash, in a fixed order. */
function treeOf(root: string): readonly string[] {
  const lines: string[] = [];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      const stat = statSync(path);
      if (stat.isDirectory()) {
        lines.push(`${path}/`);
        walk(path);
      } else
        lines.push(
          `${path}:${stat.size}:${createHash("sha256").update(readFileSync(path)).digest("hex")}`,
        );
    }
  };
  walk(root);
  return lines;
}

function git(cwd: string, args: readonly string[]): string {
  const result = spawnSync(
    "git",
    [
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@example.invalid",
      "-c",
      "commit.gpgsign=false",
      ...args,
    ],
    { cwd, encoding: "utf8" },
  );
  assert.equal(result.status, 0, `git ${args.join(" ")}: ${result.stderr}`);
  return result.stdout;
}

/** A temp root with `control/` (the copy) and `repo/` (a git repository, the workdir). */
function setUp(): { root: string; control: string; repo: string } {
  const root = mkdtempSync(join(tmpdir(), "specstride-report-nofile-155-"));
  const control = join(root, "control");
  const repo = join(root, "repo");
  cpSync(FIXTURE, control, { recursive: true });
  mkdirSync(repo);
  git(repo, ["init", "-q"]);
  writeFileSync(join(repo, "README.md"), "a project\n");
  git(repo, ["add", "README.md"]);
  git(repo, ["commit", "-q", "-m", "init"]);
  return { root, control, repo };
}

function report(
  repo: string,
  control: string,
  extra: readonly string[],
  slug = SLUG,
): { exit: number; out: string; err: string } {
  let out = "";
  let err = "";
  const exit = reportHandler({
    verb: "report",
    extras: ["--feature", slug, ...extra],
    workdir: repo,
    controlPlane: controlPlaneOf(repo, control),
    io: { out: (text: string) => (out += text), err: (text: string) => (err += text) },
    mode: "default",
  });
  return { exit, out, err };
}

test("F155-FR-018 the report writes no file: the workspace and the repository listings are equal before and after", () => {
  const { root, control, repo } = setUp();
  try {
    const engineRoot = controlRootOfWorkspace(repo);
    const engineRootExisted = existsSync(engineRoot);
    const workspaceBefore = treeOf(control);
    const repoBefore = treeOf(repo);
    const statusBefore = git(repo, ["status", "--porcelain", "--untracked-files=all"]);
    for (const extra of [[], ["--json"]] as const) {
      const result = report(repo, control, extra);
      assert.equal(result.exit, 0, result.err);
    }
    assert.deepEqual(treeOf(control), workspaceBefore, "the workspace listing is unchanged");
    assert.deepEqual(treeOf(repo), repoBefore, "the repository listing is unchanged");
    assert.equal(
      git(repo, ["status", "--porcelain", "--untracked-files=all"]),
      statusBefore,
      "git status is unchanged",
    );
    assert.equal(statusBefore, "", "the repository is clean");
    assert.equal(existsSync(engineRoot), engineRootExisted, "no engine root created");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("F155-FR-009, -018 the report prints none of the words of a forecast (terse and --json)", () => {
  const { root, control, repo } = setUp();
  try {
    for (const extra of [[], ["--json"]] as const) {
      const result = report(repo, control, extra);
      assert.equal(result.exit, 0, result.err);
      const hit = result.out.split("\n").find((line) => FORECAST.test(line));
      assert.equal(hit, undefined, `no forecast word (${extra.join(" ") || "terse"}): ${hit}`);
      assert.equal(FORECAST.test(result.err), false, "no forecast word on stderr");
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("T044 F155-FR-018 every total is labelled with the attributed run files it counts", () => {
  const { root, control, repo } = setUp();
  try {
    const lines = report(repo, control, [])
      .out.split("\n")
      .filter((line) => line !== "");
    // The label is the first line, before any total.
    assert.equal(lines[0], `totals counted over: 31 attributed run files of ${SLUG}, 3 skipped`);
    const firstTotal = lines.findIndex((line) => line.startsWith("attempts started: "));
    assert.ok(firstTotal > 0, "the totals follow the label");
    const counted = lines
      .slice(0, firstTotal)
      .filter((line) => line.startsWith("run file counted: "));
    assert.equal(counted.length, 31, "each counted file is named before the totals");
    // The --json document names the same files under runFiles.read.
    const doc = JSON.parse(report(repo, control, ["--json"]).out) as {
      runFiles: { read: string[] };
    };
    assert.deepEqual(
      counted.map((line) => line.replace(/^run file counted: /, "").replace(/ rule=RA-\d$/, "")),
      doc.runFiles.read,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("T044 F155-FR-018 a segment is labelled as the run files it counts, never as the feature's total", () => {
  const root = mkdtempSync(join(tmpdir(), "specstride-report-segment-155-"));
  const control = join(root, "control");
  const repo = join(root, "repo");
  try {
    const slug = "301-delta";
    mkdirSync(repo);
    // Two features; one run linked to 301, two runs no rule can attribute to it.
    mkdirSync(join(control, "features", "302-other"), { recursive: true });
    mkdirSync(join(control, "features", slug, "runs", "run-one"), { recursive: true });
    const ev = (at: string): string =>
      `${JSON.stringify({ type: "attempt.started", at, data: { phase: 1, attempt: 1 } })}\n`;
    for (const [id, at] of [
      ["run-one", "2026-11-01T00:00:00.000Z"],
      ["run-two", "2026-11-02T00:00:00.000Z"],
      ["run-three", "2026-11-03T00:00:00.000Z"],
    ] as const) {
      mkdirSync(join(control, "runs", id), { recursive: true });
      writeFileSync(join(control, "runs", id, "events.jsonl"), ev(at));
    }
    const result = report(repo, control, [], slug);
    assert.equal(result.exit, 0, result.err);
    const lines = result.out.split("\n").filter((line) => line !== "");
    assert.equal(lines[0], `totals counted over: 1 attributed run file of ${slug}, 2 skipped`);
    assert.ok(lines.includes("run file counted: run:run-one:events rule=RA-1"));
    assert.ok(
      lines.includes("run file skipped: run:run-two:events reason=unattributable rule=RA-0"),
    );
    assert.ok(
      lines.includes("run file skipped: run:run-three:events reason=unattributable rule=RA-0"),
    );
    assert.ok(lines.includes("attempts started: 1"), "the total counts the one file it names");
    assert.equal(FORECAST.test(result.out), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
