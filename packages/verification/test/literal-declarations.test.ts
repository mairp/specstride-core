/**
 * The literal source of the plan (F105-FR-015) — the declarations a task
 * line carries.
 *
 * A span of one token in back-ticks is an identifier of the prose (a
 * function, an event, a file), never a command line: reading it as a
 * command made one task's own prose disagree with itself, and the plan of
 * the run refused at launch (F153-FR-010) on the feature's own task list.
 * The regression holds that shape; the real forms — a back-ticked command
 * line, a `Command:` line, a fenced block — still declare.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readLiteralSource } from "../src/sources/literal.ts";

function modelOf(
  tasks: readonly { id: string; text: string; line: number; ticked?: boolean }[],
): Parameters<typeof readLiteralSource>[0]["model"] {
  return {
    format: "speckit-tasks",
    feature: "sample",
    phases: [{ number: 1, section: "## Phase 1: Setup", tasks }],
    sources: [{ kind: "tasks", path: "specs/sample/tasks.md", contentHash: "" }],
  } as unknown as Parameters<typeof readLiteralSource>[0]["model"];
}

test("a ticked task declares nothing: its prose is history and never refuses a launch (F153-FR-010)", () => {
  // agentflow specs/006-grounded-execution/tasks.md:88 (T029, ticked): the
  // implementer's search instruction — a known tool with a pipe — refused the
  // whole run at launch on 2026-12-29 ("cannot be written as a fixed argument
  // list and is never guessed"), although the task was complete.
  const text =
    "Update every fixture that built `evidence` inline (`grep -ln '\"evidence\"' tests/ | xargs`), " +
    "routing fixture evidence through mint_review_evidence";
  const done = readLiteralSource({
    model: modelOf([{ id: "T029", line: 88, text, ticked: true }]),
    repositoryRoot: "/repo",
  });
  assert.deepEqual(done.blockers, [], "a completed task's prose blocks nothing");
  assert.equal(done.commands.length, 0, "a completed task declares no command");
  assert.deepEqual(done.ambiguities, [], "and records no ambiguity");
  // The same span in work still to do declares nothing either: recorded as
  // an ambiguity (F153-FR-010), never a refusal of the launch. A deliberate
  // declaration (fenced block, Command: line) still blocks - those tests
  // hold separately.
  const open = readLiteralSource({
    model: modelOf([{ id: "T029", line: 88, text, ticked: false }]),
    repositoryRoot: "/repo",
  });
  assert.equal(open.blockers.length, 0, "an open task's prose blocks nothing");
  assert.equal(open.commands.length, 0);
  assert.equal(open.ambiguities.length, 1, "the un-runnable span is recorded");
});

test("one token in back-ticks is an identifier of the prose, never a command", () => {
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T397",
        line: 1202,
        text:
          "In run-feature.ts, emit the pair around the scan of `scanBeforeTheCommit` " +
          "(step `commit`), only when the switch is on. Then T395 and T396 pass",
      },
    ]),
    repositoryRoot: "/repo",
  });
  assert.equal(source.blockers.length, 0);
  assert.equal(source.commands.length, 0);
});

test("two identifier spans of one task disagree with nothing", () => {
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T396",
        line: 1199,
        text:
          "the failing case: each run of the scan has `commit_gate.started` and " +
          "`commit_gate.ended` with its step, duration, outcome and number of hits",
      },
    ]),
    repositoryRoot: "/repo",
  });
  assert.equal(source.blockers.length, 0);
  assert.equal(source.commands.length, 0);
});

test("a back-ticked COMMAND line of one task declares exactly that command", () => {
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T001",
        line: 10,
        text: "run the suite with `npm test` and keep the counter green",
      },
    ]),
    repositoryRoot: "/repo",
  });
  assert.equal(source.blockers.length, 0);
  assert.equal(source.commands.length, 1);
  assert.equal(source.commands[0]?.declaredId, "T001");
  assert.deepEqual([...(source.commands[0]?.args ?? [])], ["test"]);
});

test("an identifier span beside a real command keeps only the command", () => {
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T002",
        line: 12,
        text: "count the lines of `counter-a.txt` after `node ../bin/count-and-pass.ts counter-a.txt`",
      },
    ]),
    repositoryRoot: "/repo",
  });
  assert.equal(source.blockers.length, 0);
  assert.equal(source.commands.length, 1);
  assert.equal(source.commands[0]?.executable, "node");
});

test("a task whose prose carries two command lines declares neither (never a guess)", () => {
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T004",
        line: 16,
        text: "either `npm test -- one` or `npm test -- two`",
      },
    ]),
    repositoryRoot: "/repo",
  });
  assert.equal(source.blockers.length, 0);
  assert.equal(source.commands.length, 0);
  assert.equal(source.ambiguities.length, 1);
});

test("a task line that declares a constant of code is prose, not a command", () => {
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T393",
        line: 1192,
        text:
          'add the constants `COMMIT_GATE_STARTED_EVENT_TYPE = "commit_gate.started"` ' +
          'and `COMMIT_GATE_ENDED_EVENT_TYPE = "commit_gate.ended"` beside the blocked one',
      },
    ]),
    repositoryRoot: "/repo",
  });
  assert.equal(source.blockers.length, 0);
  assert.equal(source.commands.length, 0);
});

test("a known-tool back-ticked span no fixed list can hold is prose: an ambiguity, never a blocker (F153-FR-010)", () => {
  // agentflow 006 tasks.md:88 (2026-12-29): the implementer's search
  // instruction `grep -ln '"evidence"' tests/ | xargs` refused a whole
  // campaign at launch. Back-ticks are the prose markup of a task line; a
  // span they wrap that no fixed argument list can hold declares nothing and
  // is recorded.
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T006",
        line: 20,
        text: "check it: `cat counter-a.txt | grep one`",
      },
    ]),
    repositoryRoot: "/repo",
  });
  assert.equal(source.commands.length, 0);
  assert.equal(source.blockers.length, 0, "the launch is never refused on task prose");
  assert.equal(source.ambiguities.length, 1);
  assert.ok(source.ambiguities[0]?.includes("cat counter-a.txt | grep one"));
});

test("a FENCED block no fixed argument list can hold still blocks (a deliberate declaration)", () => {
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T006",
        line: 20,
        text: "Run the gate:\n```bash\ncat counter-a.txt | grep one\n```",
      },
    ]),
    repositoryRoot: "/repo",
  });
  assert.equal(source.commands.length, 0);
  assert.equal(source.blockers.length, 1, "a deliberate declaration is never guessed away");
  assert.ok(source.blockers[0]?.message.includes("cannot be written as a fixed argument list"));
});

test("a Command: line no fixed argument list can hold still blocks (a deliberate declaration)", () => {
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T006",
        line: 20,
        text: "Command: cat counter-a.txt | grep one",
      },
    ]),
    repositoryRoot: "/repo",
  });
  assert.equal(source.commands.length, 0);
  assert.equal(source.blockers.length, 1, "a deliberate declaration is never guessed away");
});

test("a template of commands is never a declaration (F105-FR-015)", () => {
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T280",
        line: 22,
        text: "run the helper for each workspace: `node ../../bin/count-and-pass.ts counter-<x>.txt`",
      },
    ]),
    repositoryRoot: "/repo",
  });
  assert.equal(source.commands.length, 0);
  assert.equal(source.blockers.length, 0);
  assert.equal(source.ambiguities.length, 0);
});

test("a Command: line and a fenced block keep their rule", () => {
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T003",
        line: 14,
        text: "Command: npm run build\n\n```bash\nnpm test -- --name lint\n```",
      },
    ]),
    repositoryRoot: "/repo",
  });
  assert.equal(source.blockers.length, 0);
  assert.equal(source.commands.length, 2);
});

test("a fenced block that parses stays a command beside prose identifiers", () => {
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T005",
        line: 18,
        text: "verify the counter (`counter-a.txt`):\n\n```bash\nnpm test -- --name one\n```",
      },
    ]),
    repositoryRoot: "/repo",
  });
  assert.equal(source.blockers.length, 0);
  assert.equal(source.commands.length, 1);
  assert.equal(source.commands[0]?.executable, "npm");
});

/* ------------------------------------------------------------------ *
 * F159-FR-023 — the key `verification.literal.existingPath` (annex X
 * §X.7 row 173): a literal executable that is PATH-LIKE declares only
 * where it names an existing file; the known tools keep their rule, and
 * the switch off restores today's rule (the `parity` profile).
 * ------------------------------------------------------------------ */

/** One throwaway repository root; the fixture is removed when the body ends. */
function repositoryOf(body: (root: string) => void): void {
  const root = mkdtempSync(join(tmpdir(), "literal-exists-"));
  try {
    body(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("an error message that is path-like names no command where the file is absent", () => {
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T010",
        line: 40,
        text:
          'the failure is `"/inventory/verification_documents/0: must NOT have ' +
          'additional properties"` — nothing of the run declares there',
      },
    ]),
    repositoryRoot: "/repo",
  });
  assert.equal(source.commands.length, 0);
  assert.equal(source.blockers.length, 0);
});

test("a path-like executable that names an existing file still declares", () => {
  // The existence rule reads the REPOSITORY root, so the file stands there.
  repositoryOf((root) => {
    mkdirSync(join(root, "scripts"), { recursive: true });
    writeFileSync(join(root, "scripts", "seed.sh"), "#!/bin/sh\n");
    const source = readLiteralSource({
      model: modelOf([
        {
          id: "T002",
          line: 12,
          text: "prepare the ledger with `scripts/seed.sh --fresh` before the suite",
        },
      ]),
      repositoryRoot: root,
    });
    assert.equal(source.commands.length, 1);
    assert.equal(source.commands[0]?.declaredId, "T002");
    assert.deepEqual([...(source.commands[0]?.args ?? [])], ["--fresh"]);
  });
});

test("the switch off restores today's rule for a path-like token that names nothing", () => {
  const source = readLiteralSource({
    model: modelOf([
      {
        id: "T003",
        line: 14,
        text: "run `scripts/absent.sh --fresh` exactly as written",
      },
    ]),
    repositoryRoot: "/repo",
    existingPathIsTheRule: false,
  });
  assert.equal(source.commands.length, 1);
  assert.equal(source.commands[0]?.declaredId, "T003");
});
