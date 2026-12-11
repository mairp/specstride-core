/**
 * T160 — THE SLICE CHECK (spec 155, US7; F155-FR-057…-061, -003): the rows of
 * `SLICE_CHECK_TABLE` (SX-0…SX-6), the facts `sliceFactsOf` derives from a
 * phase's tasks and its verification plan, and the finding ids read from the
 * table's data and the ruling record (CQ-155-07).
 *
 *  - SX-6: the canonical model is unreadable → `unchecked` (model), no finding;
 *  - SX-1: a task or a verification declaration whose declared expected result
 *    is non-zero against a gate that requires exit 0 → blocker
 *    `slice-requires-red-suite`, class `verification-commands`; while CQ-155-27
 *    is open the fact is absent and SX-1 is recorded `unchecked` with its reason;
 *  - SX-3: a task that names a repository-relative path that is absent →
 *    blocker `slice-artifact-missing`, source the task's line;
 *  - SX-4: a declared oracle inside a write scope → blocker `slice-oracle-editable`;
 *  - SX-2: a requirement for failing tests read from prose alone → warning
 *    with its provenance, never a blocker;
 *  - SX-5: no oracle declared → `unchecked` (oracle), refuses nothing;
 *  - SX-0: otherwise → pass, no finding.
 *
 * The finding ids are DATA: `sliceFindingIdsOf` reads them for a ruling that is
 * answered and answers `null` while CQ-155-07 is open (the switch then reads
 * off, F155-FR-011); a ruling that carries other ids names them and only the
 * data changes.
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  SLICE_CHECK_POINT,
  SLICE_CHECK_SCHEMA_ID,
  SLICE_FINDING_CLASSES,
  SLICE_FINDING_IDS,
  SLICE_FINDING_IDS_RULING,
  EXPECTED_RESULT_RULING,
  EXPECTED_RESULT_UNCHECKED_REASON,
  expectedResultReadingOf,
  sliceFindingIdsOf,
} from "../src/slice-check/tables.ts";
import {
  EXPECTED_EXIT_OF_TASK_TEXT,
  PROSE_ASKS_FOR_FAILING_TESTS,
  sliceCheckOf,
  sliceFactsOf,
  type SliceCheckFacts,
  type SliceTaskSource,
  type SliceVerificationDeclaration,
} from "../src/slice-check/slice-check.ts";
import { SLICE_CHECK_TABLE } from "../src/slice-check/tables.ts";

const TASKS_PATH = "specs/001-slice/tasks.md";
const IDS = SLICE_FINDING_IDS;

/** A task of phase 1 as the canonical model reads it, with its phase's scope. */
const task = (id: string, line: number, text: string): SliceTaskSource => ({
  id,
  line,
  path: TASKS_PATH,
  text,
  phase: 1,
  writeScope: ["src/slice/", "tests/slice/"],
});

/** Facts of phase 1 whose every signal is clear except the ones a test sets. */
function clearFacts(over: Partial<SliceCheckFacts> = {}): SliceCheckFacts {
  return {
    phase: 1,
    modelReadable: true,
    expectedResult: { status: "declared", field: "expectedExit" },
    tasks: [],
    verificationDeclarations: [],
    ...over,
  };
}

// The facts `sliceCheckOf` reads are built by `sliceFactsOf` everywhere but in
// these rows, where the signals themselves are under test.
const declaredTask = (signals: Partial<SliceCheckFacts["tasks"][number]> = {}) => ({
  id: "T001",
  line: 7,
  path: TASKS_PATH,
  writeScope: ["src/slice/", "tests/slice/"],
  declaredExpectedExit: 0,
  proseAsksForFailingTests: false,
  namedPaths: [{ path: "src/slice/sum.ts", exists: true }],
  oracles: [{ path: "oracles/sum.json", taskId: "T001", insideAWriteScope: false }],
  ...signals,
});

test("T160 the table: one point, the seven rows SX-0…SX-6, first match in row order", () => {
  assert.equal(SLICE_CHECK_TABLE.id, "launch.slice-check");
  assert.equal(SLICE_CHECK_POINT, "launch.slice-check");
  const rows = SLICE_CHECK_TABLE.rows[SLICE_CHECK_POINT];
  assert.deepEqual(
    rows.map((one) => one.ruleId),
    ["SX-6", "SX-1", "SX-3", "SX-4", "SX-2", "SX-5", "SX-0"],
  );
  assert.deepEqual(Object.keys(SLICE_CHECK_TABLE.points[SLICE_CHECK_POINT].signals ?? {}).sort(), [
    "declaredExpectedNonZeroAgainstGateZero",
    "modelReadable",
    "namedPathAbsent",
    "oracleDeclared",
    "oracleInsideAWriteScope",
    "proseAsksForFailingTests",
  ]);
});

test("T160 the finding ids are data, read for an answered CQ-155-07: null while the row is open", () => {
  assert.equal(sliceFindingIdsOf(null), null, "an open ruling names no id (the switch reads off)");
  assert.deepEqual(sliceFindingIdsOf({ answer: "A", value: null }), {
    redSuite: "slice-requires-red-suite",
    artifactMissing: "slice-artifact-missing",
    oracleEditable: "slice-oracle-editable",
  });
  // A refusal that names other ids: only the data changes.
  assert.deepEqual(
    sliceFindingIdsOf({ answer: "B", value: "slice-red, slice-missing, slice-editable" }),
    { redSuite: "slice-red", artifactMissing: "slice-missing", oracleEditable: "slice-editable" },
  );
  assert.deepEqual(
    sliceFindingIdsOf({ answer: "A", value: "one, two" }),
    {
      redSuite: "slice-requires-red-suite",
      artifactMissing: "slice-artifact-missing",
      oracleEditable: "slice-oracle-editable",
    },
    "a value that does not name three ids is not guessed: the table's data stands",
  );
  // The class of each blocker is an existing error class of F107-FR-040 (F155-FR-061).
  assert.deepEqual(SLICE_FINDING_CLASSES, {
    redSuite: "verification-commands",
    artifactMissing: "open-blocker",
    oracleEditable: "open-blocker",
  });
  assert.equal(SLICE_CHECK_SCHEMA_ID, "specstride.slice-check/1");
});

test("T160 SX-0: a slice that can pass gives the rule SX-0, no finding and nothing unchecked", () => {
  const result = sliceCheckOf(1, clearFacts({ tasks: [declaredTask()] }), IDS);
  assert.deepEqual(result.ruleIds, ["SX-0"]);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.unchecked, []);
  assert.equal(result.schema, SLICE_CHECK_SCHEMA_ID);
});

test("T160 SX-1: a task whose declared expected result is non-zero is a blocker of class verification-commands at the task's line", () => {
  const result = sliceCheckOf(
    1,
    clearFacts({ tasks: [declaredTask({ declaredExpectedExit: 1 })] }),
    IDS,
  );
  assert.deepEqual(result.ruleIds, ["SX-1"]);
  assert.equal(result.findings.length, 1);
  const finding = result.findings[0]!;
  assert.equal(finding.id, `${IDS.redSuite}:T001`);
  assert.equal(finding.ruleId, "SX-1");
  assert.equal(finding.severity, "blocker");
  assert.equal(finding.status, "open");
  assert.equal(finding.errorClass, "verification-commands");
  assert.equal(finding.source.line, 7, "the source is the task's line");
  assert.equal(finding.source.path, TASKS_PATH);
  assert.equal(finding.source.anchor, "T001");
  assert.match(finding.message, /T001/u);
  assert.match(finding.message, /exit 1/u);
  assert.equal(finding.resolution.length > 0, true);
  assert.equal(finding.provenance.table, "launch.slice-check");
  assert.equal(finding.provenance.ruleId, "SX-1");
  assert.equal(finding.provenance.ruling, "CQ-155-07");
});

test("T160 SX-1: a verification declaration whose declared expected result is non-zero is a blocker at the declaration's line", () => {
  const declaration: SliceVerificationDeclaration = {
    id: "unit",
    phase: 1,
    argv: ["node", "--test"],
    provenance: { path: "specs/001-slice/verification-commands.json", line: 4 },
    declaredFields: { expectedExit: 2 },
  };
  const result = sliceCheckOf(
    1,
    clearFacts({
      tasks: [declaredTask()],
      verificationDeclarations: [
        declaration,
        { ...declaration, id: "lint", declaredFields: { expectedExit: 0 } },
      ],
    }),
    IDS,
  );
  assert.deepEqual(result.ruleIds, ["SX-1"]);
  assert.equal(result.findings.length, 1, "the declaration with expected exit 0 writes nothing");
  assert.equal(result.findings[0]?.id, `${IDS.redSuite}:unit`);
  assert.equal(result.findings[0]?.errorClass, "verification-commands");
  assert.equal(result.findings[0]?.source.line, 4);
  assert.equal(result.findings[0]?.source.path, "specs/001-slice/verification-commands.json");
});

test("T160 SX-1 while CQ-155-27 is open: a declaration's expected result is absent, SX-1 is not evaluated over declarations and is recorded unchecked with its reason", () => {
  const unchecked = {
    status: "unchecked" as const,
    reason: "CQ-155-27 is open: the field of the declared expected result is not named",
  };
  const result = sliceCheckOf(
    1,
    clearFacts({
      expectedResult: unchecked,
      tasks: [declaredTask()],
      verificationDeclarations: [
        {
          id: "unit",
          phase: 1,
          argv: [],
          provenance: { path: "p", line: 1 },
          declaredFields: { expectedExit: 3 },
        },
      ],
    }),
    IDS,
  );
  assert.equal(result.ruleIds.includes("SX-1"), false, "SX-1 did not run over the declaration");
  assert.deepEqual(result.ruleIds, ["SX-0"]);
  assert.deepEqual(result.findings, [], "no refusal from an unevaluated check");
  assert.equal(result.unchecked.length, 1);
  assert.equal(result.unchecked[0]?.reason, unchecked.reason);
  assert.equal(result.expectedResultUnchecked, true);
});

test("T160 SX-1 needs no ruling for a TASK: its text's closed form `expected exit <n>` is a declaration, blocker even while CQ-155-27 is open", () => {
  const result = sliceCheckOf(
    1,
    clearFacts({
      expectedResult: { status: "unchecked", reason: "CQ-155-27 is open" },
      tasks: [declaredTask({ declaredExpectedExit: 1 })],
    }),
    IDS,
  );
  assert.deepEqual(result.ruleIds, ["SX-1"]);
  assert.equal(result.findings[0]?.severity, "blocker");
  assert.equal(result.findings[0]?.id, `${IDS.redSuite}:T001`);
  // A task that declares nothing and only asks in prose is the warning, never the blocker.
  const prose = sliceCheckOf(
    1,
    clearFacts({
      expectedResult: { status: "unchecked", reason: "CQ-155-27 is open" },
      tasks: [declaredTask({ declaredExpectedExit: null, proseAsksForFailingTests: true })],
    }),
    IDS,
  );
  assert.deepEqual(prose.ruleIds, ["SX-2"]);
  assert.equal(prose.findings[0]?.severity, "warning");
});

test("T160 SX-2: a requirement for failing tests read from prose alone is a warning with its provenance, never a refusal", () => {
  const result = sliceCheckOf(
    1,
    clearFacts({ tasks: [declaredTask({ proseAsksForFailingTests: true })] }),
    IDS,
  );
  assert.deepEqual(result.ruleIds, ["SX-2"]);
  assert.equal(result.findings.length, 1);
  const finding = result.findings[0]!;
  assert.equal(finding.ruleId, "SX-2");
  assert.equal(finding.severity, "warning");
  assert.equal(finding.errorClass, null);
  assert.equal(finding.source.line, 7);
  assert.equal(finding.provenance.table, "launch.slice-check");
  assert.equal(finding.provenance.read, "prose");
  assert.equal(
    result.findings.some((one) => one.severity === "blocker"),
    false,
    "prose never refuses (F155-FR-058)",
  );
});

test("T160 SX-3: a task that names an absent repository-relative path is an open blocker whose source is the task's line", () => {
  const result = sliceCheckOf(
    1,
    clearFacts({
      tasks: [
        declaredTask({
          id: "T002",
          line: 8,
          namedPaths: [
            { path: "src/slice/sum.ts", exists: true },
            { path: "src/slice/absent-module.ts", exists: false },
          ],
        }),
      ],
    }),
    IDS,
  );
  assert.deepEqual(result.ruleIds, ["SX-3"]);
  assert.equal(result.findings.length, 1, "a path the repository holds writes nothing");
  const finding = result.findings[0]!;
  assert.equal(finding.id, `${IDS.artifactMissing}:T002`);
  assert.equal(finding.severity, "blocker");
  assert.equal(finding.errorClass, "open-blocker");
  assert.equal(finding.source.line, 8);
  assert.equal(finding.source.anchor, "T002");
  assert.match(finding.message, /src\/slice\/absent-module\.ts/u);
});

test("T160 SX-4: a declared oracle inside a write scope the proposer receives is an open blocker; outside, nothing", () => {
  const inside = sliceCheckOf(
    1,
    clearFacts({
      tasks: [
        declaredTask({
          oracles: [{ path: "tests/slice/oracle.json", taskId: "T001", insideAWriteScope: true }],
        }),
      ],
    }),
    IDS,
  );
  assert.deepEqual(inside.ruleIds, ["SX-4"]);
  assert.equal(inside.findings[0]?.id, `${IDS.oracleEditable}:T001`);
  assert.equal(inside.findings[0]?.severity, "blocker");
  assert.equal(inside.findings[0]?.errorClass, "open-blocker");
  assert.match(inside.findings[0]?.message, /tests\/slice\/oracle\.json/u);
  const outside = sliceCheckOf(1, clearFacts({ tasks: [declaredTask()] }), IDS);
  assert.deepEqual(outside.findings, []);
});

test("T160 SX-5: no oracle declared is unchecked with its reason and refuses nothing", () => {
  const result = sliceCheckOf(1, clearFacts({ tasks: [declaredTask({ oracles: [] })] }), IDS);
  assert.deepEqual(result.ruleIds, ["SX-5"]);
  assert.deepEqual(result.findings, []);
  assert.equal(result.unchecked.length, 1);
  assert.equal(result.unchecked[0]?.check, "oracle");
  assert.match(result.unchecked[0]?.reason, /no oracle/u);
});

test("T160 SX-6: an unreadable canonical model is unchecked with its reason, no refusal, and no other row runs", () => {
  const result = sliceCheckOf(
    1,
    clearFacts({
      modelReadable: false,
      modelUnreadableReason: "tasks.md: the canonical model refused the text",
      tasks: [declaredTask({ declaredExpectedExit: 1 })],
    }),
    IDS,
  );
  assert.deepEqual(result.ruleIds, ["SX-6"]);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.unchecked, [
    { check: "model", reason: "tasks.md: the canonical model refused the text" },
  ]);
});

test("T160 the record of a phase is the `specstride.slice-check/1` shape: the phase, the rule ids, the unchecked reasons", () => {
  const result = sliceCheckOf(
    3,
    clearFacts({ phase: 3, tasks: [declaredTask({ oracles: [] })] }),
    IDS,
  );
  assert.equal(result.phase, 3);
  assert.equal(result.schema, SLICE_CHECK_SCHEMA_ID);
  assert.deepEqual(Object.keys(result.recordOf()).sort(), ["phase", "ruleIds", "unchecked"]);
  assert.deepEqual(result.recordOf().ruleIds, ["SX-5"]);
});

test("T160 sliceFactsOf: the declared expected result, the prose, the named paths through `exists`, the oracles and the scopes", () => {
  const tasks = [
    task(
      "T001",
      7,
      "Run `node tests/slice/red.mjs` — expected exit 1 (the suite is red by design)",
    ),
    task(
      "T002",
      8,
      "Extend `src/slice/absent-module.ts`, which this task names and the tree does not hold",
    ),
    task(
      "T003",
      9,
      "Write the failing tests of `src/slice/sum.ts` first; they must fail before T004",
    ),
    task("T004", 10, "Make `src/slice/sum.ts` pass the oracle `tests/slice/oracle.json`"),
  ];
  const plan: readonly SliceVerificationDeclaration[] = [
    {
      id: "unit",
      phase: 1,
      argv: ["node", "--test"],
      provenance: { path: "specs/001-slice/verification-commands.json", line: 3 },
      declaredFields: { expectedExit: "1", timeoutSec: 60 },
    },
  ];
  const asked: string[] = [];
  const exists = (path: string): boolean => {
    asked.push(path);
    return path !== "src/slice/absent-module.ts";
  };
  const facts = sliceFactsOf(tasks, plan, exists, [
    { taskId: "T004", path: "tests/slice/oracle.json" },
    { taskId: "T009", path: "elsewhere/oracle.json" },
  ]);
  assert.equal(facts.phase, 1);
  assert.equal(facts.modelReadable, true);
  assert.equal(
    facts.expectedResult.status,
    "field-unnamed",
    "no field exists today: the fact is absent until CQ-155-27 names one",
  );
  // The declared expected result of a task's text.
  assert.equal(facts.tasks[0]?.declaredExpectedExit, 1);
  assert.equal(facts.tasks[1]?.declaredExpectedExit, null);
  // Prose.
  assert.deepEqual(
    facts.tasks.map((one) => one.proseAsksForFailingTests),
    [false, false, true, false],
  );
  // The named paths, each through the port, in the order of the text, without repeats.
  assert.deepEqual(facts.tasks[1]?.namedPaths, [
    { path: "src/slice/absent-module.ts", exists: false },
  ]);
  assert.deepEqual(facts.tasks[2]?.namedPaths, [{ path: "src/slice/sum.ts", exists: true }]);
  assert.deepEqual(facts.tasks[0]?.namedPaths, [{ path: "tests/slice/red.mjs", exists: true }]);
  assert.equal(asked.includes("src/slice/absent-module.ts"), true);
  // The oracles: the declared one of the task, inside the phase's scope `tests/slice/`.
  assert.deepEqual(facts.tasks[3]?.oracles, [
    { path: "tests/slice/oracle.json", taskId: "T004", insideAWriteScope: true },
  ]);
  assert.deepEqual(facts.tasks[2]?.oracles, []);
  // The verification declarations, as the plan holds them.
  assert.equal(facts.verificationDeclarations.length, 1);
  assert.equal(facts.verificationDeclarations[0]?.declaredFields.expectedExit, "1");
  // The write scopes travel with each task.
  assert.deepEqual(facts.tasks[0]?.writeScope, ["src/slice/", "tests/slice/"]);
});

test("T160 sliceFactsOf: a task whose phase declares no scope leaves nothing out — the whole tree is the proposer's", () => {
  const [facts] = [
    sliceFactsOf(
      [{ ...task("T004", 10, "match `oracles/sum.json`"), writeScope: undefined }],
      [],
      () => true,
      [{ taskId: "T004", path: "oracles/sum.json" }],
    ),
  ];
  assert.equal(facts.tasks[0]?.oracles[0]?.insideAWriteScope, true);
  assert.deepEqual(facts.tasks[0]?.namedPaths, [{ path: "oracles/sum.json", exists: true }]);
});

test("T160 the two closed readers of the task text", () => {
  assert.equal(EXPECTED_EXIT_OF_TASK_TEXT("Run `x` — expected exit 1"), 1);
  assert.equal(EXPECTED_EXIT_OF_TASK_TEXT("Run `x`: expected result: 2"), 2);
  assert.equal(EXPECTED_EXIT_OF_TASK_TEXT("Run `x`"), null);
  assert.equal(EXPECTED_EXIT_OF_TASK_TEXT("Run `x` — expected exit 0"), 0);
  assert.equal(EXPECTED_EXIT_OF_TASK_TEXT("the expected exit is 4"), 4);
  assert.equal(PROSE_ASKS_FOR_FAILING_TESTS("Write the failing tests of x first"), true);
  assert.equal(PROSE_ASKS_FOR_FAILING_TESTS("Add tests that must fail before the fix"), true);
  assert.equal(PROSE_ASKS_FOR_FAILING_TESTS("Write src/a.ts"), false);
  assert.equal(PROSE_ASKS_FOR_FAILING_TESTS("the suite is red by design"), false);
});

test("T160 expectedResultReadingOf: CQ-155-27 null → unchecked with its reason; a value naming a field → declared; any other answer → unchecked naming no field", () => {
  assert.deepEqual(expectedResultReadingOf(null), {
    status: "unchecked",
    reason: EXPECTED_RESULT_UNCHECKED_REASON,
  });
  assert.match(EXPECTED_RESULT_UNCHECKED_REASON, /CQ-155-27/u);
  assert.deepEqual(expectedResultReadingOf({ answer: "A", value: "expectedExit" }), {
    status: "declared",
    field: "expectedExit",
  });
  const other = expectedResultReadingOf({ answer: "B", value: null });
  assert.equal(other.status, "unchecked");
  assert.match(other.reason, /names no field/u);
  assert.equal(EXPECTED_RESULT_RULING, "CQ-155-27");
  assert.equal(SLICE_FINDING_IDS_RULING, "CQ-155-07");
});
