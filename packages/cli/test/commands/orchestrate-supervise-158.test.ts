/**
 * Feature 158, T032 — the supervision of the composed verb is proved
 * (F158-FR-013, F158-FR-014).
 *
 * A stub control root holds a launch record, a supervision record, a run
 * directory with a `state.json` and a `pipeline.log` — exactly the files
 * `digestLineOfThePipeline` reads. `superviseStep` is pinned over the seams:
 * a wait stub that honors `--until-change`/`--cursor`, observes the state
 * file and prints ONE status line per change (the wait handler's own job),
 * and a sleep that resolves at once. The environment is scrubbed of
 * `SPECSTRIDE_*` and `XDG_*` and `HOME` is redirected, as
 * `orchestrate-launch-158.test.ts` does; the control plane comes from the
 * scratch root alone, never from the machine.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";

import { superviseStep, type OrchestrateWait } from "../../src/commands/orchestrate.ts";
import { controlPathOf, type ControlPlace } from "../../src/status/state-readers.ts";
import type { RouteIo } from "../../src/router/route.ts";
import { EXIT_MAP } from "../../../pipeline/src/supervisor/verbs.ts";

/* ------------------------------------------------------------------ *
 * The harness.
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
async function withHome<T>(body: () => Promise<T>): Promise<T> {
  const home = mkdtempSync(join(tmpdir(), "specstride-158-sup-home-"));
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
    return await body();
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

/** One stub control root: launch record, supervision record, run directory. */
type Stub = {
  readonly place: ControlPlace;
  readonly repo: string;
  readonly controlRoot: string;
  /** The path of the run's `state.json`. */
  readonly statePath: string;
  /** The bytes of a file, read back for the unchanged-records assertions. */
  read(path: string): string;
  /** Writes the run's state, simulating one transition of the pipeline. */
  setState(state: string): void;
};

function stubRoot(digestState: string): Stub {
  const base = mkdtempSync(join(tmpdir(), "specstride-158-sup-"));
  const controlRoot = join(base, "control");
  const repo = join(base, "repo");
  mkdirSync(repo, { recursive: true });
  const place: ControlPlace = { controlRoot, workspaceRealPath: repo };
  const launchId = "launch-158-sup";
  const launchRecord = controlPathOf(place, "launch:<launchId>:record", { "<launchId>": launchId });
  mkdirSync(dirname(launchRecord), { recursive: true });
  writeFileSync(launchRecord, `${JSON.stringify({ createdAt: "2026-01-01T00:00:00Z" })}\n`);
  const runDir = join(base, "run");
  mkdirSync(runDir, { recursive: true });
  const supervision = controlPathOf(place, "launch:<launchId>:supervision", {
    "<launchId>": launchId,
  });
  writeFileSync(
    supervision,
    `${JSON.stringify({ runDir, launchLog: join(runDir, "pipeline.log") })}\n`,
  );
  const statePath = join(runDir, "state.json");
  writeFileSync(statePath, `${JSON.stringify({ state: "preflight" })}\n`);
  writeFileSync(join(runDir, "pipeline.log"), `[DIGEST] pipeline=demo state=${digestState}\n`);
  return {
    place,
    repo,
    controlRoot,
    statePath,
    read: (path) => readFileSync(path, "utf8"),
    setState: (state) => writeFileSync(statePath, `${JSON.stringify({ state })}\n`),
  };
}

/**
 * A wait stub with the shape of `runWait`: it honors `--until-change` and
 * `--cursor`, prints ONE status line per change of the state file (never two
 * for one change), and — after observing — applies the next scripted
 * transition. Every status line it printed is recorded for the assertions.
 */
function scriptedWait(stub: Stub, script: readonly string[]): {
  wait: OrchestrateWait;
  changes: string[];
} {
  const changes: string[] = [];
  let seen: string | null = null;
  let at = 0;
  const wait: OrchestrateWait = (argv, options) => {
    assert.ok(argv.includes("--until-change"), "the supervision waits until change");
    const current = JSON.parse(stub.read(stub.statePath)) as { state: string };
    if (current.state !== seen) {
      options.write(`status state=${current.state}\n`);
      changes.push(current.state);
      seen = current.state;
    }
    if (at < script.length) stub.setState(script[at]);
    at += 1;
    return { token: `0.${at}.deadbeef` };
  };
  return { wait, changes };
}

/** Runs `superviseStep` over the stub with an instant sleep. */
async function supervise(
  stub: Stub,
  wait: OrchestrateWait,
): Promise<{ code: number } & Streams> {
  const { io, streams } = ioOf();
  const code = await superviseStep({
    io,
    controlRoot: stub.controlRoot,
    repo: stub.repo,
    wait,
    sleep: async () => {},
  });
  return { code, ...streams };
}

/* ------------------------------------------------------------------ *
 * PT-158-029 to PT-158-033.
 * ------------------------------------------------------------------ */

test("PT-158-029: one status line per change, the digest verbatim, exit 0", async () => {
  await withHome(async () => {
    const stub = stubRoot("completed");
    const { wait, changes } = scriptedWait(stub, ["running", "completed"]);
    const answer = await supervise(stub, wait);
    assert.equal(answer.code, EXIT_MAP.completed, `exit ${String(answer.code)}: ${answer.err}`);
    assert.deepEqual(changes, ["preflight", "running"], "one line per change, never two");
    const digest = "[DIGEST] pipeline=demo state=completed\n";
    assert.equal(answer.out.split(digest).length - 1, 1, "the digest is printed once");
    assert.ok(answer.out.includes(digest), "the digest is verbatim");
    assert.equal(answer.out.match(/status state=/g)?.length, 2, "no extra status lines");
  });
});

test("PT-158-030: failed exits 22 and prints the digest once", async () => {
  await withHome(async () => {
    const stub = stubRoot("failed");
    const { wait, changes } = scriptedWait(stub, ["failed"]);
    const answer = await supervise(stub, wait);
    assert.equal(answer.code, EXIT_MAP.failed, `exit ${String(answer.code)}: ${answer.err}`);
    assert.deepEqual(changes, ["preflight"]);
    assert.equal(answer.out.match(/\[DIGEST\]/g)?.length, 1, "the digest is printed once");
  });
});

test("PT-158-031: SIGINT during a poll exits 130 and leaves the records unchanged", async () => {
  await withHome(async () => {
    const stub = stubRoot("completed");
    // The lock layout of the runtime root (`runtime/src/lock/paths.ts`):
    // `<controlRoot>/lock/` with `owner.json` and `lease.json`; spelled
    // locally so this test reaches no other package's sources.
    const lockDirectory = join(stub.controlRoot, "lock");
    const ownerRecordFile = join(lockDirectory, "owner.json");
    const leaseFile = join(lockDirectory, "lease.json");
    mkdirSync(lockDirectory, { recursive: true });
    writeFileSync(ownerRecordFile, `${JSON.stringify({ owner: "orchestrator" })}\n`);
    writeFileSync(leaseFile, `${JSON.stringify({ token: "lease-158" })}\n`);
    const before = {
      supervision: stub.read(
        controlPathOf(stub.place, "launch:<launchId>:supervision", {
          "<launchId>": "launch-158-sup",
        }),
      ),
      owner: stub.read(ownerRecordFile),
      lease: stub.read(leaseFile),
    };
    // A wait that is interrupted mid-poll: the handler the step installed is
    // dispatched while the call is active, the call returns, and the step
    // ends with 130 on its very next look.
    const listenersBefore = process.listenerCount("SIGINT");
    const wait: OrchestrateWait = (_argv, _options) => {
      for (const listener of process.listeners("SIGINT")) listener();
      return { token: "0.1.deadbeef" };
    };
    const answer = await supervise(stub, wait);
    assert.equal(answer.code, EXIT_MAP.interrupted, `exit ${String(answer.code)}`);
    assert.equal(
      answer.err.match(/\[SPECSTRIDE-REFUSE\] action=supervise reason=interrupted\n/g)?.length,
      1,
      "the refusal line is printed exactly once",
    );
    assert.equal(answer.out, "", "nothing is printed to the standard output");
    assert.equal(
      stub.read(
        controlPathOf(stub.place, "launch:<launchId>:supervision", {
          "<launchId>": "launch-158-sup",
        }),
      ),
      before.supervision,
      "the supervision record is unchanged",
    );
    assert.equal(stub.read(ownerRecordFile), before.owner, "the owner record is unchanged");
    assert.equal(stub.read(leaseFile), before.lease, "the lease record is unchanged");
    // The listener is gone once the step ended: no leak between tests.
    assert.equal(process.listenerCount("SIGINT"), listenersBefore, "no SIGINT listener leaks");
  });
});

test("PT-158-032: stopped exits 2 and prints the digest once", async () => {
  await withHome(async () => {
    const stub = stubRoot("stopped");
    const { wait } = scriptedWait(stub, ["stopped"]);
    const answer = await supervise(stub, wait);
    assert.equal(answer.code, EXIT_MAP.stopped, `exit ${String(answer.code)}: ${answer.err}`);
    assert.equal(answer.out.match(/\[DIGEST\]/g)?.length, 1, "the digest is printed once");
    assert.ok(answer.out.includes("[DIGEST] pipeline=demo state=stopped\n"));
  });
});

test("PT-158-033: the exit map — lock-conflict 24, expired 5, unknown-terminal 3, other 1", async () => {
  await withHome(async () => {
    // lock-conflict: the digest names the state, the map answers 24. The run
    // directory itself ends at a terminal state (the digest is only read for
    // one), and the map answers for the state the DIGEST names.
    const conflict = stubRoot("lock-conflict");
    const conflictWait = scriptedWait(conflict, ["completed"]);
    const conflicted = await supervise(conflict, conflictWait.wait);
    assert.equal(conflicted.code, 24, `lock-conflict: ${String(conflicted.code)}`);
    assert.equal(conflicted.out.match(/\[DIGEST\]/g)?.length, 1);

    // unknown-terminal: 3, by the same shape.
    const unknown = stubRoot("unknown-terminal");
    const unknownWait = scriptedWait(unknown, ["completed"]);
    const unknownAnswer = await supervise(unknown, unknownWait.wait);
    assert.equal(unknownAnswer.code, 3, `unknown-terminal: ${String(unknownAnswer.code)}`);

    // other: a digest whose state the map does not hold answers 1.
    const other = stubRoot("banana");
    const otherWait = scriptedWait(other, ["completed"]);
    const otherAnswer = await supervise(other, otherWait.wait);
    assert.equal(otherAnswer.code, 1, `other: ${String(otherAnswer.code)}`);
    assert.ok(otherAnswer.out.includes("[DIGEST] pipeline=demo state=banana\n"));

    // supervision-expired: a valid, tiny wall clock ends the loop before any
    // digest; the step answers 5 and prints nothing of its own.
    const expired = stubRoot("completed");
    writeFileSync(
      join(expired.repo, "specstride.yaml"),
      "schema: 1\nsupervise:\n  wallClockSec: 1\n",
    );
    const { io, streams } = ioOf();
    let polls = 0;
    const code = await superviseStep({
      io,
      controlRoot: expired.controlRoot,
      repo: expired.repo,
      wait: (_argv, _options) => {
        polls += 1;
        return { token: `0.${polls}.deadbeef` };
      },
      sleep: () => new Promise<void>((resolve) => setTimeout(resolve, 1_200)),
    });
    assert.equal(code, EXIT_MAP["supervision-expired"], `expired: ${String(code)}`);
    assert.equal(streams.out, "", "no digest, no extra line: the absence stands alone");
    assert.ok(polls >= 1, "the loop polled before the deadline");
  });
});
