/**
 * T169 (feature 155, US7; F155-FR-007) — an UNREADABLE canonical model gives
 * `unchecked` with its reason and NO refusal.
 *
 * The slice check reads task text through the canonical model only
 * (F155-FR-057). Where the model cannot be read, the fact of every task is
 * unknown: SX-6 fires, the phase's record holds `unchecked` with the reason,
 * no finding is written, and nothing is refused. A failed part degrades with
 * its reason (F155-FR-007); the readiness of the contract is what it was
 * without the check.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

import { completeDraft, type CompletionInput } from "../../src/contract/draft/complete.ts";
import { StageKindRegistry } from "../../src/kinds/registry.ts";
import { DEFAULT_STAGE_KINDS } from "../../src/contract/default-registries.ts";
import { sliceCheckOf } from "../../../core/src/slice-check/slice-check.ts";
import { SLICE_FINDING_IDS } from "../../../core/src/slice-check/tables.ts";
import { derive } from "../../src/contract/commands/derive.ts";
import { dryRun } from "../../src/contract/launch/dry-run.ts";
import { findingsProblems } from "../../src/contract/validate/rules.ts";
import {
  FILES_THE_FIXTURE_NAMES,
  FEATURE,
  aRulingsRoot,
  complete,
  sliceRepository,
  validate,
} from "./slice-155-helpers.ts";

const REASON = "specs/001-slice/tasks.md: the canonical model refused the text (spec: EISDIR)";

/** The draft a plain derive writes (before the completion). */
function theDerivedDraft(work: { readonly repo: string; readonly output: string }) {
  const derived = derive({ repo: work.repo, feature: [FEATURE], output: work.output });
  assert.equal(derived.exitCode, 0, `${derived.stdout}${derived.stderr}`);
  return JSON.parse(readFileSync(work.output, "utf8")) as CompletionInput["draft"];
}

test("T169 an unreadable canonical model is `unchecked` with its reason: no finding, no refusal, the validation's findings rule writes nothing about it", async () => {
  const work = sliceRepository({ files: FILES_THE_FIXTURE_NAMES });
  try {
    const draft = theDerivedDraft(work);
    // The composition root's reading of an unreadable model: SX-6 over the phase.
    const unreadable = sliceCheckOf(
      1,
      {
        phase: 1,
        modelReadable: false,
        modelUnreadableReason: REASON,
        expectedResult: { status: "unchecked", reason: "CQ-155-27 is open" },
        tasks: [],
        verificationDeclarations: [],
      },
      SLICE_FINDING_IDS,
    );
    assert.deepEqual(unreadable.recordOf().ruleIds, ["SX-6"]);
    assert.deepEqual(unreadable.findings, []);

    const completed = completeDraft({
      draft,
      registry: new StageKindRegistry(DEFAULT_STAGE_KINDS, "slice-unreadable-155-test"),
      declaredCommands: [],
      sliceCheck: [unreadable],
    }).draft as Record<string, unknown> & { readonly findings: Record<string, unknown>[] };

    // The block holds the rule and the reason; no slice finding was written.
    assert.deepEqual(completed.sliceCheck, {
      schema: "specstride.slice-check/1",
      phases: [{ phase: 1, ruleIds: ["SX-6"], unchecked: [{ check: "model", reason: REASON }] }],
    });
    assert.deepEqual(
      completed.findings.filter((one) => "x-specstride-slice-check" in one),
      [],
    );
    assert.equal(
      completed.findings.some((one) => one.severity === "blocker" && one.status === "open"),
      false,
      "no open blocker was written",
    );
    assert.equal(completed.status, "draft");

    // The validation: the block is schema-clean and the findings rule writes
    // no problem — the unreadable model refuses nothing.
    const findingsRule = findingsProblems(completed as never, {} as never);
    assert.deepEqual(findingsRule, []);
    writeFileSync(work.output, `${JSON.stringify(completed, null, 2)}\n`, "utf8");
    const outcome = validate(work, { allowDraft: true });
    assert.deepEqual(
      outcome.composedErrors,
      [],
      "the SX-6 record validates against the block's schema",
    );
    assert.deepEqual(
      outcome.problems.filter((one) => one.rule === "findings"),
      [],
    );
    assert.equal(outcome.exit, 0, JSON.stringify(outcome.problems));

    // The dry run: no slice line to print, and no slice refusal.
    const report = await dryRun({ contractFile: work.output, root: work.repo });
    assert.equal(
      report.lines.some(
        (one) => one.startsWith("slice-check ") || one.includes("reason=slice-check"),
      ),
      false,
      report.lines.join("\n"),
    );
  } finally {
    work.remove();
  }
});

test("T169 the part that can be read still runs beside the unreadable one: a readable task list keeps its findings", () => {
  const work = sliceRepository({ files: FILES_THE_FIXTURE_NAMES });
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  try {
    const { contract, sliceFindings } = complete(work, { on: true, rulingsRoot: rulings });
    assert.ok(sliceFindings().length > 0, "the readable model's findings stand");
    assert.equal(
      (contract.sliceCheck as { phases: { ruleIds: string[] }[] }).phases[0]?.ruleIds.includes(
        "SX-6",
      ),
      false,
    );
  } finally {
    work.remove();
  }
});
