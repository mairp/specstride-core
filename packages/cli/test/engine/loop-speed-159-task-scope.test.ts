/**
 * Feature 159, T028 and T029 — the task-scope note reaches the two prompts
 * it belongs to (`integrity.taskScope`, rows 66/168, F159-FR-011, F159-FR-012).
 *
 *  - PT-159-013 — where a changed path is named by no task of the phase, the
 *    CRITIC'S prompt carries the instruction block, the paths one per line
 *    under it, BEFORE the change they name; where every changed path is named,
 *    the block is written nowhere (F159-FR-025);
 *  - PT-159-014 — where the critic rejects, the phase feedback the proposer
 *    reads carries the sentence with the out-of-scope paths, after the
 *    rejection block it follows.
 *
 * No paid or external model API is called (F153-FR-060): the proposer and the
 * critic are a stub `claude`; the check is `node -e`.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { runFeature } from "../../src/engine/run-feature.ts";

/** The instruction line of F159-FR-011, byte for byte. */
const CRITIC_INSTRUCTION =
  "A change below is named by no task of this phase: reject it unless a task's done-when requires it";

/** The feedback sentence of F159-FR-012 over one path, byte for byte. */
const proposerSentenceOf = (paths: readonly string[]): string =>
  `no task of this phase names: ${paths.join(", ")}; undo the change, or name the need in the evidence`;

const TASKS = "# Tasks\n\n## Phase 1: One\n\n- [ ] T001 Do it\n";

/**
 * The stub `claude`: a proposer that writes the evidence and ticks the task,
 * a critic whose verdicts are `verdicts` (one per call, the last repeated).
 * Every prompt is appended to `prompts.jsonl` with its role. The stub's own
 * traces (`seen-by-critic.txt`, `critic-calls.txt`) are named by the fixture's
 * committed `.gitignore`, so they never enter the changed-path set the scan
 * compares.
 */
function stub(verdicts: readonly string[]): string {
  return `#!/usr/bin/env node
const fs = require("node:fs"), path = require("node:path");
const argv = process.argv.slice(2);
const prompt = fs.readFileSync(0, "utf8");
const session = argv[argv.indexOf("--session-id") + 1];
const critic = argv.includes("--max-turns") || prompt.startsWith("You are the CRITIC");
fs.appendFileSync("prompts.jsonl", JSON.stringify({ role: critic ? "critic" : "proposer", prompt }) + "\\n");
console.log(JSON.stringify({ type: "system", subtype: "init", tools: [], session_id: session }));
if (critic) {
  const nonce = /VERDICT ([0-9a-f]+): APPROVED/.exec(prompt)[1];
  const n = fs.existsSync("critic-calls.txt") ? Number(fs.readFileSync("critic-calls.txt", "utf8")) : 0;
  fs.writeFileSync("critic-calls.txt", String(n + 1));
  const verdict = ${JSON.stringify(verdicts)}[Math.min(n, ${JSON.stringify(verdicts.length - 1)})];
  console.log(JSON.stringify({ type: "result", result: "T001 judged.\\nVERDICT " + nonce + ": " + verdict }));
} else {
  const evidence = /write (\\.specstride\\S+?):/i.exec(prompt)[1];
  fs.mkdirSync(path.dirname(evidence), { recursive: true });
  fs.writeFileSync(evidence, "T001 done\\n");
  const tasks = "specs/001-one/tasks.md";
  fs.writeFileSync(tasks, fs.readFileSync(tasks, "utf8").replace("[ ]", "[x]"));
  console.log(JSON.stringify({ type: "result", result: "ok" }));
}
`;
}

type Fixture = { readonly work: string; readonly restore: () => void };

/**
 * The fixture: a git workspace with the stub on `PATH` and the environment
 * pinned. `rogue` names an untracked file written BEFORE the run starts, at
 * the workspace root, outside the task-named set — where `rogue` is
 * `undefined` every changed path of the run is named by the phase's own
 * records (the evidence, the ticked task list).
 */
function fixture(verdicts: readonly string[], rogue?: string): Fixture {
  const root = mkdtempSync(join(tmpdir(), "specstride-task-scope-"));
  const bin = join(root, "bin");
  const work = join(root, "work");
  mkdirSync(bin);
  mkdirSync(join(work, "specs", "001-one"), { recursive: true });
  writeFileSync(join(bin, "claude"), stub(verdicts));
  chmodSync(join(bin, "claude"), 0o755);
  writeFileSync(join(work, "specs", "001-one", "tasks.md"), TASKS);
  writeFileSync(
    join(work, "package.json"),
    JSON.stringify({ scripts: { test: 'node -e "process.exit(0)"' } }),
  );
  // The stub's own traces never enter the changed-path set (see the stub).
  writeFileSync(join(work, ".gitignore"), "seen-by-critic.txt\ncritic-calls.txt\n");
  for (const argv of [
    ["init", "-q"],
    ["config", "user.email", "t@t"],
    ["config", "user.name", "t"],
    ["add", "-A"],
    ["commit", "-qm", "init"],
  ]) {
    spawnSync("git", ["-C", work, ...argv]);
  }
  if (rogue !== undefined) writeFileSync(join(work, rogue), "named by no task of the phase\n");
  const before = {
    HOME: process.env.HOME,
    PATH: process.env.PATH,
    PROPOSER: process.env.SPECSTRIDE_PROPOSER,
    CRITIC: process.env.SPECSTRIDE_CRITIC,
    PAUSE: process.env.SPECSTRIDE_PROPOSER_PAUSE_SEC,
    LIMITS: process.env.SPECSTRIDE_LIMITS,
    DIAGNOSTICIAN: process.env.SPECSTRIDE_DIAGNOSTICIAN,
  };
  process.env.HOME = root;
  process.env.PATH = `${bin}:${before.PATH ?? ""}`;
  process.env.SPECSTRIDE_PROPOSER = "claude";
  process.env.SPECSTRIDE_CRITIC = "claude";
  process.env.SPECSTRIDE_PROPOSER_PAUSE_SEC = "0";
  // The engine loop's own count limits hold in the tests: a campaign shell
  // may run with SPECSTRIDE_LIMITS=off, under which a rejection test has no
  // reject limit to reach and loops forever.
  process.env.SPECSTRIDE_LIMITS = "on";
  process.env.SPECSTRIDE_DIAGNOSTICIAN = "off";
  // SPECSTRIDE_PROFILE is not `parity` here: the parity profile holds the
  // key off, and with it nothing of the scan rides anywhere (F159-FR-025).
  delete process.env.SPECSTRIDE_PROFILE;
  return {
    work,
    restore: () => {
      if (before.HOME === undefined) delete process.env.HOME;
      else process.env.HOME = before.HOME;
      process.env.PATH = before.PATH;
      if (before.PROPOSER === undefined) delete process.env.SPECSTRIDE_PROPOSER;
      else process.env.SPECSTRIDE_PROPOSER = before.PROPOSER;
      if (before.CRITIC === undefined) delete process.env.SPECSTRIDE_CRITIC;
      else process.env.SPECSTRIDE_CRITIC = before.CRITIC;
      if (before.PAUSE === undefined) delete process.env.SPECSTRIDE_PROPOSER_PAUSE_SEC;
      else process.env.SPECSTRIDE_PROPOSER_PAUSE_SEC = before.PAUSE;
      if (before.LIMITS === undefined) delete process.env.SPECSTRIDE_LIMITS;
      else process.env.SPECSTRIDE_LIMITS = before.LIMITS;
      if (before.DIAGNOSTICIAN === undefined) delete process.env.SPECSTRIDE_DIAGNOSTICIAN;
      else process.env.SPECSTRIDE_DIAGNOSTICIAN = before.DIAGNOSTICIAN;
      rmSync(root, { recursive: true, force: true });
    },
  };
}

/** Every prompt the stub recorded, as `{ role, prompt }`. */
function promptsOf(work: string): readonly { role: string; prompt: string }[] {
  return readFileSync(join(work, "prompts.jsonl"), "utf8")
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line) as { role: string; prompt: string });
}

test("PT-159-013 the critic prompt names the out-of-scope paths under the instruction, and nothing where every path is named", async () => {
  const g = fixture(["APPROVED"], "rogue.txt");
  try {
    assert.equal(await runFeature({ argv: [], workdir: g.work }), 0);
    const critics = promptsOf(g.work).filter((entry) => entry.role === "critic");
    assert.ok(critics.length >= 1, "the critic was called");
    for (const entry of critics) {
      // The instruction stands, and the path the scan named follows it on
      // its own line, before the change section it belongs to.
      const at = entry.prompt.indexOf(CRITIC_INSTRUCTION);
      assert.ok(at >= 0, "the critic prompt carries the task-scope instruction");
      const block = entry.prompt.slice(
        at,
        entry.prompt.indexOf("# The change in the working tree"),
      );
      assert.equal(
        block,
        `${CRITIC_INSTRUCTION}\nrogue.txt\n\n`,
        `the block is the instruction and the path, byte for byte: ${JSON.stringify(block)}`,
      );
    }
  } finally {
    g.restore();
  }
  // The control case: the same run with no out-of-scope path writes the
  // instruction nowhere (F159-FR-025).
  const clean = fixture(["APPROVED"]);
  try {
    assert.equal(await runFeature({ argv: [], workdir: clean.work }), 0);
    for (const entry of promptsOf(clean.work).filter((one) => one.role === "critic")) {
      assert.ok(
        !entry.prompt.includes(CRITIC_INSTRUCTION),
        "no critic prompt carries the instruction where every changed path is named",
      );
    }
  } finally {
    clean.restore();
  }
});

test("PT-159-014 the feedback of a rejected phase says what no task of the phase names", async () => {
  const g = fixture(["REJECTED", "APPROVED"], "rogue.txt");
  try {
    // Attempt 1 is rejected, attempt 2 approved: the run ends approved, and
    // the attempt-2 proposer prompt carries the rejection feedback of
    // attempt 1 with the sentence.
    assert.equal(await runFeature({ argv: [], workdir: g.work }), 0);
    const rejecteds = promptsOf(g.work).filter(
      (entry) =>
        entry.role === "proposer" && entry.prompt.includes("# The critic rejected attempt 1"),
    );
    assert.ok(rejecteds.length >= 1, "a proposer prompt carries the attempt-1 rejection");
    for (const entry of rejecteds) {
      const sentence = proposerSentenceOf(["rogue.txt"]);
      assert.ok(
        entry.prompt.includes(sentence),
        `the feedback holds the sentence byte for byte:\n${JSON.stringify(entry.prompt)}`,
      );
      // The sentence follows the rejection block it belongs to.
      const atRejection = entry.prompt.indexOf("# The critic rejected attempt 1");
      const atSentence = entry.prompt.indexOf(sentence);
      assert.ok(atSentence > atRejection, "the sentence stands after the rejection block");
    }
  } finally {
    g.restore();
  }
});
