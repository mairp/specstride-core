/**
 * T161/T162 — THE SLICE CHECK of spec 155 (US7; F155-FR-056…-062, -003, -007):
 * a slice that cannot pass is refused at validation, before any model call.
 *
 * Two pure functions over the canonical model's task text:
 *
 * - `sliceFactsOf(tasks, verificationPlan, exists, declaredOracles?)` derives
 *   the FACTS of one phase: the declared expected result of each task text and
 *   of each verification declaration (the field CQ-155-27 names — none exists
 *   today, so the fact is absent until the ruling names one), a prose request
 *   for failing tests, the repository-relative paths a task names and whether
 *   each exists (through the port `exists`, never a guess of a base), the
 *   declared oracles and the write scopes.
 * - `sliceCheckOf(phase, facts, findingIds?)` decides over the pure table
 *   `SLICE_CHECK_TABLE` (SX-0…SX-6) and returns the findings in F107's finding
 *   shape with severity, class, source line and provenance.
 *
 * Rows (plan.md "Rule-id sets"): SX-6 model unreadable → `unchecked`; SX-1 a
 * declared expected non-zero result against a gate that requires exit 0 →
 * blocker, class `verification-commands`; SX-3 a named path that is absent →
 * blocker, class `open-blocker`, source the task's line; SX-4 a declared oracle
 * inside a write scope → blocker; SX-2 a requirement for failing tests read
 * from prose alone → warning with its provenance, never a refusal; SX-5 no
 * oracle declared → `unchecked`; SX-0 otherwise → pass.
 *
 * The table decides with FIRST MATCH in row order: one task is one evaluation,
 * the rule that fires is the task's decision (a task that declares a red suite
 * is not re-judged for the paths it names). The findings of a phase are the
 * decisions of its declarations and of its tasks; the phase's own record holds
 * the rule ids that fired and the unchecked reasons.
 *
 * Core purity: no file-system module, no process, no clock. The one fact this
 * module cannot compute — whether a path exists — arrives as the port `exists`.
 * Nothing here reads a ruling, a switch or a file: the composition root hands
 * the finding ids (`sliceFindingIdsOf`) and the state of CQ-155-27 in.
 */
import { evaluateTable, loadTable, type LoadedTable } from "@specstride/kernel";
import { prefixCoversPath } from "../parallel/audits.ts";
import {
  SLICE_CHECK_POINT,
  SLICE_CHECK_SCHEMA_ID,
  SLICE_FINDING_CLASSES,
  SLICE_FINDING_IDS,
  SLICE_FINDING_IDS_RULING,
  SLICE_CHECK_TABLE,
  type SliceFindingIds,
} from "./tables.ts";

/** The rule ids of the SX table. */
export type SliceRuleId = "SX-0" | "SX-1" | "SX-2" | "SX-3" | "SX-4" | "SX-5" | "SX-6";

/** An error class of F107-FR-040 a slice blocker belongs to (F155-FR-061). */
export type SliceErrorClass = "verification-commands" | "open-blocker";

/**
 * The declared expected result of a VERIFICATION DECLARATION (T162; CQ-155-27):
 *
 * - `field-unnamed`: no field exists today and the row is open — the fact is
 *   absent (what `sliceFactsOf` answers);
 * - `unchecked`: the composition root records SX-1 `unchecked` with the reason
 *   (the row is open, or its answer names no field);
 * - `declared`: the ruling names a field (its `value`), read from each
 *   verification declaration's declared fields.
 *
 * A TASK TEXT's closed form (`expected exit <n>`) is a declaration of the
 * task itself and needs no ruling: SX-1 reads it directly (F155-FR-058).
 */
export type ExpectedResultReading =
  | { readonly status: "field-unnamed" }
  | { readonly status: "unchecked"; readonly reason: string }
  | { readonly status: "declared"; readonly field: string };

/** One task as the canonical model reads it, with its phase's write scope. */
export type SliceTaskSource = {
  readonly id: string;
  /** The line of the task in its task list (1-based). */
  readonly line: number;
  /** The task list's path, relative to the repository root. */
  readonly path: string;
  readonly text: string;
  readonly phase: number;
  /** The declared write scope of the phase (path prefixes); absent → the whole tree. */
  readonly writeScope?: readonly string[] | undefined;
};

/** One verification declaration of the plan, with the fields it declares. */
export type SliceVerificationDeclaration = {
  readonly id: string;
  readonly phase: number;
  readonly argv: readonly string[];
  readonly provenance: { readonly path: string; readonly line: number };
  /** Every other field of the declaration, as the plan holds it. */
  readonly declaredFields: Readonly<Record<string, unknown>>;
};

/** The facts of one task. */
export type SliceTaskFacts = {
  readonly id: string;
  readonly line: number;
  readonly path: string;
  readonly writeScope: readonly string[];
  /** The expected exit the task text declares, or `null` where it declares none. */
  readonly declaredExpectedExit: number | null;
  readonly proseAsksForFailingTests: boolean;
  /** The repository-relative paths the text names, each with whether it exists. */
  readonly namedPaths: readonly { readonly path: string; readonly exists: boolean }[];
  /** The oracles declared for the task, each with whether it lies inside a scope. */
  readonly oracles: readonly {
    readonly path: string;
    readonly taskId: string;
    readonly insideAWriteScope: boolean;
  }[];
};

/** What the slice check is told about one phase. */
export type SliceCheckFacts = {
  readonly phase: number;
  /** False where the canonical model cannot be read (`modelUnreadableReason` says why). */
  readonly modelReadable: boolean;
  readonly modelUnreadableReason?: string | undefined;
  /** How the declared expected result is read (CQ-155-27). */
  readonly expectedResult: ExpectedResultReading;
  readonly tasks: readonly SliceTaskFacts[];
  readonly verificationDeclarations: readonly SliceVerificationDeclaration[];
};

/** The provenance of a slice finding: the table, the rule, the ruling, the read. */
export type SliceProvenance = {
  readonly feature: "155";
  readonly table: "launch.slice-check";
  readonly tableVersion: string;
  readonly ruleId: SliceRuleId;
  /** The ruling row the finding ids depend on (CQ-155-07). */
  readonly ruling: typeof SLICE_FINDING_IDS_RULING;
  /** What the rule read: the canonical model's task text, a declaration, or prose. */
  readonly read: "task-text" | "verification-declaration" | "prose";
};

/** One finding, in F107's finding shape with its class (F155-FR-061). */
export type SliceFinding = {
  /** `<finding id>:<task id>` or `<finding id>:<declaration id>` (finding ids are unique in a contract). */
  readonly id: string;
  readonly ruleId: SliceRuleId;
  readonly severity: "blocker" | "warning";
  readonly status: "open";
  readonly message: string;
  readonly source: { readonly anchor: string; readonly line: number; readonly path: string };
  readonly resolution: string;
  /** The error class of a blocker; a warning has none. */
  readonly errorClass: SliceErrorClass | null;
  readonly provenance: SliceProvenance;
};

/** One unchecked check with its reason (refuses nothing; F155-FR-060, -007). */
export type SliceUnchecked = {
  /** `model`: SX-6, or a fact the model's text cannot give (SX-1 while CQ-155-27 is open); `oracle`: SX-5. */
  readonly check: "oracle" | "model";
  readonly reason: string;
};

/** The result of the check over one phase. */
export type SliceCheckResult = {
  readonly schema: typeof SLICE_CHECK_SCHEMA_ID;
  readonly phase: number;
  /** The rule ids that decided, in the table's order. */
  readonly ruleIds: readonly SliceRuleId[];
  readonly findings: readonly SliceFinding[];
  readonly unchecked: readonly SliceUnchecked[];
  /** True where SX-1 was not evaluated (CQ-155-27 open). */
  readonly expectedResultUnchecked: boolean;
  /** The phase's entry of the contract's `sliceCheck` block (`specstride.slice-check/1`). */
  recordOf(): {
    readonly phase: number;
    readonly ruleIds: readonly SliceRuleId[];
    readonly unchecked: readonly { readonly check: "oracle" | "model"; readonly reason: string }[];
  };
};

const LOADED: LoadedTable = loadTable(SLICE_CHECK_TABLE);

/**
 * The expected exit a task text DECLARES: the closed form `expected exit <n>`
 * (`expected result`, `expected exit code`, with or without a colon). Nothing
 * else in a prose text is a declaration (F155-FR-058: prose alone is a warning).
 */
const EXPECTED_EXIT =
  /\bexpected[ \t]+(?:exit[ \t]+code|exit|result)[ \t]*(?:is[ \t]+)?[:=]?[ \t]*(\d{1,3})\b/i;

/** The expected exit a task text declares, or `null` where it declares none. */
export function expectedExitOfTheTaskText(text: string): number | null {
  const found = EXPECTED_EXIT.exec(text);
  return found === null ? null : Number.parseInt(found[1] as string, 10);
}

/**
 * A request for failing tests read from prose alone: the closed list of
 * phrases (`failing test(s)`, `tests must/should/shall/will fail`, `red
 * suite`, `test-driven`, `fail(s/ing) first`).
 */
const PROSE_FOR_FAILING_TESTS =
  /\b(?:failing[ \t]+tests?|tests?\b[^.\n;]{0,40}?\b(?:must|should|shall|will)[ \t]+fail|red[- \t]+suite|test[- \t]+driven|fail(?:s|ing)?[ \t]+first)\b/i;

/** True where a task text asks for failing tests in prose. */
export function proseAsksForFailingTests(text: string): boolean {
  return PROSE_FOR_FAILING_TESTS.test(text);
}

// The names of T160's test (the readers are exported under these names too).
export const EXPECTED_EXIT_OF_TASK_TEXT = expectedExitOfTheTaskText;
export const PROSE_ASKS_FOR_FAILING_TESTS = proseAsksForFailingTests;

/**
 * The repository-relative paths a task text names: the path-like tokens of
 * 142's reader (`layer-parallel/src/scope.ts` `PATH_LIKE`: at least one
 * separator, letters, digits, `.`, `_`, `-`), without a scheme, without
 * repeats, in the order of the text. F155-FR-059: a path is read, never guessed.
 */
const PATH_LIKE = /[A-Za-z0-9._][A-Za-z0-9._\-/]*\/[A-Za-z0-9._\-/]*[A-Za-z0-9._-]/g;

/** The repository-relative paths a task text names, in the order of the text. */
export function repositoryPathsNamedBy(text: string): readonly string[] {
  const out: string[] = [];
  for (const match of text.matchAll(PATH_LIKE)) {
    const token = match[0];
    const at = match.index ?? 0;
    if (text.slice(Math.max(0, at - 3), at).endsWith("://") || token.includes("://")) continue;
    if (token.split("/").includes("..")) continue;
    if (!out.includes(token)) out.push(token);
  }
  return Object.freeze(out);
}

/**
 * The scopes of a phase as normalised prefixes (a trailing separator removed,
 * F142-FR-009); an absent list is the whole tree.
 */
function normalisedScopesOf(writeScope: readonly string[] | undefined): readonly string[] {
  if (writeScope === undefined || writeScope.length === 0) return [""];
  return writeScope.map((prefix) => prefix.replace(/^\.\//u, "").replace(/\/+$/u, ""));
}

/**
 * T162 — the facts of one phase from its tasks and its verification plan.
 *
 * `tasks` are the phase's tasks as the canonical model reads them (the grammar
 * owner, F107-FR-007); `verificationPlan` its declared commands with the fields
 * the plan holds; `exists` the port that says whether a repository-relative
 * path is there (a file or a directory) — existence is read, never guessed;
 * `declaredOracles` the oracles the plan declares, by task id.
 *
 * The declared expected result: a task text's closed form is read here; a
 * verification declaration's is read only from the field CQ-155-27 names, and
 * no such field exists today — every declared field is kept, the fact itself
 * is absent (`expectedResult.status === "field-unnamed"`) until the ruling
 * names one.
 */
export function sliceFactsOf(
  tasks: readonly SliceTaskSource[],
  verificationPlan: readonly SliceVerificationDeclaration[],
  exists: (path: string) => boolean,
  declaredOracles: readonly { readonly taskId: string; readonly path: string }[] = [],
): SliceCheckFacts {
  const phase = tasks[0]?.phase ?? verificationPlan[0]?.phase ?? 1;
  const taskFacts: SliceTaskFacts[] = tasks.map((one) => {
    const scopes = normalisedScopesOf(one.writeScope);
    return {
      id: one.id,
      line: one.line,
      path: one.path,
      writeScope: one.writeScope ?? [],
      declaredExpectedExit: expectedExitOfTheTaskText(one.text),
      proseAsksForFailingTests: proseAsksForFailingTests(one.text),
      namedPaths: repositoryPathsNamedBy(one.text).map((path) => ({
        path,
        exists: exists(path),
      })),
      oracles: declaredOracles
        .filter((oracle) => oracle.taskId === one.id)
        .map((oracle) => ({
          path: oracle.path,
          taskId: one.id,
          insideAWriteScope: scopes.some((prefix) => prefixCoversPath(prefix, oracle.path)),
        })),
    };
  });
  return {
    phase,
    modelReadable: true,
    expectedResult: { status: "field-unnamed" },
    tasks: taskFacts,
    verificationDeclarations: verificationPlan.filter((one) => one.phase === phase),
  };
}

/** The expected exit a declaration declares under the reading in force, or `null`. */
function declaredExitOf(
  declaration: SliceVerificationDeclaration,
  reading: ExpectedResultReading,
): number | null {
  if (reading.status !== "declared") return null;
  const value = declaration.declaredFields[reading.field];
  if (typeof value === "number" && Number.isInteger(value)) return value;
  if (typeof value === "string" && /^-?\d{1,3}$/.test(value.trim()))
    return Number.parseInt(value, 10);
  return null;
}

/** True where the declared expected result is non-zero against a gate that requires exit 0. */
function asksForARedSuite(exit: number | null): boolean {
  return exit !== null && exit !== 0;
}

const RESOLUTIONS: Readonly<Record<"SX-1" | "SX-2" | "SX-3" | "SX-4", string>> = Object.freeze({
  "SX-1":
    "Declare the command with expected exit 0, or move the failing expectation out of the gate: a gate requires exit 0.",
  "SX-2":
    "Declare the failing tests as a verification command with expected exit 0 at launch, or state no requirement in prose.",
  "SX-3": "Create the artifact before launch, or name one the repository holds.",
  "SX-4": "Declare the oracle outside every write scope the proposer receives.",
});

function findingOf(input: {
  readonly ruleId: "SX-1" | "SX-2" | "SX-3" | "SX-4";
  readonly id: string;
  readonly message: string;
  readonly source: SliceFinding["source"];
  readonly read: SliceProvenance["read"];
  readonly ids: SliceFindingIds;
}): SliceFinding {
  const { ruleId } = input;
  const key =
    ruleId === "SX-1" || ruleId === "SX-2"
      ? "redSuite"
      : ruleId === "SX-3"
        ? "artifactMissing"
        : "oracleEditable";
  const provenance: SliceProvenance = {
    feature: "155",
    table: SLICE_CHECK_POINT,
    tableVersion: SLICE_CHECK_TABLE.version,
    ruleId,
    ruling: SLICE_FINDING_IDS_RULING,
    read: input.read,
  };
  return {
    id: `${input.ids[key]}:${input.id}`,
    ruleId,
    severity: ruleId === "SX-2" ? "warning" : "blocker",
    status: "open",
    // The message carries its provenance (F155-FR-062): every line that
    // prints a finding names its rule, its read, its ruling and its table.
    message: `${input.message} [${provenanceLineOf(provenance)}]`,
    source: input.source,
    resolution: RESOLUTIONS[ruleId],
    errorClass: ruleId === "SX-2" ? null : SLICE_FINDING_CLASSES[key],
    provenance,
  };
}

/** The provenance of a finding as one line prints it: `<table> <rule>; read …; ruling …; table <version>`. */
export function provenanceLineOf(provenance: SliceProvenance): string {
  return `${provenance.table} ${provenance.ruleId}; read ${provenance.read}; ruling ${provenance.ruling}; table ${provenance.tableVersion}`;
}

/** The marker a slice finding's message ends with: `[<table> <rule>; …]`. */
export const SLICE_FINDING_MARKER = "launch.slice-check" as const;

/** True where a text carries the marker of a slice finding of one rule (`SX-1`, …). */
export function isASliceFindingText(text: string, ruleId?: SliceRuleId): boolean {
  const found = /\[launch\.slice-check (SX-[0-6]);/.exec(text);
  return found !== null && (ruleId === undefined || found[1] === ruleId);
}

const ORDER: readonly SliceRuleId[] = ["SX-0", "SX-1", "SX-2", "SX-3", "SX-4", "SX-5", "SX-6"];

/**
 * F155-FR-057, -061, -003 — the slice check of one phase over
 * `SLICE_CHECK_TABLE`. `findingIds` are the ids in force (`sliceFindingIdsOf`
 * of an answered CQ-155-07); a `null` means the ruling is open, and the check
 * does not run (the switch reads off): a `null` is refused, never guessed.
 *
 * The order: SX-6 over the phase (an unreadable model ends the check, nothing
 * is refused); SX-1 over each verification declaration; the table over each
 * task in turn (its first match is its decision); SX-5 or SX-0 over the phase.
 */
export function sliceCheckOf(
  phase: number,
  facts: SliceCheckFacts,
  findingIds: SliceFindingIds | null = SLICE_FINDING_IDS,
): SliceCheckResult {
  if (findingIds === null) {
    throw new TypeError(
      "the slice check needs the finding ids of an answered CQ-155-07 (sliceFindingIdsOf answered null)",
    );
  }
  const decide = (signals: Record<string, unknown>): SliceRuleId =>
    evaluateTable(LOADED, SLICE_CHECK_POINT, {
      modelReadable: true,
      declaredExpectedNonZeroAgainstGateZero: false,
      proseAsksForFailingTests: false,
      namedPathAbsent: false,
      oracleDeclared: false,
      oracleInsideAWriteScope: false,
      ...signals,
    }).ruleId as SliceRuleId;

  const unchecked: SliceUnchecked[] = [];
  if (!facts.modelReadable) {
    const reason = facts.modelUnreadableReason ?? "the canonical model cannot be read";
    const ruleId = decide({ modelReadable: false });
    unchecked.push({ check: "model", reason });
    return resultOf(phase, [ruleId], [], unchecked, false);
  }

  const findings: SliceFinding[] = [];
  const fired = new Set<SliceRuleId>();

  // SX-1 over the verification declarations — only under a reading that names
  // the field. While CQ-155-27 is open the fact is absent: recorded, never refused.
  let expectedResultUnchecked = false;
  if (facts.expectedResult.status === "unchecked") {
    expectedResultUnchecked = true;
    unchecked.push({
      // The schema's closed `check` set holds `oracle` and `model` only: the
      // unreadable fact is recorded under `model` with its reason, which names
      // the row (CQ-155-27) and the rule it holds back (SX-1).
      check: "model",
      reason: facts.expectedResult.reason,
    });
  }
  for (const declaration of facts.verificationDeclarations) {
    const exit = declaredExitOf(declaration, facts.expectedResult);
    if (!asksForARedSuite(exit)) continue;
    const ruleId = decide({ declaredExpectedNonZeroAgainstGateZero: true }) as "SX-1";
    fired.add(ruleId);
    findings.push(
      findingOf({
        ruleId,
        id: declaration.id,
        message:
          `the verification declaration ${declaration.id} of phase ${String(phase)} declares an expected exit ` +
          `${String(exit)} against a gate that requires exit 0: the slice cannot pass`,
        source: {
          anchor: declaration.id,
          line: declaration.provenance.line,
          path: declaration.provenance.path,
        },
        read: "verification-declaration",
        ids: findingIds,
      }),
    );
  }

  // The table over each task: the first match in row order is its decision.
  for (const task of facts.tasks) {
    // The task's own declared expected result (its text's closed form) is a
    // declaration, whatever CQ-155-27 says about verification declarations.
    const declaredNonZero = asksForARedSuite(task.declaredExpectedExit);
    const proseOnly = task.proseAsksForFailingTests;
    const ruleId = decide({
      declaredExpectedNonZeroAgainstGateZero: declaredNonZero,
      proseAsksForFailingTests: proseOnly,
      namedPathAbsent: task.namedPaths.some((one) => !one.exists),
      oracleDeclared: task.oracles.length > 0,
      oracleInsideAWriteScope: task.oracles.some((one) => one.insideAWriteScope),
    });
    // SX-0 (nothing the task declares), SX-5 and SX-6 are the phase's rows here.
    if (ruleId === "SX-0" || ruleId === "SX-5" || ruleId === "SX-6") continue;
    const decided = ruleId as "SX-1" | "SX-2" | "SX-3" | "SX-4";
    fired.add(decided);
    const source = { anchor: task.id, line: task.line, path: task.path };
    if (decided === "SX-1") {
      findings.push(
        findingOf({
          ruleId: decided,
          id: task.id,
          message:
            `the task ${task.id} of phase ${String(phase)} declares an expected exit ` +
            `${String(task.declaredExpectedExit)} against a gate that requires exit 0: the slice cannot pass`,
          source,
          read: "task-text",
          ids: findingIds,
        }),
      );
    } else if (decided === "SX-2") {
      findings.push(
        findingOf({
          ruleId: decided,
          id: task.id,
          message:
            `the task ${task.id} of phase ${String(phase)} asks for failing tests in prose and declares ` +
            `nothing: a requirement read from prose alone is a warning, never a refusal`,
          source,
          read: "prose",
          ids: findingIds,
        }),
      );
    } else if (decided === "SX-3") {
      const absent = task.namedPaths.filter((one) => !one.exists).map((one) => one.path);
      findings.push(
        findingOf({
          ruleId: decided,
          id: task.id,
          message:
            `the task ${task.id} of phase ${String(phase)} names ${absent.join(", ")}, ` +
            `which the repository does not hold`,
          source,
          read: "task-text",
          ids: findingIds,
        }),
      );
    } else {
      const inside = task.oracles.filter((one) => one.insideAWriteScope);
      const scopes = normalisedScopesOf(task.writeScope);
      const scope = inside
        .map((one) =>
          (scopes.length === 1 && scopes[0] === ""
            ? task.writeScope
            : scopes.filter((prefix) => prefixCoversPath(prefix, one.path))
          ).join(", "),
        )
        .join("; ");
      findings.push(
        findingOf({
          ruleId: decided,
          id: task.id,
          message:
            `the task ${task.id} of phase ${String(phase)} has a declared oracle inside a write scope the ` +
            `proposer receives: ${inside.map((one) => `${one.path} (${scope})`).join(", ")}`,
          source,
          read: "task-text",
          ids: findingIds,
        }),
      );
    }
  }

  // The phase: no oracle declared is unchecked (SX-5); otherwise the pass (SX-0).
  const oracleDeclared = facts.tasks.some((one) => one.oracles.length > 0);
  // SX-0, the pass, is the phase's rule only where nothing else fired.
  const phaseRule = decide({ oracleDeclared });
  if (phaseRule !== "SX-0" || fired.size === 0) fired.add(phaseRule);
  if (phaseRule === "SX-5") {
    unchecked.push({
      check: "oracle",
      reason: `phase ${String(phase)}: no oracle is declared for its tasks, so an editable oracle was not checked`,
    });
  }
  return resultOf(
    phase,
    ORDER.filter((one) => fired.has(one)),
    findings,
    unchecked,
    expectedResultUnchecked,
  );
}

function resultOf(
  phase: number,
  ruleIds: readonly SliceRuleId[],
  findings: readonly SliceFinding[],
  unchecked: readonly SliceUnchecked[],
  expectedResultUnchecked: boolean,
): SliceCheckResult {
  const recordUnchecked = unchecked.map((one) => ({ check: one.check, reason: one.reason }));
  return Object.freeze({
    schema: SLICE_CHECK_SCHEMA_ID,
    phase,
    ruleIds: Object.freeze([...ruleIds]),
    findings: Object.freeze([...findings]),
    unchecked: Object.freeze([...unchecked]),
    expectedResultUnchecked,
    recordOf: () => ({
      phase,
      ruleIds: [...ruleIds],
      unchecked: recordUnchecked.map((one) => ({ ...one })),
    }),
  });
}
