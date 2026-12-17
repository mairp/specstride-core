/**
 * Feature 158, T036 — `supervise hold` and `supervise release`, routed and
 * carried (F158-FR-016, CQ-158-03 B).
 *
 * Pinned over the REAL front door (`route`), with the environment scrubbed of
 * `SPECSTRIDE_*` and `XDG_*` and `HOME` redirected, as
 * `reverse-mount-156.test.ts` does. No test here calls a model. The live run
 * the verbs must see is planted in the engine's own record
 * (`<controlRoot>/procs.json`, F118) — the record
 * `theLiveRunOfTheEngineRecords` reads.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { route, type RouteIo } from "../../src/router/route.ts";
import { workspaceIdOfWorkspace } from "../../src/engine/workspace-control-root.ts";

/* ------------------------------------------------------------------ *
 * The harness: a scrubbed environment, a scratch home, a workspace.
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
  const home = mkdtempSync(join(tmpdir(), "specstride-158-hold-home-"));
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

/** A workspace directory with `.specstride/`, as the control plane expects. */
function workspace(): string {
  const dir = mkdtempSync(join(tmpdir(), "specstride-158-hold-ws-"));
  mkdirSync(join(dir, ".specstride"), { recursive: true });
  return dir;
}

/** The control root the engine of the workspace writes (`workspace-control-root.ts`). */
function controlRootOf(home: string, workdir: string): string {
  return join(home, ".specstride", "workspaces", workspaceIdOfWorkspace(workdir));
}

/** The path of the inbox request `inbox:hold-relaunch` in that control root. */
function holdRequestPath(home: string, workdir: string): string {
  return join(controlRootOf(home, workdir), "inbox", "hold-relaunch.request");
}

/** Planta a live run in the engine's registry (F118): one entry is a live run. */
function plantLiveRun(home: string, workdir: string): void {
  const controlRoot = controlRootOf(home, workdir);
  mkdirSync(controlRoot, { recursive: true });
  writeFileSync(
    join(controlRoot, "procs.json"),
    JSON.stringify({
      "run:r-158:pass-in-flight": { pid: 4242, startedAt: 1 },
    }) + "\n",
  );
}

/** The parsed request on disk, or `undefined` when none stands. */
function readHoldRequest(
  home: string,
  workdir: string,
): { hold: boolean; reason?: string } | undefined {
  const path = holdRequestPath(home, workdir);
  if (!existsSync(path)) return undefined;
  return JSON.parse(readFileSync(path, "utf8")) as { hold: boolean; reason?: string };
}

/** One `route` call over the workspace, streams captured. */
async function drive(
  workdir: string,
  argv: readonly string[],
): Promise<{ exit: number; streams: Streams }> {
  const { io, streams } = ioOf();
  const exit = await route([...argv], { io, cwd: workdir });
  return { exit, streams };
}

/* ------------------------------------------------------------------ *
 * PT-158-040 — the route, the write, the sub-verb that stays unrouted.
 * ------------------------------------------------------------------ */
test("PT-158-040: supervise hold and release write the request over the route; watch stays unknown", async () => {
  await withHome(async (home) => {
    const ws = workspace();
    plantLiveRun(home, ws);
    try {
      // `hold` — the request with hold=true, exit 0, one product line.
      const held = await drive(ws, ["supervise", "hold"]);
      assert.equal(held.exit, 0, held.streams.err);
      assert.match(held.streams.out, /\[SPECSTRIDE-SUPERVISE-HOLD\] hold=true/);
      assert.deepEqual(readHoldRequest(home, ws), { hold: true });

      // `release` — the request overwritten with hold=false, exit 0.
      const released = await drive(ws, ["supervise", "release"]);
      assert.equal(released.exit, 0, released.streams.err);
      assert.match(released.streams.out, /\[SPECSTRIDE-SUPERVISE-HOLD\] hold=false/);
      assert.deepEqual(readHoldRequest(home, ws), { hold: false });

      // `--reason` reaches the request.
      const reasoned = await drive(ws, ["supervise", "hold", "--reason", "freezing the tree"]);
      assert.equal(reasoned.exit, 0, reasoned.streams.err);
      assert.deepEqual(readHoldRequest(home, ws), { hold: true, reason: "freezing the tree" });

      // No other sub-verb is routed: the front door's unknown-verb answer.
      const watch = await drive(ws, ["supervise", "watch"]);
      assert.equal(watch.exit, 1);
      assert.match(watch.streams.err, /unknown subcommand 'supervise'/);
      assert.equal(existsSync(join(controlRootOf(home, ws), "inbox", "watch")), false);
    } finally {
      rmSync(ws, { recursive: true, force: true });
    }
  });
});

/* ------------------------------------------------------------------ *
 * PT-158-041 — the refusal: `relaunch.owner: supervise`, or no live run.
 * ------------------------------------------------------------------ */
test("PT-158-041: the verb refuses no-live-run under owner supervise and without a live run", async () => {
  await withHome(async (home) => {
    const ws = workspace();
    plantLiveRun(home, ws);
    try {
      // Under `relaunch.owner: supervise` the request has no effect.
      writeFileSync(
        join(ws, "specstride.yaml"),
        ["schema: specstride.config/1", "relaunch:", "  owner: supervise", ""].join("\n"),
      );
      const supervised = await drive(ws, ["supervise", "hold"]);
      assert.equal(supervised.exit, 4, supervised.streams.out);
      assert.match(supervised.streams.out, /action=hold reason=no-live-run/);
      assert.equal(readHoldRequest(home, ws), undefined);

      // Without a live run there is nothing to hold, even with owner root.
      rmSync(join(controlRootOf(home, ws), "procs.json"));
      rmSync(join(ws, "specstride.yaml"));
      const noRun = await drive(ws, ["supervise", "release"]);
      assert.equal(noRun.exit, 4, noRun.streams.out);
      assert.match(noRun.streams.out, /action=release reason=no-live-run/);
      assert.equal(readHoldRequest(home, ws), undefined);
    } finally {
      rmSync(ws, { recursive: true, force: true });
    }
  });
});
