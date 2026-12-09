/**
 * T165 (feature 155, US7; F155-SC-016, F155-FR-056…-062) — ON FX-155-SLICE:
 * a slice that requires a red suite is refused at validation, before any
 * model call.
 *
 * The fixture's T001 declares `expected exit 1` against a gate that requires
 * exit 0. With `launch.sliceCheck` on (the trial ruling CQ-155-07 answered in
 * a TEMPORARY root; the repository's record is never written):
 *
 *  - the completed contract holds an open blocker whose id is
 *    `slice-requires-red-suite:T001`, naming the task, at the task's line,
 *    of the error class `verification-commands`;
 *  - the contract stays `draft`;
 *  - the validation exits 20 through the findings rule of
 *    `validate/rules.ts` (`findingsProblems`), its line naming the finding's
 *    id, its source line and its provenance; `--json` names the class;
 *  - 0 model calls: the derivation and the validation call no model, and the
 *    repository holds no control plane, no run and no ledger afterwards.
 *
 * With the switch off the same repository completes with no slice finding.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  FILES_THE_FIXTURE_NAMES,
  TASK_LINES,
  filesOf,
  noModelCallWasRecorded,
  aRulingsRoot,
  complete,
  sliceRepository,
  shippedRulingsText,
  validate,
  validateCommand,
} from "./slice-155-helpers.ts";
import { classOfProblem } from "../../src/contract/validate/classes.ts";
import { findingsProblems } from "../../src/contract/validate/rules.ts";

const RED_SUITE = "slice-requires-red-suite:T001";

test("T165 on FX-155-SLICE: the declared non-zero expectation is an open blocker naming the task; the contract stays draft; validation exits 20", async () => {
  const work = sliceRepository({ files: FILES_THE_FIXTURE_NAMES });
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  const shippedBefore = shippedRulingsText();
  try {
    const { contract } = complete(work, { on: true, rulingsRoot: rulings });

    // 1. The blocker: the finding id of the ruling, the task named, the task's line.
    const blockers = contract.findings.filter(
      (one) => one.severity === "blocker" && one.status === "open",
    );
    assert.deepEqual(
      blockers.map((one) => one.id),
      [RED_SUITE],
      "exactly one open blocker: the red suite of T001 (the other paths exist)",
    );
    const [blocker] = blockers;
    assert.match(String(blocker?.message), /the task T001 of phase 1 declares an expected exit 1/u);
    assert.match(String(blocker?.message), /against a gate that requires exit 0/u);
    assert.deepEqual(blocker?.source, {
      anchor: "T001",
      line: TASK_LINES["T001"],
      path: "specs/001-slice/tasks.md",
    });
    const detail = (blocker as Record<string, unknown>)["x-specstride-slice-check"];
    assert.deepEqual(detail, {
      ruleId: "SX-1",
      errorClass: "verification-commands",
      provenance: {
        feature: "155",
        table: "launch.slice-check",
        tableVersion: "1.0.0",
        ruleId: "SX-1",
        ruling: "CQ-155-07",
        read: "task-text",
      },
    });
    // The `sliceCheck` block is written with the rule that fired.
    assert.deepEqual(contract.sliceCheck, {
      schema: "specstride.slice-check/1",
      phases: [
        {
          phase: 1,
          ruleIds: ["SX-1", "SX-2", "SX-5"],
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

    // 2. The contract stays a draft.
    assert.equal(contract.status, "draft");
    assert.equal("promotion" in contract, false);

    // 3. The validation exits 20 THROUGH the findings rule: the problem is
    //    the one `findingsProblems` writes, naming id, source and provenance.
    const outcome = validate(work);
    assert.equal(outcome.exit, 20);
    assert.deepEqual(outcome.composedErrors, [], "the contract is schema-clean");
    const own = findingsProblems(
      contract as never,
      {
        stageKinds: undefined as never,
        checks: undefined as never,
      } as never,
    );
    const reported = own.find((one) => one.message.includes(RED_SUITE));
    assert.ok(reported, `findingsProblems reports ${RED_SUITE}`);
    assert.ok(outcome.problems.some((one) => one.message === reported?.message));
    assert.equal(reported?.class, "readiness");
    assert.equal(reported?.exit, 20);
    assert.match(reported?.message ?? "", /is an open blocker/u);
    assert.match(
      reported?.message ?? "",
      new RegExp(`at specs/001-slice/tasks\\.md:${String(TASK_LINES["T001"])}:`, "u"),
    );
    assert.match(
      reported?.message ?? "",
      /\[provenance: feature=155 table=launch\.slice-check tableVersion=1\.0\.0 ruleId=SX-1 ruling=CQ-155-07 read=task-text\]/u,
    );
    // The error class of the `--json` form (F107-FR-040, F155-FR-061).
    assert.equal(classOfProblem(reported!), "verification-commands");

    // 4. The command as the host runs it: exit 20, default lines and `--json`.
    const plain = await validateCommand(work);
    assert.equal(plain.exitCode, 20);
    assert.match(plain.stderr, /invalid launch contract:/u);
    assert.ok(plain.stderr.includes(RED_SUITE), plain.stderr);
    const json = await validateCommand(work, { json: true });
    assert.equal(json.exitCode, 20);
    const errors = (
      JSON.parse(json.stdout) as { errors: { readonly message: string; readonly class: string }[] }
    ).errors;
    const redSuite = errors.find((one) => one.message.includes(RED_SUITE));
    assert.equal(redSuite?.class, "verification-commands");

    // 5. 0 model calls: nothing was recorded anywhere in the repository.
    assert.equal(noModelCallWasRecorded(work), true);
    assert.deepEqual(filesOf(work.repo), [...work.filesBefore, "contract.json"].sort());
    assert.equal(shippedRulingsText(), shippedBefore);
  } finally {
    work.remove();
  }
});

test("T165 with the switch off: no slice finding, no `sliceCheck` block, the completion of today", () => {
  const work = sliceRepository({ files: FILES_THE_FIXTURE_NAMES });
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  try {
    const { contract } = complete(work, { on: false, rulingsRoot: rulings });
    assert.equal("sliceCheck" in contract, false);
    assert.deepEqual(
      contract.findings.filter((one) => "x-specstride-slice-check" in one),
      [],
    );
    assert.equal(
      contract.findings.some((one) => one.severity === "blocker" && one.status === "open"),
      false,
    );
  } finally {
    work.remove();
  }
});

test("T165 with the ruling CQ-155-07 open: the switch's fact is `null`, so the check does not run and nothing is guessed", () => {
  const work = sliceRepository({ files: FILES_THE_FIXTURE_NAMES });
  const rulings = aRulingsRoot({ idsAnswer: null, fieldAnswer: null });
  try {
    const { contract } = complete(work, { on: true, rulingsRoot: rulings });
    assert.equal("sliceCheck" in contract, false, "no ids, no finding (F155-FR-011)");
    assert.deepEqual(
      contract.findings.filter((one) => "x-specstride-slice-check" in one),
      [],
    );
  } finally {
    work.remove();
  }
});

test("T165 the finding ids are the ruling's: a refusal that names other ids changes the data and nothing else", () => {
  const work = sliceRepository({ files: FILES_THE_FIXTURE_NAMES });
  const rulings = aRulingsRoot({
    idsAnswer: "B",
    idsValue: "slice-red, slice-missing, slice-editable",
  });
  try {
    const { contract } = complete(work, { on: true, rulingsRoot: rulings });
    assert.ok(
      contract.findings.some((one) => one.id === "slice-red:T001" && one.severity === "blocker"),
      JSON.stringify(contract.findings.map((one) => one.id)),
    );
    assert.equal(
      contract.findings.some((one) => one.id === RED_SUITE),
      false,
    );
  } finally {
    work.remove();
  }
});
