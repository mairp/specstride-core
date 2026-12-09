/**
 * T168 (feature 155, US7; F155-FR-060) — an oracle the proposer may edit, and
 * an oracle nobody declared.
 *
 * FX-155-SLICE's T004 is the task of the oracle `tests/slice/oracle.json`,
 * which lies INSIDE the write scope `tests/slice/` of its phase.
 *
 *  - Given the plan declares that oracle, the contract holds an open blocker
 *    `slice-oracle-editable:T004` of class `open-blocker` naming the oracle
 *    and the scope; validation exits 20.
 *  - Given no oracle is declared, the check is recorded `unchecked` with its
 *    reason (SX-5), the contract holds no slice finding, and nothing is
 *    refused: the host's promotion validates the contract (exit 0).
 *  - Given the plan declares an oracle OUTSIDE every write scope
 *    (`oracles/expected.json`), the check passes (SX-0): no finding.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  FILES_THE_FIXTURE_NAMES,
  aPlan,
  aRulingsRoot,
  complete,
  oracleTasks,
  sliceRepository,
  validate,
  validateCommand,
} from "./slice-155-helpers.ts";
import { classOfProblem } from "../../src/contract/validate/classes.ts";

const EDITABLE = "slice-oracle-editable:T004";
const LINE_OF_T004 = 6; // the line of T004 in `oracleTasks()`

test("T168 a declared oracle inside a write scope is an open blocker naming it; validation exits 20", () => {
  const work = sliceRepository({
    tasks: oracleTasks(),
    plan: aPlan(true),
    files: { "tests/slice/oracle.json": '{"answer": 42}\n', "src/slice/sum.ts": "export {};\n" },
  });
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  try {
    const { contract, sliceBlockers } = complete(work, { on: true, rulingsRoot: rulings });
    assert.deepEqual(
      sliceBlockers().map((one) => one.id),
      [EDITABLE],
    );
    const [blocker] = sliceBlockers();
    assert.match(String(blocker?.message), /tests\/slice\/oracle\.json/u);
    assert.match(String(blocker?.message), /inside a write scope/u);
    // The scope as normalised (F142-FR-009: the trailing separator is removed).
    assert.match(String(blocker?.message), /tests\/slice\/oracle\.json \(tests\/slice\)/u);
    assert.deepEqual(blocker?.source, {
      anchor: "T004",
      line: LINE_OF_T004,
      path: "specs/001-slice/tasks.md",
    });
    const detail = (blocker as Record<string, unknown>)["x-specstride-slice-check"];
    assert.equal((detail as { readonly ruleId: string }).ruleId, "SX-4");
    assert.equal((detail as { readonly errorClass: string }).errorClass, "open-blocker");
    assert.deepEqual(contract.sliceCheck, {
      schema: "specstride.slice-check/1",
      phases: [
        {
          phase: 1,
          ruleIds: ["SX-4"],
          unchecked: [
            {
              check: "model",
              reason:
                "CQ-155-27 is open: no field of a verification declaration names a declared expected result, so SX-1 was not evaluated over the verification declarations",
            },
          ],
        },
      ],
    });
    assert.equal(contract.status, "draft");
    const outcome = validate(work);
    assert.equal(outcome.exit, 20);
    const reported = outcome.problems.find((one) => one.message.includes(EDITABLE));
    assert.ok(reported, JSON.stringify(outcome.problems));
    assert.equal(classOfProblem(reported!), "open-blocker");
  } finally {
    work.remove();
  }
});

test("T168 with no oracle declared the check is `unchecked` with its reason and refuses nothing", async () => {
  const work = sliceRepository({
    tasks: oracleTasks(),
    plan: aPlan(false),
    files: FILES_THE_FIXTURE_NAMES,
  });
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  try {
    const { contract, sliceFindings, sliceBlockers } = complete(work, {
      on: true,
      rulingsRoot: rulings,
    });
    assert.deepEqual(sliceFindings(), [], "no finding from an undeclared oracle");
    assert.deepEqual(sliceBlockers(), []);
    assert.deepEqual(contract.sliceCheck, {
      schema: "specstride.slice-check/1",
      phases: [
        {
          phase: 1,
          ruleIds: ["SX-5"],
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
    // Nothing is refused: the draft validates on its readiness rules and the
    // host's promotion validates the contract.
    const draft = await validateCommand(work, { allowDraft: true });
    assert.equal(draft.exitCode, 0, `${draft.stdout}${draft.stderr}`);
    const promoted = await validateCommand(work, { promote: true });
    assert.equal(promoted.exitCode, 0, `${promoted.stdout}${promoted.stderr}`);
  } finally {
    work.remove();
  }
});

test("T168 a declared oracle outside every write scope passes the check: no finding", () => {
  const work = sliceRepository({
    tasks: oracleTasks(),
    plan: aPlan(true).replaceAll("tests/slice/oracle.json", "oracles/expected.json"),
    files: {
      "oracles/expected.json": '{"answer": 42}\n',
      "tests/slice/oracle.json": "{}\n",
      "src/slice/sum.ts": "export {};\n",
    },
  });
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  try {
    const { contract, sliceFindings } = complete(work, { on: true, rulingsRoot: rulings });
    assert.deepEqual(sliceFindings(), []);
    assert.deepEqual(
      (contract.sliceCheck as { phases: { ruleIds: string[] }[] }).phases.map((one) => one.ruleIds),
      [["SX-0"]],
    );
  } finally {
    work.remove();
  }
});
