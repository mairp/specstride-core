/**
 * Feature 156, T009 — `reverse --detach` through the feature-122 handshake and
 * the detached engine runtime root (`runtime-root/engine-main.ts`; F156-FR-016,
 * F156-FR-017, F108-FR-009, F108-FR-010).
 */
import assert from "node:assert/strict";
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

import { validate } from "@specstride/contracts/records/compile";
import {
  inProcessInventoryCall,
  reverseCommand,
  type ProductEntry,
} from "../../src/commands/reverse.ts";
import { digestLineOfThePipeline } from "../../src/status/state-readers.ts";
import type { RouteIo } from "../../src/router/route.ts";

function ioOf(): { io: RouteIo; out: () => string; err: () => string } {
  let stdout = "";
  let stderr = "";
  return {
    io: {
      out: (text) => {
        stdout += text;
      },
      err: (text) => {
        stderr += text;
      },
    },
    out: () => stdout,
    err: () => stderr,
  };
}

function sourceTree(): string {
  const dir = mkdtempSync(join(tmpdir(), "specstride-156-detach-src-"));
  mkdirSync(join(dir, "src"));
  writeFileSync(join(dir, "README.md"), "# detach demo\n");
  writeFileSync(join(dir, "src", "main.py"), "print('ok')\n");
  return dir;
}

async function waitUntil(predicate: () => boolean, timeoutMs = 15_000): Promise<boolean> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (predicate()) return true;
    await new Promise((done) => setTimeout(done, 50));
  }
  return predicate();
}

test("F156-FR-016 — detached handshake exit codes match annex F §F.3", async () => {
  const src = sourceTree();
  const home = mkdtempSync(join(tmpdir(), "specstride-156-detach-home-"));
  try {
    const cases: readonly {
      readonly outcome: "started" | "attached" | "refused";
      readonly refusal?: string;
      readonly expected: number;
    }[] = [
      { outcome: "started", expected: 0 },
      { outcome: "attached", expected: 4 },
      { outcome: "refused", refusal: "lock-conflict", expected: 24 },
      { outcome: "refused", refusal: "lock-unknown", expected: 24 },
      { outcome: "refused", refusal: "detach-unavailable", expected: 4 },
    ];
    for (const [index, entry] of cases.entries()) {
      const { io } = ioOf();
      let seenKind: string | undefined;
      const code = await reverseCommand(
        [src, "--name", `c${String(index)}`, "--detach", "--comment", "check detach"],
        {
          io,
          workdir: src,
          home,
          run: await inProcessInventoryCall(),
          submit: (request) => {
            seenKind = request.kind;
            return {
              outcome: entry.outcome,
              ...(entry.refusal === undefined ? {} : { refusal: entry.refusal }),
            };
          },
        },
      );
      assert.equal(seenKind, "engine");
      assert.equal(code, entry.expected, `case ${entry.outcome}/${entry.refusal ?? "-"}`);
    }
  } finally {
    rmSync(src, { recursive: true, force: true });
    rmSync(home, { recursive: true, force: true });
  }
});

test("F156-FR-016, F156-FR-017 — `reverse --detach` runs through the real handshake and engine runtime root to [DIGEST]", async () => {
  const src = sourceTree();
  const home = mkdtempSync(join(tmpdir(), "specstride-156-detach-home-"));
  const scratch = mkdtempSync(join(tmpdir(), "specstride-156-detach-bin-"));
  const marker = join(scratch, "engine-ran.json");
  const standIn = join(scratch, "specstride");
  writeFileSync(
    standIn,
    [
      "#!/usr/bin/env node",
      "const fs = require('node:fs');",
      `fs.writeFileSync(${JSON.stringify(marker)}, JSON.stringify({ argv: process.argv.slice(2), cwd: process.cwd(), commits: process.env.SPECSTRIDE_GIT_COMMITS }));`,
      "console.log('stub engine finished');",
      "process.exit(0);",
      "",
    ].join("\n"),
  );
  chmodSync(standIn, 0o755);
  const env: NodeJS.ProcessEnv = { ...process.env, HOME: home };
  delete env["SPECSTRIDE_STATE_DIR"];
  delete env["SPECSTRIDE_PROFILE"];
  try {
    const { io, out, err } = ioOf();
    const entry: ProductEntry = { executable: standIn, prefixArgs: [] };
    const code = await reverseCommand(
      [src, "--name", "detached-demo", "--detach", "--comment", "reverse every stage"],
      {
        io,
        workdir: src,
        home,
        env,
        entry,
        run: await inProcessInventoryCall(),
      },
    );
    assert.equal(code, 0, `${out()}\n${err()}`);
    assert.match(out(), /\[SPECSTRIDE-LAUNCH\] run=run-launch-\S+ state=running/);
    assert.match(
      out(),
      /reverse: launched reverse-detached-demo through a run request of kind engine: 5 phase\(s\) of reverse:detached-demo:driver/,
    );

    const controlRoot = join(src, ".specstride");
    const launchesDir = join(controlRoot, "launches");
    const launchIds = readdirSync(launchesDir);
    assert.equal(launchIds.length, 1);
    const launchId = launchIds[0] as string;
    const launchRecord = JSON.parse(
      readFileSync(join(launchesDir, launchId, "launch.json"), "utf8"),
    ) as {
      requestKind: string;
      outcome: string;
      runId: string;
      request: { slug: string; argv: string[]; comment: string; commentHash: string };
    };
    assert.equal(launchRecord.requestKind, "engine");
    assert.equal(launchRecord.outcome, "started");
    assert.equal(launchRecord.request.slug, "reverse-detached-demo");
    assert.equal(launchRecord.request.comment, "reverse every stage");
    assert.match(launchRecord.request.commentHash, /^[0-9a-f]{64}$/);

    // Wait for the detached runtime root to finish and write its digest + terminal record.
    const place = { controlRoot, workspaceRealPath: src };
    const settled = await waitUntil(() => digestLineOfThePipeline(place) !== null, 15_000);
    assert.ok(settled, "the detached engine root settled and wrote [DIGEST]");

    const digest = digestLineOfThePipeline(place);
    assert.ok(digest !== null);
    assert.match(digest, /^\[DIGEST\] /);
    assert.match(digest, /exit=0/);

    assert.ok(existsSync(marker), "the detached engine child executed");
    const ran = JSON.parse(readFileSync(marker, "utf8")) as {
      argv: string[];
      cwd: string;
      commits: string | undefined;
    };
    assert.equal(ran.cwd, src);
    assert.equal(ran.commits, "off");
    assert.ok(ran.argv.includes("--spec-format"));
    assert.ok(ran.argv.includes("native"));

    const terminalPath = join(
      controlRoot,
      "features",
      "reverse-detached-demo",
      "runs",
      launchRecord.runId,
      "engine.terminal.json",
    );
    assert.ok(existsSync(terminalPath), "terminal record written");
    const terminal = JSON.parse(readFileSync(terminalPath, "utf8")) as unknown;
    assert.equal(
      validate("specstride.terminal/1", terminal).ok,
      true,
      "terminal record satisfies specstride.terminal/1",
    );

    // Lock released after completion (no stale lock directory remains).
    const lockReleased = await waitUntil(
      () => !existsSync(join(controlRoot, "lock", "owner.json")),
      5_000,
    );
    assert.ok(lockReleased, "the workspace lock was released after the detached run ended");
  } finally {
    rmSync(src, { recursive: true, force: true });
    rmSync(home, { recursive: true, force: true });
    rmSync(scratch, { recursive: true, force: true });
  }
});
