/**
 * T066 — the completion of the draft (F107-FR-041; F107-SC-008), called by the
 * judgment exchange (T023) when the last open answer is recorded, or when the
 * draft has no judgment item at all.
 *
 * A PURE function: it takes the draft, the answers and the inventory facts and
 * returns the completed draft, the documents to write and the findings; equal
 * inputs give equal bytes. It writes nothing itself.
 *
 * (a) STAGES — one stage of kind `specstride` per feature, in feature order,
 *     with the members of data-model.md; the action and the resume action are
 *     the engine's real argv `["specstride", "run"]` and nothing else (the
 *     engine of this product takes no `--feature`/`--tasks` flags: the feature
 *     is pinned by the runtime, not by the contract); the working directory
 *     is the repository root as `.`; the postconditions are never empty
 *     (F107-FR-041a); the recovery is one stage attempt.
 * (b) PRECONDITIONS — one for every prerequisite candidate answered `mapped`,
 *     on the stage of the feature the candidate's provenance names, of the
 *     timing the answer settled (a file that is present is checked at
 *     preflight); a prerequisite answered `optional` writes none; a
 *     prerequisite that is PRESENT writes one too — a present file is a fact
 *     the stage checks, which is what the strict rule of the unchecked
 *     prerequisite asks (F107-FR-017).
 * (c) COVERAGE — a task in a phase keeps `specstride-phase:<n>` and is
 *     settled by fact (CQ-036; F107-FR-041d): an unticked task gets the
 *     producer `stage:<id>` of the stage of its feature, the disposition
 *     `mapped` and that stage id; a ticked task gets the producer `existing`,
 *     the disposition `mapped` and that stage id; the verification ids of a
 *     task entry are the ids of the declared commands of its phase; a task in
 *     no phase is settled only by the answer of its `classify-obligation`
 *     item; a declared command answered `specstride-phase:<n>` is settled
 *     with the stage of that phase.
 * (d) FINDINGS — the prerequisite answered `keep-blocker` and the answer
 *     `keep-blocker` of a `resolve-blocker` item write an open blocker with
 *     the answer's provenance (F107-FR-041e); every other item's answer is
 *     recorded with its provenance; the bootstrap finding is resolved, with a
 *     resolution that names the completion.
 * (e) DOCUMENTS — the verification-commands document of every feature that
 *     declared at least one command, to be written by the command under
 *     `feature:<slug>:verification:commands` (T067).
 *
 * The host writes nothing: the completion runs inside the CLI.
 */
import { relative, sep } from "node:path";

import type { LaunchContractDraft, CoverageEntry, DraftFinding } from "./build.ts";
import { BOOTSTRAP_FINDING_ID, timingOf } from "./build.ts";
import type { SourceRecord } from "../inventory/sources.ts";
// T163 (feature 155) — the types of the pure slice check of core; a TYPE
// import only: pipeline takes no run-time dependency on core here, the
// caller hands the results in (as it hands the oracles of T156).
import type {
  SliceCheckResult,
  SliceFinding,
} from "../../../../core/src/slice-check/slice-check.ts";
import type { StageKindRegistry } from "../../kinds/registry.ts";
import { idFromName } from "../inventory/features.ts";
import { contractStateName } from "../layout.ts";
import type { VerificationCommandsDocument } from "./verification-commands.ts";
import {
  DECLARED_ORACLE_SOURCE_KIND,
  oracleDeclarationOf,
  type OracleDeclaration,
  type OracleDeclarationRecord,
} from "./oracles.ts";
import {
  verificationCommandsLogicalName,
  physicalStatePath,
  verificationCommandsDocument,
} from "./verification-commands.ts";

/** The kind of the stage the completion writes (the closed set of feature 123). */
export const SPECSTRIDE_STAGE_KIND = "specstride" as const;

/** The resolved status of the bootstrap finding. */
export const BOOTSTRAP_RESOLUTION =
  "Resolved by the completion of the draft: the stages, the coverage and the verification are settled.";

/** The answers the completion reads, as the judgment record holds them. */
export type AnswerRecord = NonNullable<
  LaunchContractDraft["inventory"]["judgment"]
>["answers"][number];

/** What the completion returns: the draft and the documents to write. */
export type CompletionResult = {
  readonly draft: CompletedDraft;
  readonly documents: readonly VerificationCommandsDocument[];
};

/** The facts the completion needs beyond the draft. */
export type CompletionInput = {
  readonly draft: LaunchContractDraft;
  readonly registry: StageKindRegistry;
  /**
   * The resolved value of `derive.stageTimeoutSec` (user configuration, the
   * environment or a flag — never the comment, F107-FR-035), in seconds;
   * absent → the default of 86,400 (F107-FR-041a (a)).
   */
  readonly stageTimeoutSec?: number;
  readonly declaredCommands: readonly {
    readonly id: string;
    readonly argv: readonly string[];
    readonly phase: number;
    readonly timeLimitMs: number;
    readonly cwd?: string;
    readonly env?: Readonly<Record<string, string>>;
    readonly undeclaredBecauseOfScopes: readonly string[];
    readonly feature: string;
    readonly anchor: string;
  }[];
  /**
   * T156 (feature 155, F155-FR-055) — the oracles the plan declares, as
   * `declaredOraclesOf` read them, each with the content hash and the line
   * count of the oracle FILE as it stands at the derivation (the record its
   * path enters `sources[]` with; absent where the file cannot be read).
   * Handed only with the switch `loop.feedback.oracle` on; absent → no
   * `oracles[]`, no source, the completion of today.
   */
  readonly declaredOracles?: readonly DeclaredOracle[];
  /**
   * T163 (feature 155, F155-FR-056, -062) — the slice check of every phase,
   * handed ONLY with the switch `launch.sliceCheck` on (a switch that reads
   * off while its ruling CQ-155-07 is `null`, F155-FR-011): the result of
   * `sliceCheckOf` per phase, in phase order. Absent → no slice finding,
   * no `sliceCheck` block, the completion of today.
   */
  readonly sliceCheck?: readonly SliceCheckResult[];
};

/** One oracle the plan declares, with what the derivation read of its file. */
export type DeclaredOracle = OracleDeclaration & {
  readonly file?: { readonly sha256: string; readonly lines: number };
};

/** The completion with the oracles of feature 155 (T156): `oracles[]` is optional. */
export type CompletedDraft = Omit<LaunchContractDraft, "sources"> & {
  readonly sources: readonly SourceRecord[];
  /** The pinned oracle declarations (`specstride.oracle-declaration/1`), when any. */
  readonly oracles?: readonly OracleDeclarationRecord[];
  /** The slice check block (`specstride.slice-check/1`), only with the switch on (T163). */
  readonly sliceCheck?: SliceCheckBlock;
};

/** The schema id of the slice check block of a contract (CQ-155-16: a proposal). */
export const SLICE_CHECK_BLOCK_SCHEMA_ID = "specstride.slice-check/1" as const;

/** The `sliceCheck` block of data-model.md D10: per phase, the rule ids and the unchecked reasons. */
export type SliceCheckBlock = {
  readonly schema: typeof SLICE_CHECK_BLOCK_SCHEMA_ID;
  readonly phases: readonly {
    readonly phase: number;
    readonly ruleIds: readonly string[];
    readonly unchecked: readonly { readonly check: "oracle" | "model"; readonly reason: string }[];
  }[];
};

/**
 * The `x-` member of a contract finding that is a slice finding: the
 * finding's provenance and its error class (F155-FR-061, -062). The finding
 * schema of 107 is closed and allows a key under `x-`; F107's provenance
 * member is the judgment answer's, which a slice finding has none of.
 */
export const SLICE_FINDING_MEMBER = "x-specstride-slice-check" as const;

/** One slice finding in the contract's `findings[]`: F107's finding shape and its `x-` provenance. */
export type SliceFindingRecord = Omit<SliceFinding, "ruleId" | "errorClass" | "provenance"> & {
  readonly [SLICE_FINDING_MEMBER]: {
    readonly ruleId: SliceFinding["ruleId"];
    readonly errorClass: SliceFinding["errorClass"];
    readonly provenance: SliceFinding["provenance"];
  };
};

/** F107's finding shape of one slice finding (the `x-` member carries its class and provenance). */
export function sliceFindingRecordOf(finding: SliceFinding): SliceFindingRecord {
  const { ruleId, errorClass, provenance, ...shape } = finding;
  return {
    ...shape,
    [SLICE_FINDING_MEMBER]: { ruleId, errorClass, provenance },
  };
}

/** The `sliceCheck` block of the per-phase results (`specstride.slice-check/1`). */
export function sliceCheckBlockOf(results: readonly SliceCheckResult[]): SliceCheckBlock {
  return {
    schema: SLICE_CHECK_BLOCK_SCHEMA_ID,
    phases: results.map((one) => one.recordOf()),
  };
}

/** The id of the finding a declaration whose task is unknown writes. */
export const DECLARED_ORACLE_TASK_UNKNOWN_FINDING = "oracle-task-unknown" as const;

/** The choice of an answer, by the item it answered. */
export function answerFor(
  input: CompletionInput,
  itemId: string,
): { readonly choice: string; readonly provenance: unknown } | undefined {
  const judgment = input.draft.inventory.judgment;
  if (judgment === undefined) return undefined;
  const item = judgment.items.find((one) => one.id === itemId);
  const answer = judgment.answers.find((one) => one.item === itemId);
  if (item === undefined || answer === undefined) return undefined;
  return { choice: answer.choice, provenance: answer.provenance };
}

/** The id of the stage of one feature: `run-` + the id rule of the slug. */
export function stageIdOfFeature(slug: string): string {
  return `run-${idFromName(slug)}`;
}

/**
 * The action of a `specstride` stage (F107-FR-041a): the engine's real argv,
 * and NOTHING else — the engine of this product takes no `--feature` or
 * `--tasks` flag; the feature is pinned by the runtime, not by the contract.
 */
export const STAGE_ACTION: readonly string[] = Object.freeze(["specstride", "run"]);

/** The recovery of a `specstride` stage: one attempt (F107-FR-041a). */
export const STAGE_RECOVERY = Object.freeze({ max_attempts: 1 } as const);

/** The default time limit of a derived `specstride` stage: 86,400 s (F107-FR-041a (a)). */
export const DEFAULT_STAGE_TIME_LIMIT_SEC = 86_400;

/**
 * The time limit a derived `specstride` stage declares (F107-FR-041a (a): "its
 * time limit is the resolved value of `derive.stageTimeoutSec` (default 86,400
 * seconds)"). A value that is not a whole number of seconds from 1 to 86,400
 * falls back to the default.
 */
export function stageTimeLimitOf(resolved: number | undefined): number {
  return typeof resolved === "number" &&
    Number.isInteger(resolved) &&
    resolved >= 1 &&
    resolved <= DEFAULT_STAGE_TIME_LIMIT_SEC
    ? resolved
    : DEFAULT_STAGE_TIME_LIMIT_SEC;
}

/**
 * The physical path of a feature's verification-commands document, relative
 * to the repository root (the `target` a postcondition names; the parity
 * shape writes `target`, never `path`).
 */
export function stateTargetOf(root: string, slug: string): string {
  return relative(root, physicalStatePath(root, verificationCommandsLogicalName(slug)))
    .split(sep)
    .join("/");
}

/**
 * F107-FR-041 — the completion. Equal inputs give equal bytes: nothing here
 * reads a clock, a file or the environment.
 */
export function completeDraft(input: CompletionInput): CompletionResult & {
  readonly draft: CompletedDraft;
} {
  const draft = input.draft;
  const judgment = draft.inventory.judgment;
  const tasks = draft.inventory.tasks as readonly {
    id: string;
    phase: number | null;
    source: string;
    text: string;
    ticked?: boolean;
    checked: boolean;
  }[];
  const prerequisiteAnswers = new Map<string, string>();
  const classifyAnswers = new Map<string, string>();
  const commandAnswers = new Map<string, string>();
  const blockerAnswers = new Map<string, string>();
  for (const item of judgment?.items ?? []) {
    const answer = (judgment?.answers ?? []).find((one) => one.item === item.id);
    if (answer === undefined) continue;
    if (item.kind === "settle-prerequisite") prerequisiteAnswers.set(item.anchor, answer.choice);
    else if (item.kind === "classify-obligation") classifyAnswers.set(item.anchor, answer.choice);
    else if (item.kind === "map-declared-command") commandAnswers.set(item.anchor, answer.choice);
    else if (item.kind === "resolve-blocker") blockerAnswers.set(item.anchor, answer.choice);
  }

  // (e) DOCUMENTS — one per feature that declared at least one command,
  //     computed FIRST: a stage names the document of its feature in its
  //     postconditions and its evidence (F107-FR-041a, F107-FR-041c).
  const documents = draft.features
    .map((feature) => {
      const commands = input.declaredCommands.filter(
        (one) => one.feature === feature.slug && one.undeclaredBecauseOfScopes.length === 0,
      );
      if (commands.length === 0) return undefined;
      return verificationCommandsDocument({
        slug: feature.slug,
        root: draft.repository.root,
        commands,
      });
    })
    .filter((one): one is VerificationCommandsDocument => one !== undefined);

  // (a) STAGES — one per feature, in order, with the members the STRICT
  //     validator accepts (F107-FR-041a): the engine's real argv, the
  //     repository root as the working directory, postconditions that are
  //     never empty, one stage attempt, and evidence that names state by
  //     LOGICAL NAME.
  const stages: {
    id: string;
    kind: string;
    depends_on: string[];
    cwd: string;
    action?: string[];
    resume?: string[];
    preconditions: Record<string, unknown>[];
    postconditions: Record<string, unknown>[];
    recovery: Record<string, unknown>;
    time_limit_sec: number;
    evidence: string[];
  }[] = [];
  const timeLimitSec = stageTimeLimitOf(input.stageTimeoutSec);
  const featureByPath = new Map(draft.features.map((one) => [one.path, one]));
  for (const feature of draft.features) {
    const document = documents.find((one) => one.feature === feature.slug);
    stages.push({
      id: stageIdOfFeature(feature.slug),
      kind: SPECSTRIDE_STAGE_KIND,
      depends_on: [],
      // The working directory is the repository root (F107-FR-041a).
      cwd: ".",
      action: [...STAGE_ACTION],
      resume: [...STAGE_ACTION],
      preconditions: [],
      postconditions: [
        document !== undefined
          ? {
              check: "file_exists",
              timing: "stage",
              target: stateTargetOf(draft.repository.root, feature.slug),
            }
          : // No document was written for the feature: the control plane of
            // the repository is still the state the stage leaves behind.
            { check: "dir_exists", timing: "stage", target: ".specstride" },
      ],
      recovery: { ...STAGE_RECOVERY },
      // Written, never left to the runner's own 3,600 s default: a campaign
      // stage runs every phase of a feature, which takes hours (F107-FR-041a (a)).
      time_limit_sec: timeLimitSec,
      evidence: [
        document !== undefined
          ? verificationCommandsLogicalName(feature.slug)
          : contractStateName(draft.id),
      ],
    });
  }
  for (const [index, stage] of stages.entries()) {
    if (index > 0) stage.depends_on = [stages[index - 1]!.id];
  }

  // (b) PRECONDITIONS — one per prerequisite answered `mapped`, and one per
  //     PRESENT prerequisite: a file that is there is a fact the stage checks
  //     at preflight (F107-FR-017: a present prerequisite nobody names is a
  //     defect of the contract).
  for (const candidate of draft.inventory.prerequisites) {
    const choice = prerequisiteAnswers.get(candidate.id);
    if (choice !== "mapped" && candidate.present !== true) continue;
    const sourcePath = candidate.source.path;
    const featurePath = sourcePath.split("/").slice(0, -1).join("/");
    const stage =
      stages.find((one) => featureByPath.get(featurePath)?.slug === one.id.replace(/^run-/, "")) ??
      stages[0];
    if (stage === undefined) continue;
    stage.preconditions.push({
      id: `pre-${candidate.id.toLowerCase()}`,
      // A directory prerequisite is checked as a directory: the strict rule
      // refuses `file_exists` on one (F107-FR-016). The inventory spells a
      // present directory's resolved path with its trailing slash however
      // prose wrote the token (`src/core` -> `src/core/`), so this pure
      // function needs no filesystem: derive must never emit what its own
      // validation refuses, and no judgment item settles a present
      // prerequisite.
      check: candidate.resolved.endsWith("/") ? "dir_exists" : "file_exists",
      timing: "preflight",
      target: candidate.resolved,
      cwd: draft.repository.root,
    });
  }

  // (c) COVERAGE — settled by fact for the tasks (CQ-036), by answer for the
  //     rest.
  const stageOfFeature = new Map(
    draft.features.map((one) => [one.slug, stageIdOfFeature(one.slug)] as const),
  );
  const declaredByAnchor = new Map(input.declaredCommands.map((one) => [one.anchor, one]));
  /** The ids of the declared commands of one phase (F107-FR-041d). */
  const verificationIdsOf = (phase: number): string[] =>
    input.declaredCommands
      .filter((one) => one.undeclaredBecauseOfScopes.length === 0 && one.phase === phase)
      .map((one) => one.id);
  const coverage: CoverageEntry[] = draft.coverage.map((entry) => {
    const task = tasks.find((one) => one.id === entry.source.anchor);
    if (task !== undefined && task.phase !== null) {
      // Settled by fact (CQ-036; F107-FR-041d): the entry of a task that
      // stands in a phase is `mapped` on the stage of its feature — unticked
      // to the stage, ticked to `existing` (the work is already there).
      const slug = task.source.split("/").slice(-2, -1)[0] ?? "";
      const stageId = stageOfFeature.get(slug);
      if (stageId === undefined) return entry;
      return {
        ...entry,
        disposition: "mapped",
        producer: task.checked ? "existing" : `stage:${stageId}`,
        stage_ids: [stageId],
        verification_ids: verificationIdsOf(task.phase),
      };
    }
    // The item of a `classify-obligation` is anchored on the COVERAGE id
    // (`judgmentItemsOf`), not on the task anchor of its source.
    const choice = classifyAnswers.get(entry.id) ?? classifyAnswers.get(entry.source.anchor);
    if (choice !== undefined && choice !== "keep-blocker") {
      const slug = entry.source.path.split("/").slice(-2, -1)[0] ?? "";
      const stageId = stageOfFeature.get(slug);
      // The choices of the item are dispositions themselves (`mapped`,
      // `optional`, `out-of-scope`): the answer settles the entry. A mapped
      // entry is produced by the stage of its feature.
      const settled = ["mapped", "optional", "out-of-scope"].includes(choice);
      return {
        ...entry,
        disposition: settled ? (choice as CoverageEntry["disposition"]) : entry.disposition,
        producer: choice === "mapped" && stageId !== undefined ? `stage:${stageId}` : "judgment",
        timing: choice.startsWith("specstride-phase:") ? choice : entry.timing,
        stage_ids: stageId !== undefined ? [stageId] : entry.stage_ids,
      };
    }
    const command = declaredByAnchor.get(entry.source.anchor);
    if (command !== undefined) {
      const choice = commandAnswers.get(entry.source.anchor);
      const timing = choice?.startsWith("specstride-phase:") ? choice : timingOf(command.phase);
      return {
        ...entry,
        disposition: "supported",
        producer: "stage",
        timing,
        verification_ids: [command.id],
      };
    }
    return entry;
  });

  // (d) FINDINGS — the kept blockers, with the provenance of the answers.
  const findings: DraftFinding[] = [];
  for (const candidate of draft.inventory.prerequisites) {
    if (prerequisiteAnswers.get(candidate.id) !== "keep-blocker") continue;
    findings.push({
      id: `missing-prerequisite-${candidate.id.toLowerCase()}`,
      severity: "blocker",
      status: "open",
      message: `the prerequisite ${candidate.resolved} of ${candidate.source.path} is absent`,
      source: { anchor: candidate.id, line: candidate.source.line, path: candidate.source.path },
      resolution: "Provide the prerequisite, or answer `optional` in the judgment exchange.",
      provenance: (judgment?.answers ?? []).find(
        (one) =>
          one.item === itemOfKind(judgment?.items ?? [], "settle-prerequisite", candidate.id),
      )?.provenance,
    });
  }
  for (const [anchor, choice] of blockerAnswers) {
    if (choice !== "keep-blocker") continue;
    const answer = (judgment?.answers ?? []).find(
      (one) => one.item === itemOfKind(judgment?.items ?? [], "resolve-blocker", anchor),
    );
    findings.push({
      id: `blocker-${anchor.toLowerCase()}`,
      severity: "blocker",
      status: "open",
      message: `the blocker ${anchor} was kept by the judgment exchange`,
      source: { anchor, line: 1, path: "." },
      resolution: "Resolve the blocker, or answer `accepted` in the judgment exchange.",
      provenance: answer?.provenance,
    });
  }
  const bootstrap = findingsOfBootstrap(draft.findings);
  findings.push({
    ...bootstrap,
    status: "resolved",
    resolution: BOOTSTRAP_RESOLUTION,
  });

  // (f) ORACLES (feature 155, T156/T157; F155-FR-055) — the declarations the
  //     caller read from the plan, pinned with the hash of their DECLARED
  //     expected content. A declaration whose task the inventory does not
  //     hold is a warning at its line and is pinned nowhere; the others give
  //     one `oracles[]` record each, and their paths join `sources[]` with
  //     the file's content hash (a path the inventory already holds is not
  //     repeated: the source rule refuses a duplicate path).
  const oracles: OracleDeclarationRecord[] = [];
  const oracleSources: SourceRecord[] = [];
  for (const declared of input.declaredOracles ?? []) {
    if (!tasks.some((one) => one.id === declared.taskId)) {
      findings.push({
        id: DECLARED_ORACLE_TASK_UNKNOWN_FINDING,
        severity: "warning",
        status: "open",
        message: `the oracle ${declared.path} is declared for ${declared.taskId}, which is not a task of the inventory`,
        source: {
          anchor: declared.taskId,
          line: declared.declaredAt.line,
          path: declared.declaredAt.path,
        },
        resolution: "Name a task of the task lists, or remove the declaration.",
      });
      continue;
    }
    oracles.push(oracleDeclarationOf(declared));
    if (declared.file !== undefined && !draft.sources.some((one) => one.path === declared.path)) {
      oracleSources.push({
        path: declared.path,
        kind: DECLARED_ORACLE_SOURCE_KIND,
        sha256: declared.file.sha256,
        lines: declared.file.lines,
      });
    }
  }

  // (g) THE SLICE CHECK (feature 155, T163; F155-FR-056, -062) — handed
  //     only with the switch `launch.sliceCheck` on: the findings of every
  //     phase join `findings[]` in F107's shape (their provenance under the
  //     `x-` member, their message naming it) and the `sliceCheck` block is
  //     written. A blocker refuses promotion through the existing readiness
  //     rule (`findings.no-open-blocker`); the completion approves nothing.
  const sliceResults = input.sliceCheck ?? [];
  for (const result of sliceResults) {
    for (const finding of result.findings) findings.push(sliceFindingRecordOf(finding));
  }

  return {
    draft: {
      ...draft,
      ...(oracleSources.length > 0 ? { sources: [...draft.sources, ...oracleSources] } : {}),
      coverage,
      findings,
      stages,
      status: "draft",
      // The proposals of CQ-155-16 exist only where an oracle is declared.
      ...(oracles.length > 0 ? { oracles } : {}),
      ...(sliceResults.length > 0 ? { sliceCheck: sliceCheckBlockOf(sliceResults) } : {}),
    },
    documents,
  };
}

function itemOfKind(
  items: readonly { readonly id: string; readonly kind: string; readonly anchor: string }[],
  kind: string,
  anchor: string,
): string | undefined {
  return items.find((one) => one.kind === kind && one.anchor === anchor)?.id;
}

/** The bootstrap finding of the draft, whatever its status was. */
function findingsOfBootstrap(findings: readonly DraftFinding[]): DraftFinding {
  const found = findings.find((one) => one.id === BOOTSTRAP_FINDING_ID);
  return found ?? findings[0]!;
}
