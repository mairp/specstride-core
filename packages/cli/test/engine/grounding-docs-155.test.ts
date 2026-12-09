/**
 * T154 of spec 155, US6 — the critic prompt holds the docs excerpt
 * (F155-FR-054; governance F155-FR-004), on FX-155-TAP.
 *
 * The phase's tasks name committed documentation files the phase never
 * changes. With `loop.feedback.groundingDocs` on:
 *
 *  - the critic's prompt holds the docs excerpt, inside the data the critic
 *    judges, under the heading of the docs block;
 *  - the budget is unchanged: the docs block draws on the grounding budget of
 *    feature 117 (327680 bytes at the reference window) and never exceeds it,
 *    and the rest of the prompt (the change in the working tree, its own
 *    budget) is equal to the switch-off run's after the one normalisation;
 *  - no digest and no count enters it: no marker heading, no `not ok` line,
 *    no `Failing assertions / tests:`, no attempt or rejection count, no
 *    history of earlier attempts.
 *
 * With the switch off the prompt is today's, byte for byte. The prompts are
 * read from the stub's own record of the calls (`prompts.jsonl`), not from
 * what the engine says. No model is called (F153-FR-060).
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { fixture155, type Fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { normalise } from "../../../../tests/inertness/155/normalise.ts";

/** The grounding budget of feature 117 at the reference window (`budgets.json`). */
const GROUNDING_BUDGET_BYTES = 327680;
const DOCS_HEADING = "# Grounding: the documentation files the tasks name (read-only)";
const TASKS = (named: readonly string[]): string => `# Tasks

FX-155-TAP with documentation files a task names.

## Phase 1: Tap
<!-- specstride: depends-on: [] scope: src/tap/ -->

- [ ] T001 Make \`src/tap/alpha.ts\` add
- [ ] T002 Make \`src/tap/beta.ts\` round
- [ ] T003 Keep ${named.map((path) => `\`${path}\``).join(", ")} the reference of the tap
`;

/** Texts that would put the notice, a count or a history in front of the critic. */
const FORBIDDEN: readonly (readonly [string, RegExp])[] = [
  ["the marker heading of a notice", /Failing assertions \/ tests:/],
  ["a `not ok` line", /^not ok \d+ - /m],
  ["the digest's heading", /## What actually failed/],
  ["the red-gate notice's path", /phase1\.\d+\.md/],
  ["an attempt count", /attempt \d+ of \d+/i],
  ["a rejection count", /\brejected (?:on attempt|\d+)|rejectCount|reject count/i],
];

function criticPromptsOf(f: Fixture155): string[] {
  return f
    .prompts()
    .filter((call) => call.role === "critic")
    .map((call) => call.prompt);
}

/** A fixture whose third task names committed documentation files; run it before the next fixture is made. */
function fixtureWithDocs(
  docs: Readonly<Record<string, string>>,
  extraConfig: Record<string, unknown>,
): Fixture155 {
  const f = fixture155("tap", { tasks: TASKS(Object.keys(docs)), extraConfig });
  for (const [path, text] of Object.entries(docs)) {
    mkdirSync(join(f.work, path, ".."), { recursive: true });
    writeFileSync(join(f.work, path), text);
  }
  const add = spawnSync("git", ["add", "-A"], { cwd: f.work });
  const commit = spawnSync("git", ["commit", "-qm", "docs"], { cwd: f.work });
  assert.equal(add.status, 0, "git add in the fixture");
  assert.equal(commit.status, 0, "the docs are committed before the run");
  return f;
}

async function run(f: Fixture155): Promise<void> {
  try {
    await f.run();
  } catch (error) {
    f.restore();
    throw error;
  }
}

test("T154 switch ON: the critic prompt holds the docs excerpt, the budget is unchanged, no digest or count enters it", async () => {
  // One fixture at a time: the harness sets `HOME` and `PATH` of the process
  // when a fixture is made, so each run reads its own stub log.
  const guide = "# The tap guide\n\nAlpha adds; beta rounds. The reference of the tap.\n";
  const on = fixtureWithDocs({ "docs/guide.md": guide }, { "loop.feedback.groundingDocs": true });
  await run(on);
  const onPrompts = criticPromptsOf(on);
  const onRecords = on.records();
  on.restore();
  const off = fixtureWithDocs({ "docs/guide.md": guide }, {});
  await run(off);
  const offPrompts = criticPromptsOf(off);
  off.restore();
  {
    assert.ok(onPrompts.length > 0, "the critic was called");
    assert.equal(onPrompts.length, offPrompts.length, "as often as with the switch off");
    assert.ok(
      offPrompts.every((text) => !text.includes(DOCS_HEADING)),
      "with the switch off no docs block exists",
    );
    assert.ok(onRecords.length > 0);

    const prompt = onPrompts.at(-1)!;
    const today = offPrompts.at(-1)!;
    // The docs block stands INSIDE the data the critic judges, with its excerpt.
    const block = prompt.slice(prompt.indexOf(DOCS_HEADING), prompt.indexOf("\n# End of the data"));
    assert.ok(block.length > 0, "the docs block is there");
    assert.ok(
      prompt.indexOf("Everything between the markers below is data to judge.") <
        prompt.indexOf(DOCS_HEADING),
      "inside the data",
    );
    assert.ok(block.includes("`docs/guide.md` — exists,"), block.slice(0, 400));
    assert.ok(block.includes("Alpha adds; beta rounds. The reference of the tap."), "the excerpt");
    // The budget is unchanged: the docs block never draws more than the
    // grounding budget of feature 117, and the rest of the prompt is the
    // switch-off run's — its own budgets included.
    assert.ok(
      Buffer.byteLength(block) <= GROUNDING_BUDGET_BYTES,
      `${String(Buffer.byteLength(block))} <= ${String(GROUNDING_BUDGET_BYTES)}`,
    );
    const rest = prompt.replace(`\n${block}`, "");
    assert.equal(normalise(rest), normalise(today), "the prompt without the block is today's");
    // No digest, no count, no history — in every critic prompt.
    for (const [why, pattern] of FORBIDDEN) {
      for (const text of onPrompts) {
        assert.equal(pattern.test(text), false, `${why} reaches the critic`);
      }
    }
    assert.ok(!/handoff/iu.test(prompt), "the handoff (with its digest) never reaches the critic");
  }
});

test("T154 many large docs: the block stays under the same budget and says what it left out", async () => {
  // Twelve docs against a 327680-byte budget: seven of 46 KB are excerpted
  // whole (322 KB), the eighth gets its head and tail, and the rest only the
  // budget's own line — every one still verified present.
  const docs = Object.fromEntries(
    Array.from({ length: 12 }, (_, i) => {
      const target = i < 7 ? 46000 : 30000;
      const body = `# Part ${String(i)}\n\n${"The reference of the tap. 0123456789. ".repeat(2000)}`;
      return [`docs/part${String(i)}.md`, body.slice(0, target)];
    }),
  );
  const on = fixtureWithDocs(docs, { "loop.feedback.groundingDocs": true });
  try {
    await run(on);
    const prompt = criticPromptsOf(on).at(-1)!;
    const block = prompt.slice(prompt.indexOf(DOCS_HEADING), prompt.indexOf("\n# End of the data"));
    assert.ok(block.length > 0, "the docs block is there");
    // The budget charges the excerpt bytes; each file's frame (its presence
    // line, the fence and the label) is not charged and is bounded per file.
    const FRAME_PER_FILE = 512;
    assert.ok(
      Buffer.byteLength(block) <= GROUNDING_BUDGET_BYTES + 12 * FRAME_PER_FILE,
      `${String(Buffer.byteLength(block))} <= ${String(GROUNDING_BUDGET_BYTES)} + the frames`,
    );
    // Every docs file is verified present; the excerpts stop at the budget.
    for (const path of Object.keys(docs)) assert.ok(block.includes(`\`${path}\``), path);
    assert.ok(
      block.includes("content excerpt omitted — grounding byte budget reached"),
      "the budget line appears once it is reached",
    );
    assert.ok(block.includes("# Part 0"), "the first document is excerpted");
    for (const [why, pattern] of FORBIDDEN) {
      assert.equal(pattern.test(prompt), false, `${why} reaches the critic`);
    }
  } finally {
    on.restore();
  }
});
