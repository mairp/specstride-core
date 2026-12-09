/**
 * T052 — the `dry-run` mode of `launch` (F107-FR-033; F107-SC-003;
 * F107-FR-038; contracts/commands.md, row "`launch`", mode `dry-run`).
 *
 * What a dry run does, and the one thing it never does:
 *
 * - it VALIDATES THE PROMOTED LAUNCH CONTRACT AGAIN, with the source check
 *   (the one validation order of `validate/order.ts` — never a second
 *   reading of the rules);
 * - it REPORTS what would be launched: the pipeline id, the features, the
 *   stages with their time limits, the verification mode with its reason,
 *   the comment and what it changed, the launch checks evaluated WITHOUT
 *   launching, and the read-only plan of the pipeline entry (F123-FR-005);
 * - with parallel units on, the report includes the PARALLEL PLAN exactly
 *   once, as part of the plan of the pipeline entry — the entry prints it
 *   (F123-FR-006), and this module never prints a second one; with the units
 *   off it prints no line about it (F107-FR-038);
 * - a launch check that would refuse is A LINE OF THE REPORT and never a
 *   change of the exit code (F107-FR-033);
 * - it LAUNCHES NOTHING (F107-SC-003): no detached runtime, no engine, no
 *   harness, no stage action starts, and no launch record, lease, process
 *   registry entry, event, run record or comment record is written. The
 *   function writes nothing at all — its only output is the returned lines;
 * - it DERIVES NOTHING (F107-FR-033): the function reads a contract that the
 *   launch-contract commands already derived, judged, validated, promoted and
 *   rendered. A contract that is absent, not JSON, a draft or invalid ends
 *   the dry run with exit 20 and a `next:` line that names `contract derive`;
 *   stale sources end it with exit 23.
 *
 * The exit codes are those of the `launch` table of `commands/exit-codes.ts`:
 * 0 reported; 20 no promoted launch contract; 23 stale sources.
 */
import { isAbsolute, join } from "node:path";

import { parallelPlan } from "@specstride/contracts";

import { SLICE_FINDING_MEMBER } from "../draft/complete.ts";
import type { Condition, ConditionTiming } from "../../executor/types.ts";
import { PreconditionCheckRegistry, type EvaluationContext } from "../../kinds/registry.ts";
import { DEFAULT_CHECKS } from "../default-registries.ts";
import { readContractFromDisk } from "../promote/promote.ts";
import { validateInOrder, type ValidationOptions } from "../validate/order.ts";
import {
  stageTimeLimitSec,
  type SupervisionCeilings,
  resolvedCeilings,
} from "../validate/supervision.ts";
import { StageKindRegistry } from "../../kinds/registry.ts";
import { DEFAULT_STAGE_KINDS } from "../default-registries.ts";
import { productLine } from "../commands/lines.ts";
// Feature 154, T031 — the ONE renderer of the parallel plan (F154-SC-002),
// shared with the doctor; and the pure derivation the entry uses.
import { printThePlan, UNITS_FORCED_ON } from "../../../../layer-parallel/src/plan.ts";
import { deriveParallelPlan } from "../../entry/dry-run.ts";
import type { Stage } from "../../executor/types.ts";

/** The exit codes of the mode `dry-run` (annex G §G.4, row "`launch`"). */
export const DRY_RUN_EXIT_CODES = { reported: 0, noContract: 20, stale: 23 } as const;

/** The `next:` a dry run without a promoted launch contract names (F107-FR-033). */
export const DRY_RUN_NEXT = "contract derive" as const;

/** The label of the dry-run line (contracts/commands.md, product lines). */
export const DRY_RUN_LABEL = "[SPECSTRIDE-DRY-RUN]" as const;

/** One launch check, evaluated without launching (F107-FR-033). */
export type LaunchCheckEvaluation = {
  /** The check, as `stage/check` (or a bare id for a check of the whole launch). */
  readonly id: string;
  /** True when the check would refuse the launch. */
  readonly refused: boolean;
  /** The detail of the reading (pass, refuse or deferred). */
  readonly detail: string;
};

/** An injectable launch check: a pure, read-only evaluation over the contract. */
export type LaunchCheck = {
  readonly id: string;
  evaluate(contract: Record<string, unknown>, root: string): LaunchCheckEvaluation;
};

/** One condition of a stage, as the contract carries it. */
type ConditionRecord = {
  readonly check?: unknown;
  readonly timing?: unknown;
  readonly target?: unknown;
  readonly path?: unknown;
  readonly params?: unknown;
  readonly name?: unknown;
  readonly command?: unknown;
  readonly field?: unknown;
  readonly value?: unknown;
};

function asCondition(raw: ConditionRecord): Condition | undefined {
  if (typeof raw.check !== "string") return undefined;
  const timing = (typeof raw.timing === "string" ? raw.timing : "preflight") as ConditionTiming;
  const params: Record<string, unknown> = {
    ...(raw.params as Record<string, unknown> | undefined),
  };
  if (params.path === undefined) {
    const target = raw.target ?? raw.path;
    if (typeof target === "string") params.path = target;
  }
  // `command_available` names its command by `target` in the contract.
  if (raw.check === "command_available" && params.command === undefined) {
    const target = raw.target ?? raw.path;
    if (typeof target === "string") params.command = target;
  }
  if (params.name === undefined && typeof raw.name === "string") params.name = raw.name;
  if (params.command === undefined && typeof raw.command === "string") params.command = raw.command;
  if (params.field === undefined && typeof raw.field === "string") params.field = raw.field;
  if (params.value === undefined && raw.value !== undefined) params.value = raw.value;
  return { check: raw.check, timing, params };
}

/**
 * The launch checks of the contract, by DEFAULT: the preflight preconditions
 * of its stages, evaluated through the registry of precondition checks
 * (EP-19). Every built-in check reads and never writes (the registry's own
 * rule), so evaluating them here launches nothing — a `command_success` reads
 * `deferred`, as the dry run must.
 */
export async function defaultLaunchChecks(
  contract: Record<string, unknown>,
  root: string,
): Promise<readonly LaunchCheckEvaluation[]> {
  const registry = new PreconditionCheckRegistry(DEFAULT_CHECKS);
  const context: EvaluationContext = {
    env: process.env,
    cwd: root,
    implement: false,
  };
  const evaluations: LaunchCheckEvaluation[] = [];
  const stages = Array.isArray(contract.stages)
    ? (contract.stages as Record<string, unknown>[])
    : [];
  for (const stage of stages) {
    const stageId = String(stage.id ?? "stage");
    const preconditions = Array.isArray(stage.preconditions)
      ? (stage.preconditions as ConditionRecord[])
      : [];
    for (const raw of preconditions) {
      const condition = asCondition(raw);
      if (condition === undefined) continue;
      // A relative target of the contract is relative to the repository root
      // (the rule the validator applies); the check receives it absolute.
      if (typeof condition.params.path === "string" && !isAbsolute(condition.params.path)) {
        condition.params.path = join(root, condition.params.path);
      }
      // The registry runs the check: a check that throws is `fail`, an
      // unregistered check is `fail` — and every built-in check reads and
      // never writes (EP-19), so this launches nothing.
      const result = await registry.run(condition, context);
      evaluations.push({
        id: `${stageId}/${condition.check}`,
        refused: result.result === "fail",
        detail: result.detail,
      });
    }
  }
  return evaluations;
}

/**
 * The parallel plan of the report (F107-FR-038): per feature, the groups,
 * the tasks made serial with the reason, and the ceiling under equal task
 * cost. Printed ONCE, as part of the plan of the pipeline entry — the entry
 * prints the plan (F123-FR-006); this module hands it over, it never prints
 * a second one. WITH THE UNITS OFF this function is not called and NO line
 * about the parallel plan exists.
 */
export function parallelPlanLines(
  contract: Record<string, unknown>,
  options: { readonly workersMax?: number | undefined } = {},
): readonly string[] {
  const lines: string[] = [];
  const features = Array.isArray(contract.features)
    ? (contract.features as Record<string, unknown>[])
    : [];
  const tasks = (() => {
    const inventory = contract.inventory as { tasks?: unknown } | undefined;
    return Array.isArray(inventory?.tasks) ? (inventory.tasks as Record<string, unknown>[]) : [];
  })();
  const ceiling = parallelPlan.ceilingInForce({
    fromLowerRanks:
      options.workersMax ?? parallelPlan.KEY_DEFAULTS[parallelPlan.WORKERS_CEILING_KEY],
  });
  for (const feature of features) {
    const slug = String(feature.slug ?? feature.path ?? "feature");
    const path = String(feature.path ?? "");
    const mine = tasks.filter((one) => String(one.source ?? "").startsWith(`${path}/`));
    const parallel = mine.filter((one) => one.parallel_marker === true);
    const serial = mine.filter((one) => one.parallel_marker !== true);
    const groups = new Map<string, string[]>();
    for (const task of parallel) {
      const phase = String(task.phase ?? "0");
      groups.set(phase, [...(groups.get(phase) ?? []), String(task.id ?? "")]);
    }
    lines.push(
      `parallel-plan feature=${slug} groups=${groups.size} ` +
        `serial=${serial.length} ceiling=${ceiling.value}`,
    );
    for (const [phase, ids] of [...groups.entries()].sort(([a], [b]) => Number(a) - Number(b))) {
      lines.push(`parallel-plan group phase=${phase} tasks=${ids.join(",")}`);
    }
    for (const task of serial) {
      lines.push(`parallel-plan serial task=${String(task.id ?? "")} reason=not marked [P]`);
    }
  }
  return lines;
}

/** The report of one dry run. */
export type DryRunOutcome = {
  readonly exit: (typeof DRY_RUN_EXIT_CODES)[keyof typeof DRY_RUN_EXIT_CODES];
  readonly lines: readonly string[];
  /** The pipeline id of the contract, when it was read. */
  readonly pipelineId?: string;
  /** The launch checks evaluated without launching, when they ran. */
  readonly launchChecks?: readonly LaunchCheckEvaluation[];
};

/** The input of one dry run: everything injectable, nothing derived. */
export type DryRunInput = {
  /** The promoted launch contract: a path, or a logical name of the state. */
  readonly contractFile: string;
  /** The repository root the validation resolves the sources against. */
  readonly root: string;
  /** Parallel units on (F107-FR-038): the plan of the entry carries it once. */
  readonly parallelUnits?: boolean;
  /** The verbose flag (feature 154, CQ-154-19 A): with the option off, the plan the option would produce is printed only behind it. */
  readonly verbose?: boolean;
  /** The comment of the call, redacted and cut, as the report shows it. */
  readonly commentShown?: string | undefined;
  /** The ceiling of the workers (F100-FR-127), for the parallel plan. */
  readonly workersMax?: number | undefined;
  /** The ceilings of the relaunch budget, for the validation again. */
  readonly ceilings?: SupervisionCeilings | undefined;
  /** The launch checks; the preflight preconditions of the stages by default. */
  readonly launchChecks?: readonly LaunchCheck[] | undefined;
  /**
   * The lever bound of spec 155 (T064; F155-FR-021, -024): the SAME
   * `specstride.lever-bound/1` record the launch announces, with the one
   * line the launch prints (`boundLineOf` of the record). Printed only where
   * `on` (the switch `budget.lever.bound` reads on); absent under `parity`.
   */
  readonly leverBound?: LeverBoundAnnouncement | undefined;
};

/** The lever bound a dry run prints: the record of the launch and its line. */
export type LeverBoundAnnouncement = {
  /** The switch reads on. */
  readonly on: boolean;
  /** The record `specstride.lever-bound/1` the launch announces. */
  readonly record: { readonly schema: string };
  /** The line of the record, as the launch prints it. */
  readonly line: string;
};

/** The schema id of the lever bound record of spec 155 (`lever-bound.schema.json`). */
export const LEVER_BOUND_SCHEMA_ID = "specstride.lever-bound/1";

/**
 * T164 (feature 155, F155-FR-062) — the slice findings of a contract, as the
 * dry run prints them: one line per finding the slice check wrote (a finding
 * of `findings[]` that carries the `x-` member of the check), with its id,
 * its severity, its source line and its provenance (the table and its
 * version, the rule, what it read, the ruling its id depends on) and its
 * error class. A contract the check did not run on gives no line.
 */
export function sliceFindingLinesOf(contract: Record<string, unknown>): readonly string[] {
  const findings = Array.isArray(contract.findings)
    ? (contract.findings as Record<string, unknown>[])
    : [];
  const lines: string[] = [];
  for (const finding of findings) {
    const detail = finding[SLICE_FINDING_MEMBER];
    if (typeof detail !== "object" || detail === null) continue;
    const {
      ruleId = "",
      errorClass = null,
      provenance = {},
    } = detail as {
      readonly ruleId?: string;
      readonly errorClass?: string | null;
      readonly provenance?: Record<string, unknown>;
    };
    const source = (finding.source ?? {}) as { readonly path?: string; readonly line?: number };
    const message = String(finding.message ?? "").replace(
      / \[launch\.slice-check SX-[0-6];[^\]]*\]$/u,
      "",
    );
    lines.push(
      `slice-check finding=${String(finding.id ?? "")} severity=${String(finding.severity ?? "")} ` +
        `rule=${ruleId} class=${errorClass ?? "-"} source=${String(source.path ?? "")}:${String(source.line ?? "")} ` +
        `table=${String(provenance.table ?? "")}@${String(provenance.tableVersion ?? "")} ` +
        `read=${String(provenance.read ?? "")} ruling=${String(provenance.ruling ?? "")}: ${message}`,
    );
  }
  return lines;
}

/** True where a slice finding of the contract is an open blocker: the launch is refused. */
export function sliceBlockerIsOpen(contract: Record<string, unknown>): boolean {
  const findings = Array.isArray(contract.findings)
    ? (contract.findings as Record<string, unknown>[])
    : [];
  return findings.some(
    (one) =>
      one.severity === "blocker" &&
      one.status === "open" &&
      typeof one[SLICE_FINDING_MEMBER] === "object" &&
      one[SLICE_FINDING_MEMBER] !== null,
  );
}

/** The refusal line of a dry run a slice blocker stops (exit 20). */
export const SLICE_CHECK_REFUSE_LINE =
  '[SPECSTRIDE-REFUSE] action=launch reason=slice-check next="contract derive"' as const;

/** The refusal lines of a dry run without a promoted launch contract (exit 20). */
function noContractLines(): readonly string[] {
  return [
    `[SPECSTRIDE-REFUSE] action=launch reason=no-contract next=${JSON.stringify(DRY_RUN_NEXT)}`,
    `next: ${DRY_RUN_NEXT}`,
  ];
}

/**
 * F107-FR-033 — one dry run. It validates again, evaluates the launch checks
 * without launching, reports, and stops. It writes NOTHING: no launch record,
 * no lease, no comment record, no event, no run record (F107-SC-003), and it
 * derives nothing (the absence of a contract is exit 20, never a derivation).
 */
export async function dryRun(input: DryRunInput): Promise<DryRunOutcome> {
  // The contract AS WRITTEN ON DISK. Absent, not JSON or not an object: exit
  // 20, and the `next:` line names `contract derive` — launch never derives.
  const reading = readContractFromDisk(input.contractFile);
  if (!reading.ok) {
    return { exit: DRY_RUN_EXIT_CODES.noContract, lines: noContractLines() };
  }
  const contract = reading.record as Record<string, unknown>;

  // T164 (feature 155, F155-FR-056, -062) — the slice findings: every one is
  // printed with its id, its source line and its provenance, whatever the
  // status of the contract; an OPEN BLOCKER stops the dry run here (exit 20)
  // before any launch check runs. No comment, mode or setting clears it: the
  // line is read from the contract as written, and only the draft's own
  // finding can change.
  const sliceLines = sliceFindingLinesOf(contract);
  if (sliceBlockerIsOpen(contract)) {
    return {
      exit: DRY_RUN_EXIT_CODES.noContract,
      lines: [...sliceLines, SLICE_CHECK_REFUSE_LINE, `next: ${DRY_RUN_NEXT}`],
    };
  }

  // A contract that is not PROMOTED is no promoted launch contract (exit 20).
  if (contract.status !== "validated") {
    return { exit: DRY_RUN_EXIT_CODES.noContract, lines: noContractLines() };
  }

  // Validate again, with the source check (F107-FR-033): the ONE validation
  // order, strict — no `--allow-draft`, no `--no-source-check`.
  const options: ValidationOptions = {
    root: input.root,
    stageKinds: new StageKindRegistry(DEFAULT_STAGE_KINDS, "launch-dry-run-107"),
    checks: new PreconditionCheckRegistry(DEFAULT_CHECKS),
    allowDraft: false,
    noSourceCheck: false,
    ...(input.ceilings !== undefined
      ? { ceilings: input.ceilings }
      : { ceilings: resolvedCeilings() }),
  };
  const outcome = validateInOrder(reading.record, options);
  if (outcome.exit === 20) {
    return {
      exit: DRY_RUN_EXIT_CODES.noContract,
      lines: [
        ...noContractLines(),
        ...outcome.composedErrors.map((one) => `${one.path}: ${one.message}`),
        ...outcome.problems.map((one) => `${one.path}: ${one.message}`),
      ],
    };
  }
  if (outcome.exit === 23) {
    return {
      exit: DRY_RUN_EXIT_CODES.stale,
      lines: [
        "launch: the sources of the launch contract changed; re-derive and re-render",
        ...outcome.changed.map((one) => `sources[${one.index}] ${one.state}: ${one.path}`),
      ],
    };
  }

  // The launch checks, evaluated WITHOUT launching (F107-FR-033). An
  // injected check runs first; the default is the preflight preconditions of
  // the stages through the registry. A refusal is A LINE OF THE REPORT and
  // never a change of the exit code.
  const injected = (input.launchChecks ?? []).map(async (one) => {
    const evaluation = await one.evaluate(contract, input.root);
    return { id: one.id, refused: evaluation.refused, detail: evaluation.detail };
  });
  const evaluations = [
    ...(await Promise.all(injected)),
    ...(await defaultLaunchChecks(contract, input.root)),
  ];

  // The report (F107-FR-033): the dry-run line, the stages with their time
  // limits, the checks, and the read-only plan of the pipeline entry.
  const configuration = (contract.configuration ?? {}) as Record<string, unknown>;
  const verification = (configuration.verification ?? {}) as Record<string, unknown>;
  const comment = (configuration.comment ?? undefined) as Record<string, unknown> | undefined;
  const changed = Array.isArray(comment?.changed) ? (comment.changed as unknown[]).length : 0;
  const stages = Array.isArray(contract.stages)
    ? (contract.stages as Record<string, unknown>[])
    : [];
  const features = Array.isArray(contract.features)
    ? (contract.features as Record<string, unknown>[])
    : [];
  const pipelineId = String(contract.id ?? "");
  const limits = stages.length > 0 ? stages.map((one) => stageTimeLimitSec(one)).join(",") : "-";

  const lines: string[] = [
    productLine(DRY_RUN_LABEL, {
      pipeline: pipelineId,
      features: features.length,
      stages: stages.length,
      limits,
      verification: String(verification.mode ?? ""),
      reason: String(verification.reason ?? ""),
      comment: input.commentShown ?? "none",
      changed,
    }),
  ];
  for (const stage of stages) {
    lines.push(
      `stage ${String(stage.id ?? "")} limit=${stageTimeLimitSec(stage)}` +
        `${Array.isArray(stage.depends_on) && (stage.depends_on as unknown[]).length > 0 ? ` depends=${(stage.depends_on as string[]).join(",")}` : ""}`,
    );
  }
  for (const evaluation of evaluations) {
    lines.push(
      evaluation.refused
        ? `launch-check ${evaluation.id} would refuse: ${evaluation.detail}`
        : `launch-check ${evaluation.id} ${evaluation.detail}`,
    );
  }
  // T164 (feature 155, F155-FR-062) — the slice findings that refuse nothing
  // (a warning, an unchecked reason) are lines of the report too.
  lines.push(...sliceLines);

  // T064 (spec 155; F155-FR-021) — the bound line of the dry run: the SAME
  // line, from the SAME record, as the launch prints (`boundLineOf`). With
  // the switch off no line is printed; a record that is not the
  // `specstride.lever-bound/1` record prints nothing (never a guessed line).
  if (input.leverBound !== undefined && input.leverBound.on) {
    const bound = input.leverBound.record;
    if (bound.schema === LEVER_BOUND_SCHEMA_ID) lines.push(input.leverBound.line);
  }

  // The read-only plan of the pipeline entry (F123-FR-005), with the
  // parallel plan ONCE inside it, printed through `printThePlan` — the ONE
  // renderer the doctor uses too, so the bytes are the same (feature 154,
  // T031, F154-SC-002). The flag rule is CQ-154-19 A: with the option on the
  // plan is printed (terse unless verbose); with the option off and no
  // verbose flag nothing is printed; with the option off and the verbose flag
  // the plan the option WOULD produce is printed behind the one-line label.
  lines.push(`plan pipeline-entry=${pipelineId} stages=${stages.length} (read-only)`);
  if (input.parallelUnits === true || input.verbose === true) {
    const plan = deriveParallelPlan({
      runId: pipelineId,
      stages: stages.map((one) => ({ id: String(one.id ?? "") })) as unknown as Stage[],
      workers: input.workersMax,
    });
    if (input.parallelUnits === true) {
      lines.push(
        ...printThePlan(plan, UNITS_FORCED_ON, undefined, { verbose: input.verbose === true }),
      );
    } else {
      lines.push("plan the option would produce");
      lines.push(...printThePlan(plan, UNITS_FORCED_ON, undefined, { verbose: true }));
    }
  }

  return {
    exit: DRY_RUN_EXIT_CODES.reported,
    lines,
    pipelineId,
    launchChecks: evaluations,
  };
}
