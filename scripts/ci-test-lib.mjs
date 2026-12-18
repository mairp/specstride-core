/**
 * The library behind scripts/ci-test.mjs: argument parsing, the per-workspace
 * command, an asynchronous single-workspace run, a bounded parallel pool and
 * the per-workspace output block. The serial path of ci-test.mjs keeps its own
 * synchronous spawn, but it builds the same command as `commandOf` here.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

/** The output cap of a workspace run, per stream, as the serial loop's maxBuffer. */
export const OUTPUT_CAP_BYTES = 1 << 30;

const USAGE =
  "usage: node scripts/ci-test.mjs [--parallel <n>]   (<n> is an integer >= 1; default 1)";

/**
 * Parse the command line of scripts/ci-test.mjs. `--parallel <n>` with `n` an
 * integer >= 1; the default is 1. Anything else throws an error whose message
 * is the usage line.
 */
export function parseArgs(argv) {
  const parsed = { parallel: 1 };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] !== "--parallel") throw new Error(USAGE);
    const value = argv[i + 1];
    if (value === undefined || !/^\d+$/.test(value) || Number(value) < 1) {
      throw new Error(USAGE);
    }
    parsed.parallel = Number(value);
    i += 1;
  }
  return parsed;
}

/**
 * Workspaces whose tests start and signal real process groups (parallel
 * attempts, worker supervisors, commit-gate stubs) are run two files at a
 * time: under the runner's default concurrency those files blow each other's
 * timing windows — the failure is load, not behavior (2026-11-13: the
 * phase-7 verification gate of feature 152-commit-backpressure failed four
 * attempts in a row on exactly these two files, each of them passing alone).
 * `packages/core` joins them (2026-11-13, attempt 21): the wall-clock budget
 * test CT-152-12b failed once under the full suite's load while passing
 * alone, for the same reason — the gate decides in a few hundred
 * milliseconds, but the measured run can be preempted when every core is
 * already running another test file.
 */
const CAPPED_CONCURRENCY = new Set(["packages/cli", "packages/core"]);

/**
 * F159-FR-019 — the ALONE lane. These files start and signal real process
 * groups, trap signals or hold timing windows that the runner's own
 * concurrency disturbs even two files at a time; each of them runs one at a
 * time, in its own `node --test` invocation with `--test-concurrency=1`,
 * AFTER the workspace's other files. The list is sorted, and every entry is
 * a real file of the repository.
 */
export const ALONE_FILES = [
  "packages/cli/test/engine/group-run.test.ts",
  "packages/cli/test/engine/host-hold-154.test.ts",
  "packages/cli/test/engine/loop-speed-limit-gate.test.ts",
  "packages/cli/test/engine/loop-speed-limit-micro.test.ts",
  "packages/cli/test/engine/loop-speed-limit-service.test.ts",
  "packages/cli/test/engine/parallel-attempt.test.ts",
  "packages/cli/test/engine/parallel-group.test.ts",
  "packages/cli/test/engine/parallel-replay-23-154.test.ts",
  "packages/cli/test/engine/parallel-resume.test.ts",
  "packages/cli/test/engine/parallel-stop.test.ts",
  "packages/cli/test/engine/parallel-unit-of-approval-154.test.ts",
  "packages/cli/test/engine/parallel-worker-check-154.test.ts",
  "packages/cli/test/engine/parallel-worker-check-leak-154.test.ts",
  "packages/cli/test/engine/pass-guard.test.ts",
  "packages/cli/test/engine/stop-lock-owner-fallback.test.ts",
  "packages/cli/test/engine/stop-mount.test.ts",
  "packages/cli/test/engine/worker-supervisor.test.ts",
];

const ALONE_FILE_SET = new Set(ALONE_FILES);

/**
 * The executable and the argument lists the serial loop builds for a
 * workspace: the tests/isolate.ts prefix when that file exists, `--test`, then
 * the files. A workspace in `CAPPED_CONCURRENCY` runs its files two at a
 * time. A workspace whose file list carries files of `ALONE_FILES` yields a
 * SECOND argument list for them alone, one at a time
 * (`--test-concurrency=1`), to run after the workspace's other files; the
 * alone files are left out of the first list. Where every file of the
 * workspace is an alone file, the one argument list is the alone list.
 * `file` and `args` are the FIRST command; `more` holds the rest, and is
 * empty where there is no alone lane.
 */
export function commandOf(root, workspace, files) {
  const isolate = join(root, "tests/isolate.ts");
  const prefix = existsSync(isolate) ? [isolate, process.execPath] : [];
  const concurrency = CAPPED_CONCURRENCY.has(workspace) ? ["--test-concurrency=2"] : [];
  const alone = files.filter((file) => ALONE_FILE_SET.has(join(workspace, file)));
  const others = files.filter((file) => !ALONE_FILE_SET.has(join(workspace, file)));
  const commands = [];
  if (others.length > 0 || alone.length === 0) {
    commands.push({
      file: process.execPath,
      args: [...prefix, "--test", ...concurrency, ...others],
    });
  }
  if (alone.length > 0) {
    commands.push({
      file: process.execPath,
      args: [...prefix, "--test", "--test-concurrency=1", ...alone],
    });
  }
  const [first, ...rest] = commands;
  return { file: first.file, args: first.args, more: rest };
}

/**
 * Collect one stream up to `cap` bytes. Returns the bytes seen and whether the
 * cap was crossed. The first time the cap is crossed it calls `onOver` — from
 * the `data` handler, so the caller can end the child at that moment — and
 * stops buffering from then on; it does not wait for the stream's `end`.
 */
function collect(stream, cap, onOver) {
  const chunks = [];
  let size = 0;
  let over = false;
  stream.on("data", (chunk) => {
    if (over) return;
    size += chunk.length;
    if (size > cap) {
      over = true;
      onOver();
      return;
    }
    chunks.push(chunk);
  });
  return {
    get over() {
      return over;
    },
    text: () => Buffer.concat(chunks).toString("utf8"),
  };
}

/**
 * Run ONE `node --test` invocation of a workspace run: its streams collected
 * up to `cap` bytes, the whole process group ended the moment the cap is
 * crossed (the result does not wait for `close`, which a killed group's
 * pipes may delay — 153 phase 19 attempt 3). Resolves with the folded
 * {status, stdout, stderr, signal} of that invocation.
 */
function runOneCommand(root, workspace, cap, onCommandOnce, file, args) {
  return new Promise((resolve) => {
    const cwd = join(root, workspace);
    if (onCommandOnce !== undefined) onCommandOnce({ file, args, cwd });
    // The child leads its own process group, so the kill below reaches the
    // grandchildren of the tests/isolate.ts prefix (unshare forks one), which
    // hold the pipes open: killing only the direct child would leave `close`
    // unresolved while a runaway grandchild keeps writing.
    const child = spawn(file, args, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: envForWorkspaceRun(),
      detached: true,
    });
    let ended = false;
    const endAtCap = () => {
      if (ended) return;
      ended = true;
      if (child.pid !== undefined) {
        try {
          process.kill(-child.pid, "SIGKILL");
        } catch {
          try {
            child.kill("SIGKILL");
          } catch {
            // already gone
          }
        }
      }
      resolve({
        status: 1,
        stdout: stdout.text(),
        stderr: `output exceeded ${cap} bytes\n`,
        signal: "SIGKILL",
      });
    };
    const stdout = collect(child.stdout, cap, endAtCap);
    const stderr = collect(child.stderr, cap, endAtCap);
    child.on("close", (code, signal) => {
      if (ended) return;
      ended = true;
      const over = stdout.over || stderr.over;
      resolve({
        status: over ? 1 : code === null ? (signal === null ? 1 : null) : code,
        stdout: stdout.text(),
        stderr: over ? `output exceeded ${cap} bytes\n` : stderr.text(),
        signal,
      });
    });
  });
}

/**
 * Run one workspace: every argument list `commandOf` built for it — the
 * workspace's other files first, then its `ALONE_FILES` lane one at a time —
 * with cwd the workspace, standard input ignored, each stream collected up to
 * `cap` bytes; beyond the cap that invocation is ended and the run resolves
 * with a non-zero status. The standard outputs of the invocations are
 * concatenated in order, so the reported `not ok` lines of a workspace with
 * an alone lane still fold into ONE reported line. The status is the first
 * non-zero status among the invocations, and null only where every
 * invocation ended without a status. Resolves with
 * {workspace, files, status, stdout, stderr}.
 */
async function runOneWithCap(root, workspace, files, cap, onCommand) {
  const { file, args, more } = commandOf(root, workspace, files);
  const commands = [{ file, args }, ...more];
  let onCommandOnce = onCommand;
  let status = null;
  let stdoutText = "";
  let stderrText = "";
  for (const one of commands) {
    const result = await runOneCommand(root, workspace, cap, onCommandOnce, one.file, one.args);
    onCommandOnce = undefined;
    if (result.status !== 0 && result.status !== null) status = result.status;
    else if (status === null) status = result.status;
    stdoutText += result.stdout;
    stderrText += result.stderr;
    // Over the cap the invocation was already ended: the run stops there.
    if (/output exceeded/.test(result.stderr)) break;
  }
  return { workspace, files: files.length, status, stdout: stdoutText, stderr: stderrText };
}

/**
 * The environment of a workspace run: the caller's environment without
 * NODE_TEST_CONTEXT, so a workspace's own `node --test` tree reports on its
 * own standard output instead of an enclosing test runner's channel.
 */
function envForWorkspaceRun() {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  return env;
}

/**
 * Run one workspace with an explicit output cap (runOne uses OUTPUT_CAP_BYTES).
 * Exported so the cap path is testable without a 1 GiB stream.
 */
export function runOneCapped(root, workspace, files, cap, onCommand) {
  return runOneWithCap(root, workspace, files, cap, onCommand);
}

/**
 * Run one workspace asynchronously: `commandOf`'s command, cwd the workspace,
 * standard input ignored, each stream collected up to OUTPUT_CAP_BYTES bytes;
 * beyond the cap the child is ended and the run resolves with a non-zero
 * status. Resolves with {workspace, files, status, stdout, stderr}.
 */
export function runOne(root, workspace, files, onCommand) {
  return runOneWithCap(root, workspace, files, OUTPUT_CAP_BYTES, onCommand);
}

/**
 * A pool over `items` in order: at most `parallel` calls of `runOne(item)` run
 * at a time, and the resolved results come back in the order of `items`.
 */
export async function runWorkspaces(items, runOneItem, parallel) {
  const degree = Math.max(1, Number(parallel) || 1);
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await runOneItem(items[index]);
    }
  }
  const workers = [];
  for (let i = 0; i < Math.min(degree, items.length); i += 1) workers.push(worker());
  await Promise.all(workers);
  return results;
}

/**
 * The lines the serial loop prints for a workspace —
 * `<workspace>: <n> files, exit <status>` and its `not ok` lines — and, when
 * `parallel` is above 1, the workspace's standard error after them.
 */
export function blockOf(result, parallel) {
  const lines = [`${result.workspace}: ${result.files} files, exit ${String(result.status)}`];
  for (const line of String(result.stdout).split("\n")) {
    if (/^not ok/.test(line)) lines.push(`  ${line}`);
  }
  if (parallel > 1 && result.stderr !== "") {
    for (const line of String(result.stderr).split("\n")) {
      if (line !== "") lines.push(line);
    }
  }
  return lines;
}
