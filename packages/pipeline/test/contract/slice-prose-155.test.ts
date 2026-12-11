/**
 * T167 (feature 155, US7; F155-FR-058) — a requirement for failing tests read
 * from PROSE ALONE is a warning with its provenance, never a refusal: the
 * launch is not refused.
 *
 * The task list holds only FX-155-SLICE's T003 ("Write the failing tests of
 * `src/slice/sum.ts` first; they must fail before T004"): it asks for failing
 * tests in prose and declares nothing. With `launch.sliceCheck` on:
 *
 *  - the finding `slice-requires-red-suite:T003` is a WARNING, `read prose`,
 *    with its provenance (the table, the rule SX-2, the ruling);
 *  - the contract holds no open blocker; the host's promotion validates it
 *    (`validated`) and the validation exits 0;
 *  - the dry run reports (exit 0) and prints the warning's line with its id,
 *    its source line and its provenance.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  FILES_THE_FIXTURE_NAMES,
  proseOnlyTasks,
  aRulingsRoot,
  complete,
  sliceRepository,
  validateCommand,
} from "./slice-155-helpers.ts";
import { dryRun } from "../../src/contract/launch/dry-run.ts";

const WARNING = "slice-requires-red-suite:T003";
const LINE_OF_T003 = 6; // the line of T003 in `proseOnlyTasks()`

test("T167 a prose-only request is a warning with its provenance; the launch is not refused", async () => {
  const work = sliceRepository({ tasks: proseOnlyTasks(), files: FILES_THE_FIXTURE_NAMES });
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  try {
    const { contract, sliceBlockers } = complete(work, { on: true, rulingsRoot: rulings });
    const warning = contract.findings.find((one) => one.id === WARNING);
    assert.ok(warning, JSON.stringify(contract.findings.map((one) => one.id)));
    assert.equal(warning?.severity, "warning");
    assert.equal(warning?.status, "open");
    assert.match(String(warning?.message), /asks for failing tests in prose/u);
    assert.match(String(warning?.message), /never a refusal/u);
    assert.deepEqual(warning?.source, {
      anchor: "T003",
      line: LINE_OF_T003,
      path: "specs/001-slice/tasks.md",
    });
    const detail = (warning as Record<string, unknown>)["x-specstride-slice-check"];
    assert.equal((detail as { readonly errorClass: null }).errorClass, null);
    assert.deepEqual((detail as { readonly provenance: unknown }).provenance, {
      feature: "155",
      table: "launch.slice-check",
      tableVersion: "1.0.0",
      ruleId: "SX-2",
      ruling: "CQ-155-07",
      read: "prose",
    });
    assert.deepEqual(sliceBlockers(), [], "prose never refuses");
    assert.equal(
      contract.findings.some((one) => one.severity === "blocker" && one.status === "open"),
      false,
    );

    // The launch is not refused: the validation exits 0 on the draft's
    // readiness rules, and the host's promotion validates the contract.
    const draft = await validateCommand(work, { allowDraft: true });
    assert.equal(draft.exitCode, 0, `${draft.stdout}${draft.stderr}`);
    const promoted = await validateCommand(work, { promote: true });
    assert.equal(promoted.exitCode, 0, `${promoted.stdout}${promoted.stderr}`);
    const after = JSON.parse(readFileSync(work.output, "utf8")) as Record<string, unknown>;
    assert.equal(after.status, "validated");

    // The dry run reports: the warning is a line with id, source and provenance.
    const outcome = await dryRun({ contractFile: work.output, root: work.repo });
    assert.equal(outcome.exit, 0, outcome.lines.join("\n"));
    const line =
      outcome.lines.find((one) => one.startsWith(`slice-check finding=${WARNING}`)) ?? "";
    assert.ok(line, outcome.lines.join("\n"));
    assert.match(line, /severity=warning rule=SX-2 class=- /u);
    assert.match(
      line,
      new RegExp(`source=specs/001-slice/tasks\\.md:${String(LINE_OF_T003)} `, "u"),
    );
    assert.match(line, /table=launch\.slice-check@1\.0\.0 read=prose ruling=CQ-155-07/u);
    assert.equal(
      outcome.lines.some((one) => one.includes("SPECSTRIDE-REFUSE")),
      false,
      "no refusal line",
    );
  } finally {
    work.remove();
  }
});
