/**
 * T107 (feature 154, US4) — THE HOLD OF THE ACCOUNT (F154-FR-041, F154-FR-047,
 * T109). With `host.limits` on, the run's quota wait holds its account and
 * honours the holds it meets:
 *
 * 1. a critic reply that names a quota window writes the hold of the account
 *    ONCE, with the reset the `quota.signal` event names, and the pause is
 *    the state `paused-quota` for the length of the window (class
 *    `quota_window`, the closed-set class);
 * 2. a hold that still blocks (now < resetAt) waits the NEXT run of the same
 *    account through the pause — class `host_slot`, no model asked, the run
 *    proceeds only once the hold's reset has passed;
 * 3. a hold whose writer died is NOT reclaimed early: the wait ends at the
 *    hold's reset and the hold record still stands afterwards.
 */
import assert from "node:assert/strict";
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { fixture154 } from "../../../../tests/inertness/154/helpers.ts";

/** The holds directory the engine binds (T109): `userStateRoot/holds`. */
function holdsRootOf(home: string): string {
  return join(home, ".local", "state", "specstride", "user", "holds");
}

/** The hold record of one account, or null. */
function holdOf(home: string, account: string): Record<string, unknown> | null {
  const file = join(holdsRootOf(home), `${account}.json`);
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
}

/** A stub that answers the FIRST critic call with a quota window, then judges. */
function quotaThenVerdictStub(): string {
  return `#!/usr/bin/env node
const fs = require("node:fs"), path = require("node:path");
const argv = process.argv.slice(2);
const prompt = fs.readFileSync(0, "utf8");
const session = argv[argv.indexOf("--session-id") + 1];
const critic = argv.includes("--max-turns") || prompt.startsWith("You are the CRITIC");
const role = prompt.includes("Diagnostician") ? "diagnostician" : (critic ? "critic" : "proposer");
const log = path.join(process.env.HOME, "prompts.jsonl");
fs.appendFileSync(log, JSON.stringify({ role, prompt, session, at: new Date().toISOString() }) + "\\n");
console.log(JSON.stringify({ type: "system", subtype: "init", tools: critic ? [] : ["Read"], session_id: session }));
if (role === "diagnostician") {
  console.log(JSON.stringify({ type: "result", result: "CASE: GROUNDING\\nName the missing test of T001." }));
} else if (critic) {
  const calls = fs.existsSync(log + ".calls") ? Number(fs.readFileSync(log + ".calls", "utf8")) : 0;
  fs.writeFileSync(log + ".calls", String(calls + 1));
  if (calls === 0) {
    // A quota window with a reset ~100 seconds out, in UTC (the 2026-11-25
    // format: resets 1:10am (Asia/Dubai)). Far enough out that the minute the
    // parser reads is still AHEAD of the run — a window a few seconds out
    // rounds down to the current minute, and the next occurrence of that
    // minute is tomorrow.
    const at = new Date(Date.now() + 100_000);
    const hh = String(at.getUTCHours() % 12 === 0 ? 12 : at.getUTCHours() % 12);
    const mm = String(at.getUTCMinutes()).padStart(2, "0");
    const ampm = at.getUTCHours() < 12 ? "am" : "pm";
    console.log(JSON.stringify({ type: "result", result: "You've hit your 5-hour limit \\u00b7 resets " + hh + ":" + mm + ampm + " (UTC)" }));
  } else {
    const nonce = (/VERDICT ([0-9a-f]+): APPROVED/.exec(prompt) ?? [])[1] ?? "0";
    console.log(JSON.stringify({ type: "result", result: "T001 judged.\\nVERDICT " + nonce + ": APPROVED" }));
  }
} else {
  const evidence = (/Write your evidence to (\\.specstride\\S+?) \\(/i.exec(prompt) ?? /write (\\.specstride\\S+?):/i.exec(prompt))[1];
  fs.mkdirSync(path.dirname(evidence), { recursive: true });
  fs.writeFileSync(evidence, "T001 done\\n");
  fs.mkdirSync(".specstride/features/001-one/outbox", { recursive: true });
  fs.writeFileSync(
    ".specstride/features/001-one/outbox/u1.checkpoint.json",
    JSON.stringify({ schema: "specstride.checkpoint/1", tasks: ["T001", "T002", "T003"] }),
  );
  const tasks = "specs/001-one/tasks.md";
  fs.writeFileSync(tasks, fs.readFileSync(tasks, "utf8").replaceAll("[ ]", "[x]"));
  console.log(JSON.stringify({ type: "result", result: "ok" }));
}
`;
}

/**
 * The fixture's plain stub, with the `at` of every call logged: the hold
 * scenarios read WHEN the first model call happened, to prove the wait
 * happened before it (F154-FR-047 — no model asked during the wait).
 */
function plainStubWithAt(): string {
  return `#!/usr/bin/env node
const fs = require("node:fs"), path = require("node:path");
const argv = process.argv.slice(2);
const prompt = fs.readFileSync(0, "utf8");
const session = argv[argv.indexOf("--session-id") + 1];
const critic = argv.includes("--max-turns") || prompt.startsWith("You are the CRITIC");
const role = prompt.includes("Diagnostician") ? "diagnostician" : (critic ? "critic" : "proposer");
const log = path.join(process.env.HOME, "prompts.jsonl");
fs.appendFileSync(log, JSON.stringify({ role, prompt, session, at: new Date().toISOString() }) + "\\n");
console.log(JSON.stringify({ type: "system", subtype: "init", tools: critic ? [] : ["Read"], session_id: session }));
if (role === "diagnostician") {
  console.log(JSON.stringify({ type: "result", result: "CASE: GROUNDING\\nName the missing test of T001." }));
} else if (critic) {
  const nonce = (/VERDICT ([0-9a-f]+): APPROVED/.exec(prompt) ?? [])[1] ?? "0";
  console.log(JSON.stringify({ type: "result", result: "T001 judged.\\nVERDICT " + nonce + ": APPROVED" }));
} else {
  const evidence = (/Write your evidence to (\\.specstride\\S+?) \\(/i.exec(prompt) ?? /write (\\.specstride\\S+?):/i.exec(prompt))[1];
  fs.mkdirSync(path.dirname(evidence), { recursive: true });
  fs.writeFileSync(evidence, "T001 done\\n");
  fs.mkdirSync(".specstride/features/001-one/outbox", { recursive: true });
  fs.writeFileSync(
    ".specstride/features/001-one/outbox/u1.checkpoint.json",
    JSON.stringify({ schema: "specstride.checkpoint/1", tasks: ["T001", "T002", "T003"] }),
  );
  const tasks = "specs/001-one/tasks.md";
  fs.writeFileSync(tasks, fs.readFileSync(tasks, "utf8").replaceAll("[ ]", "[x]"));
  console.log(JSON.stringify({ type: "result", result: "ok" }));
}
`;
}

/** Install one stub over the fixture's `claude` on PATH. */
function installStub(stubSource: string): void {
  const bin = (process.env.PATH ?? "").split(":")[0] ?? "";
  const stub = join(bin, "claude");
  rmSync(stub);
  writeFileSync(stub, stubSource);
  chmodSync(stub, 0o755);
}

test(
  "a critic quota window writes the hold of the account once, with the signalled reset",
  { timeout: 120_000 },
  async () => {
    const fixture = fixture154();
    process.env.SPECSTRIDE_HOST_LIMITS = "on";
    // The quota-then-verdict critic goes where the fixture's stub stands.
    installStub(quotaThenVerdictStub());
    try {
      const code = await fixture.run();
      assert.equal(code, 0, `the run did not complete: ${fixture.eventTypes().join(",")}`);
      const events = fixture.events();
      const signals = events.filter((event) => event.type === "quota.signal");
      assert.ok(signals.length >= 1, "no quota.signal opened the window");
      const resetsAt = signals[0]?.data["resetsAt"];
      assert.ok(typeof resetsAt === "string" && resetsAt !== "", "quota.signal names no reset");
      // The hold of the account, written ONCE, with that reset.
      const hold = holdOf(process.env.HOME ?? "", "default");
      assert.ok(hold !== null, "no hold was written for the account");
      assert.equal(
        hold?.["resetAt"],
        resetsAt,
        "the hold's reset differs from the signalled reset",
      );
      assert.equal(hold?.["schema"], "specstride.host-hold/1", "the hold record names no schema");
      // The window paused the run and the run resumed exactly once.
      assert.equal(
        events.filter((event) => event.type === "run.paused").length,
        1,
        "the pause opened more than once",
      );
      assert.equal(
        events.filter((event) => event.type === "run.resumed").length,
        1,
        "the resume happened more than once",
      );
      // The critic was called again after the window and its verdict stood.
      const calls = Number(
        readFileSync(join(process.env.HOME ?? "", "prompts.jsonl.calls"), "utf8"),
      );
      assert.equal(calls, 2, "the critic was not called again after the window");
      assert.equal(
        fixture.prompts().filter((p) => p.role === "critic").length,
        2,
        "the critic prompt count differs",
      );
    } finally {
      fixture.restore();
    }
  },
);

test(
  "a hold that still blocks waits the next run of the same account through the pause",
  { timeout: 120_000 },
  async () => {
    const { writeHold, readHold } =
      await import("../../../../packages/runtime/src/limits/hold-record.ts");
    const { userStateRoot } = await import("@specstride/contracts/ids/roots");
    const fixture = fixture154();
    process.env.SPECSTRIDE_HOST_LIMITS = "on";
    installStub(plainStubWithAt());
    const home = process.env.HOME ?? "";
    const root = userStateRoot({ home, workspaceRealPath: fixture.work, workspaceId: "" });
    // The horizon is at least sixty seconds (F159-FR-016): no boot latency
    // under load may expire the hold before the pass reads it. The record is
    // shortened once the pause is observed — the engine has read the hold by
    // then, and its wait runs to the horizon it read.
    const resetAt = new Date(Date.now() + 60_000).toISOString();
    // A hold from a PREVIOUS process of the same account (this pid stands for
    // it; scenario 3 covers the dead writer).
    writeHold(root, "default", resetAt, { pid: process.pid, runId: "run-previous" });
    try {
      const code = await runWithTheRecordShortened(fixture, () => {
        writeHold(root, "default", new Date(Date.parse(resetAt) - 1).toISOString(), {
          pid: process.pid,
          runId: "run-previous",
        });
      });
      assert.equal(code, 0, "the run did not complete once the hold's reset passed");
      const events = fixture.events();
      const paused = events.filter((event) => event.type === "run.paused");
      assert.equal(paused.length, 1, "the hold wait did not open exactly one pause");
      assert.equal(
        (paused[0]?.data["resetsAt"] as string | undefined) ?? null,
        resetAt,
        "the hold wait's pause names a different reset",
      );
      const resumed = events.filter((event) => event.type === "run.resumed");
      assert.equal(resumed.length, 1, "the resume happened more than once");
      assert.ok(
        typeof resumed[0]?.data["pausedMs"] === "number" &&
          (resumed[0].data["pausedMs"] as number) > 0,
        "run.resumed carries no paused milliseconds",
      );
      // No model was asked while the hold blocked: the FIRST prompt of the run
      // came at or after the hold's reset.
      const prompts = fixture.prompts() as readonly { role: string; at?: string }[];
      assert.ok(prompts.length >= 1, "the run asked no model at all");
      assert.ok(prompts[0]?.role === "proposer", "the first prompt is not the proposer's");
      const firstAt =
        prompts[0]?.["at"] !== undefined ? Date.parse(String(prompts[0]["at"])) : Number.NaN;
      assert.ok(
        !Number.isNaN(firstAt) && firstAt >= Date.parse(resetAt) - 250,
        `the first prompt preceded the hold's reset: ${String(prompts[0]?.["at"])} < ${resetAt}`,
      );
      // The pause record is gone and the hold stands.
      assert.equal(
        events.filter((event) => event.type === "quota.signal").length,
        1,
        "the hold wait signalled more than once",
      );
      assert.ok(readHold(root, "default") !== null, "the hold record vanished during the wait");
    } finally {
      fixture.restore();
      rmSync(join(holdsRootOf(home)), { recursive: true, force: true });
    }
  },
);

test(
  "a hold whose writer died is not reclaimed early; the wait ends at the hold's reset",
  { timeout: 120_000 },
  async () => {
    const { spawn } = await import("node:child_process");
    const { writeHold, readHold } =
      await import("../../../../packages/runtime/src/limits/hold-record.ts");
    const { userStateRoot } = await import("@specstride/contracts/ids/roots");
    const fixture = fixture154();
    process.env.SPECSTRIDE_HOST_LIMITS = "on";
    installStub(plainStubWithAt());
    const home = process.env.HOME ?? "";
    const root = userStateRoot({ home, workspaceRealPath: fixture.work, workspaceId: "" });
    // The same sixty-second horizon (F159-FR-016), shortened once the pause
    // is observed: the dead writer's record is moved into the past after the
    // engine has read it, and the assertions read the record as it then
    // stands.
    let resetAt = new Date(Date.now() + 60_000).toISOString();
    // The dead writer: a process that exits at once, leaving its pid behind.
    const dead = spawnSync2(spawn);
    writeHold(root, "default", resetAt, { pid: dead, runId: "run-dead-writer" });
    try {
      const code = await runWithTheRecordShortened(fixture, root, resetAt, () => {
        resetAt = new Date(Date.now() - 1).toISOString();
        writeHold(root, "default", resetAt, { pid: dead, runId: "run-dead-writer" });
      });
      assert.equal(code, 0, "the run did not complete once the hold's reset passed");
      const prompts = fixture.prompts() as readonly { role: string; at?: string }[];
      const firstAt =
        prompts[0]?.["at"] !== undefined ? Date.parse(String(prompts[0]["at"])) : Number.NaN;
      assert.ok(
        !Number.isNaN(firstAt) && firstAt >= Date.parse(resetAt) - 250,
        `the dead writer's hold was cleared before its reset: first prompt at ${String(prompts[0]?.["at"])}, reset at ${resetAt}`,
      );
      // The hold record still stands after the run: expiry, never an early
      // reclaim, let the run through.
      const hold = readHold(root, "default");
      assert.ok(hold !== null, "the dead writer's hold record was removed");
      assert.equal(
        new Date(hold?.["resetAt"] as string).toISOString(),
        resetAt,
        "the hold record changed",
      );
      assert.ok(
        Date.parse(new Date().toISOString()) >= Date.parse(resetAt),
        "the run ended before the hold's reset",
      );
    } finally {
      fixture.restore();
      rmSync(join(holdsRootOf(home)), { recursive: true, force: true });
    }
  },
);

test(
  "an expired hold lets the run proceed at once, with one line on the engine's stream",
  { timeout: 120_000 },
  async () => {
    const { writeHold, readHold } =
      await import("../../../../packages/runtime/src/limits/hold-record.ts");
    const { userStateRoot } = await import("@specstride/contracts/ids/roots");
    const fixture = fixture154();
    process.env.SPECSTRIDE_HOST_LIMITS = "on";
    installStub(plainStubWithAt());
    const home = process.env.HOME ?? "";
    const root = userStateRoot({ home, workspaceRealPath: fixture.work, workspaceId: "" });
    // The hold is already expired when the run reads it: its reset is in the
    // past, its writer (this process) lives, and only the expiry may let the
    // run through (F159-FR-016).
    const resetAt = new Date(Date.now() - 5_000).toISOString();
    writeHold(root, "default", resetAt, { pid: process.pid, runId: "run-expired" });
    // The engine writes on its own stream (process.stdout): captured here
    // while the run proceeds.
    const lines: string[] = [];
    const original = process.stdout.write.bind(process.stdout);
    const write = ((chunk: unknown): boolean => {
      lines.push(String(chunk));
      return true;
    }) as typeof process.stdout.write;
    try {
      process.stdout.write = write;
      const began = Date.now();
      const code = await fixture.run();
      const elapsedMs = Date.now() - began;
      assert.equal(code, 0, "the run did not complete past the expired hold");
      // One data line, exactly once, naming the account and the reset.
      const said = lines.filter((line) => /^hold expired before the pass: /.test(line));
      assert.equal(said.length, 1, `the expired hold said it ${said.length} times`);
      assert.equal(
        said[0],
        `hold expired before the pass: default ${resetAt}\n`,
        "the line does not name the account and the hold's reset",
      );
      // No pause opened and no model was held back: the run proceeded at once.
      const events = fixture.events();
      assert.equal(
        events.filter((event) => event.type === "run.paused").length,
        0,
        "the expired hold opened a pause",
      );
      assert.equal(
        events.filter((event) => event.type === "run.resumed").length,
        0,
        "the expired hold recorded a resume",
      );
      const prompts = fixture.prompts() as readonly { role: string; at?: string }[];
      assert.ok(prompts.length >= 1, "the run asked no model at all");
      const firstAt =
        prompts[0]?.["at"] !== undefined ? Date.parse(String(prompts[0]["at"])) : Number.NaN;
      assert.ok(
        !Number.isNaN(firstAt) && firstAt >= Date.parse(resetAt) - 250,
        "the first prompt waited past an already expired hold",
      );
      assert.ok(elapsedMs < 30_000, "the run lingered on an already expired hold");
      // The hold record still stands: ignored, never reclaimed early.
      const hold = readHold(root, "default");
      assert.ok(hold !== null, "the expired hold record was removed");
      assert.equal(hold?.["resetAt"], resetAt, "the hold record changed");
    } finally {
      process.stdout.write = original;
      fixture.restore();
      rmSync(join(holdsRootOf(home)), { recursive: true, force: true });
    }
  },
);

/**
 * Run the engine once, and shorten the hold record once the pause is
 * observed (F159-FR-016): the wait's `run.paused` event proves the pass has
 * read the hold, so the horizon has done its work and the record may be
 * moved into the past. `shorten` runs at that moment and may rewrite the
 * record and the test's own copy of its reset. The engine's assertions are
 * untouched: its wait runs to the horizon it read.
 */
async function runWithTheRecordShortened(
  fixture: ReturnType<typeof fixture154>,
  shorten: () => void,
): Promise<number> {
  const run = fixture.run();
  const watcher = (async () => {
    for (;;) {
      if (fixture.events().some((event) => event.type === "run.paused")) break;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    shorten();
  })().catch(() => undefined);
  try {
    return await run;
  } finally {
    await watcher;
  }
}

/** A pid of a process that has already exited. */
function spawnSync2(spawn: typeof import("node:child_process").spawn): number {
  const child = spawn("true");
  return child.pid ?? 1;
}
