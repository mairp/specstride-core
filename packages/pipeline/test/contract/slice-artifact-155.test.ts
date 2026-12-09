/**
 * T166 (feature 155, US7; F155-FR-059, -062) — a named artifact that does not
 * exist is an open blocker whose source is the task's line, printed by the
 * dry run.
 *
 * FX-155-SLICE's T002 names `src/slice/absent-module.ts`, a path relative to
 * the repository root the tree does not hold. With `launch.sliceCheck` on:
 *
 *  - the finding `slice-artifact-missing:T002` is an open blocker of class
 *    `open-blocker`, its message naming the path, its source the task's line
 *    in its task list;
 *  - existence is READ, never guessed: the same task list with the file
 *    present gives no blocker (SX-0 or SX-5, nothing else);
 *  - the dry run prints the finding with its id, its source line and its
 *    provenance, and stops (exit 20) before any launch check runs.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  FILES_THE_FIXTURE_NAMES,
  absentPathTasks,
  aRulingsRoot,
  complete,
  sliceRepository,
  validate,
  validateCommand,
} from "./slice-155-helpers.ts";
import { DRY_RUN_EXIT_CODES, dryRun } from "../../src/contract/launch/dry-run.ts";
import { classOfProblem } from "../../src/contract/validate/classes.ts";

const MISSING = "slice-artifact-missing:T002";
const LINE_OF_T002 = 6; // the line of T002 in `absentPathTasks()`

test("T166 an absent named path is an open blocker whose source is the task's line; the same path present blocks nothing", () => {
  const work = sliceRepository({ tasks: absentPathTasks(), plan: undefined });
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  try {
    const { contract, sliceBlockers } = complete(work, { on: true, rulingsRoot: rulings });
    assert.deepEqual(
      sliceBlockers().map((one) => one.id),
      [MISSING],
    );
    const [blocker] = sliceBlockers();
    assert.match(String(blocker?.message), /names src\/slice\/absent-module\.ts/u);
    assert.match(String(blocker?.message), /which the repository does not hold/u);
    assert.deepEqual(blocker?.source, {
      anchor: "T002",
      line: LINE_OF_T002,
      path: "specs/001-slice/tasks.md",
    });
    const detail = (blocker as Record<string, unknown>)["x-specstride-slice-check"];
    assert.equal((detail as { readonly errorClass: string }).errorClass, "open-blocker");
    assert.equal((detail as { readonly ruleId: string }).ruleId, "SX-3");
    assert.equal(
      (detail as { readonly provenance: { readonly read: string } }).provenance.read,
      "task-text",
    );
    assert.deepEqual(contract.sliceCheck, {
      schema: "specstride.slice-check/1",
      phases: [
        {
          phase: 1,
          ruleIds: ["SX-3", "SX-5"],
          unchecked: [
            {
              check: "model",
              reason:
                "CQ-155-27 is open: no field of a verification declaration names a declared expected result, so SX-1 was not evaluated over the verification declarations",
            },
            {
              check: "oracle",
              reason:
                "phase 1: no oracle is declared for its tasks, so an editable oracle was not checked",
            },
          ],
        },
      ],
    });
    assert.equal(contract.status, "draft");
  } finally {
    work.remove();
  }
  // The same task list, the file present: existence is read, never guessed.
  const present = sliceRepository({ tasks: absentPathTasks(), files: FILES_THE_FIXTURE_NAMES });
  try {
    const { sliceBlockers } = complete(present, { on: true, rulingsRoot: rulings });
    assert.deepEqual(sliceBlockers(), []);
  } finally {
    present.remove();
  }
});

test("T166 the dry run prints the finding with its id, its source line and its provenance, and stops", async () => {
  const work = sliceRepository({ tasks: absentPathTasks() });
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  try {
    complete(work, { on: true, rulingsRoot: rulings });
    let checksRun = 0;
    const outcome = await dryRun({
      contractFile: work.output,
      root: work.repo,
      // A launch check that would pass everything: it must not even run.
      launchChecks: [
        {
          id: "injected/pass",
          evaluate: () => {
            checksRun += 1;
            return { id: "injected/pass", refused: false, detail: "pass" };
          },
        },
      ],
    });
    assert.equal(outcome.exit, DRY_RUN_EXIT_CODES.noContract);
    assert.equal(checksRun, 0, "the dry run stopped before any launch check ran");
    assert.ok(outcome.lines.length > 0);
    assert.ok(
      outcome.lines.some((line) =>
        line.startsWith(`slice-check finding=${MISSING} severity=blocker`),
      ),
      outcome.lines.join("\n"),
    );
    const line =
      outcome.lines.find((one) => one.startsWith(`slice-check finding=${MISSING}`)) ?? "";
    assert.match(line, /rule=SX-3 class=open-blocker/u);
    assert.match(
      line,
      new RegExp(`source=specs/001-slice/tasks\\.md:${String(LINE_OF_T002)} `, "u"),
    );
    assert.match(line, /table=launch\.slice-check@1\.0\.0 read=task-text ruling=CQ-155-07/u);
    assert.match(line, /src\/slice\/absent-module\.ts/u);
    assert.equal(
      outcome.lines.at(-2),
      '[SPECSTRIDE-REFUSE] action=launch reason=slice-check next="contract derive"',
    );
    assert.equal(outcome.lines.at(-1), "next: contract derive");
  } finally {
    work.remove();
  }
});

test("T166 the validation names the missing artifact an open blocker of class open-blocker, exit 20", async () => {
  const work = sliceRepository({ tasks: absentPathTasks() });
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  try {
    complete(work, { on: true, rulingsRoot: rulings });
    const outcome = validate(work);
    assert.equal(outcome.exit, 20);
    const reported = outcome.problems.find((one) => one.message.includes(MISSING));
    assert.ok(reported, JSON.stringify(outcome.problems));
    assert.equal(reported?.class, "readiness");
    assert.equal(classOfProblem(reported!), "open-blocker");
    const json = await validateCommand(work, { json: true });
    const errors = (
      JSON.parse(json.stdout) as {
        readonly errors: { readonly message: string; readonly class: string }[];
      }
    ).errors;
    assert.equal(errors.find((one) => one.message.includes(MISSING))?.class, "open-blocker");
  } finally {
    work.remove();
  }
});
