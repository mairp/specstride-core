/**
 * Feature 158, phase 2, T017 — the delegated write of the batches
 * (F158-FR-006), proved over `delegateTheNextBatch` and a stub harness port
 * whose `completion` answers the FIRST choice of every request.
 *
 * PT-158-011 — three batches later the file at `input.output` holds EVERY
 *               answer, each with the route `delegated-harness` and the id
 *               of the harness in its provenance.
 * PT-158-012 — after each batch the file on disk holds the answers so far
 *               (the exchange's incremental persistence).
 * PT-158-013 — the last batch writes the verification-commands documents
 *               and `state` is `completed`; a refusal returns `ok: false`
 *               and writes nothing.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

import { derive, delegateTheNextBatch } from "../../src/contract/commands/derive.ts";
import type { LaunchContractDraft } from "../../src/contract/draft/build.ts";
import type {
  CompletionAnswer,
  CompletionRequest,
  HarnessRegistryPort,
} from "../../src/contract/ports.ts";

/** A stub port whose completion answers the FIRST choice of every request. */
function firstChoicePort(harnessId = "dsh:stub/model"): HarnessRegistryPort {
  return {
    holds: (id) => id === harnessId,
    completion: async (request: CompletionRequest): Promise<CompletionAnswer> => ({
      itemId: request.itemId,
      choiceId: request.choiceIds[0] ?? "",
      harnessId,
      route: "delegated-harness",
    }),
  };
}

/** A repository whose draft opens MORE than two batches of judgment items. */
function aRepository(batchesWorth = 20): string {
  const repo = mkdtempSync(join(tmpdir(), "delegate-next-batch-"));
  const feature = join(repo, "specs", "001-made");
  mkdirSync(feature, { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: repo });
  writeFileSync(join(repo, "README.md"), "# made\n", "utf8");
  writeFileSync(
    join(feature, "spec.md"),
    "# Feature Specification: Made\n\n- **FR-001**: it makes.\n",
    "utf8",
  );
  const prerequisites = Array.from(
    { length: batchesWorth },
    (_, i) => `- PRE-${String(i + 1).padStart(3, "0")}: \`tools/pre-${i + 1}.sh\` must be present.`,
  );
  writeFileSync(
    join(feature, "plan.md"),
    [
      "# Implementation Plan: Made",
      "",
      "## Verification",
      "",
      "```bash",
      "python3 -m unittest discover -s tests -v",
      "```",
      "",
      "## Prerequisites",
      "",
      ...prerequisites,
      "",
    ].join("\n"),
    "utf8",
  );
  writeFileSync(
    join(feature, "tasks.md"),
    [
      "# Tasks: Made",
      "",
      "## Phase 1: Setup",
      "- [ ] T001 Create `src/made.py`",
      "",
      "## Phase 2: Verify",
      "- [x] T002 [P] [US1] Add `tests/test_made.py`",
      "",
    ].join("\n"),
    "utf8",
  );
  return repo;
}

test("PT-158-011 three batches later the file holds every delegated answer", async () => {
  const repo = aRepository();
  const draftPath = join(repo, "contract.json");
  try {
    const args = { repo, feature: ["specs/001-made"], output: draftPath } as const;
    const derived = derive(args);
    assert.equal(derived.exitCode, 0, `${derived.stdout}${derived.stderr}`);
    const port = firstChoicePort();

    let draft = derived.draft as LaunchContractDraft;
    let batches = 0;
    let expectedTotal = 0;
    let sawThree = false;
    for (let round = 0; round < 16; round += 1) {
      const step = await delegateTheNextBatch(args, draft, port, {
        from: "user-configuration",
        harnessId: "dsh:stub/model",
      });
      if (!step.ok) throw new Error(`batch refused: ${step.refusal.message}`);
      batches += 1;
      if (batches === 3) sawThree = true;
      // PT-158-012 — the file on disk holds the answers so far after EVERY batch.
      expectedTotal += step.batch.items.length;
      const onDisk = JSON.parse(readFileSync(draftPath, "utf8")) as LaunchContractDraft;
      const answers = onDisk.inventory.judgment?.answers ?? [];
      assert.equal(answers.length, expectedTotal);
      for (const answer of answers) {
        assert.equal(answer.provenance.route, "delegated-harness");
        assert.equal(answer.provenance.harness, "dsh:stub/model");
      }
      draft = step.draft;
      if (step.completed) break;
    }
    // PT-158-011 — at least three batches ran; the file holds EVERY answer.
    assert.ok(sawThree, `expected at least three batches, got ${batches}`);
    const final = JSON.parse(readFileSync(draftPath, "utf8")) as LaunchContractDraft;
    const finalAnswers = final.inventory.judgment?.answers ?? [];
    const items = draft.inventory.judgment?.answers ?? [];
    assert.equal(finalAnswers.length, items.length);
    assert.ok(
      finalAnswers.length >= 17,
      `expected the items of three batches, got ${finalAnswers.length}`,
    );
    assert.equal(sawThree, true);
    for (const answer of finalAnswers) {
      assert.equal(answer.provenance.route, "delegated-harness");
      assert.equal(answer.provenance.harness, "dsh:stub/model");
    }
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("PT-158-013 the last batch completes the draft and writes the verification documents; a refusal writes nothing", async () => {
  const repo = aRepository(20);
  const draftPath = join(repo, "contract.json");
  try {
    const args = { repo, feature: ["specs/001-made"], output: draftPath } as const;
    const derived = derive(args);
    assert.equal(derived.exitCode, 0, `${derived.stdout}${derived.stderr}`);
    const port = firstChoicePort();

    let draft = derived.draft as LaunchContractDraft;
    let last: Awaited<ReturnType<typeof delegateTheNextBatch>> | undefined;
    for (let round = 0; round < 16; round += 1) {
      const step = await delegateTheNextBatch(args, draft, port, {
        from: "flag",
        harnessId: "dsh:stub/model",
      });
      if (!step.ok) throw new Error(`batch refused: ${step.refusal.message}`);
      last = step;
      draft = step.draft;
      if (step.completed) break;
    }
    assert.ok(last?.ok);
    // The completion wrote the draft back and the verification-commands
    // documents beside the feature (the plan declares one `bash` block).
    const onDisk = JSON.parse(readFileSync(draftPath, "utf8")) as LaunchContractDraft;
    assert.ok((onDisk.inventory.judgment?.answers ?? []).length >= 17);
    const docs = join(
      repo,
      ".specstride",
      "state",
      "feature",
      "001-made",
      "verification",
      "commands",
    );
    assert.ok(existsSync(docs), "the last batch wrote no verification-commands document");
    // The product line names the route of the delegation.
    assert.match(last.line, /delegated=delegated-harness/);
    assert.match(last.line, /state=completed/);

    // A REFUSAL writes nothing: with no harness named, the draft on disk is
    // left exactly as the completion wrote it.
    const before = readFileSync(draftPath, "utf8");
    const refused = await delegateTheNextBatch(args, draft, port, undefined);
    assert.equal(refused.ok, false);
    if (!refused.ok) {
      assert.equal(refused.refusal.reason, "no-named-harness");
      assert.equal(refused.refusal.key, "derive.judgment.harness");
      assert.equal(refused.refusal.exit, 2);
      assert.match(refused.refusal.message, /derive\.judgment\.harness/);
    }
    assert.equal(readFileSync(draftPath, "utf8"), before);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});
