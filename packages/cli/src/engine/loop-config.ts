/**
 * The loop configuration of a run (feature 115, F115-FR-001): the strategy
 * `loop.strategy` (default `micro`), the closing-check switch
 * `loop.micro.closing_check` and the caps `loop.micro.caps.*`, resolved
 * through the REAL configuration of feature 110 — the user file, the project
 * file `specstride.yaml` of the workspace, the environment and the defaults
 * of the catalogue — never a copy of the merge.
 *
 * There is no environment alias for `loop.strategy`: the value comes from a
 * configuration file or from the default, which is what the catalogue's
 * layers and the merge give us on their own.
 */
import { readFileSync, realpathSync } from "node:fs";
import {
  loadConfigFiles,
  resolveConfiguration,
  type ResolvedConfiguration,
} from "@specstride/config";
import { capsFor, type Caps } from "../../../layer-micro/src/caps/caps.ts";
import {
  ALLOW_DETECT_KEY,
  UNITS_KEY,
  WORKERS_KEY,
  WORKERS_MAX_KEY,
  speculateKeysInForce,
  type AllowDetectConfiguration,
  type UnitsConfiguration,
  type WorkerCountConfiguration,
} from "../../../layer-parallel/src/index.ts";
import { MAX_BYTES_DEFAULT } from "../../../core/src/carry/handoff.ts";
import { REJECT_LIMIT_DEFAULT } from "../../../core/src/gate/limits.ts";
import { NO_PROGRESS_STRUCTURED_KEY } from "../../../core/src/pass-loop/accounting.ts";
import {
  SPECULATE_DEPTH_DEFAULT,
  SPECULATE_MIN_RATE_DEFAULT,
  SPECULATE_WINDOW_DEFAULT,
} from "../../../core/src/speculation/speculation-rule.ts";
import { REQUEST_DEFAULTS } from "../../../core/src/pass-loop/request.ts";
import { leverBoundRecordOf, type LeverBoundRecord } from "../../../core/src/lever/bound.ts";
import type { Ceiling } from "@specstride/policy/budget";
import {
  rulingOf,
  type RulingRoot155,
  type RulingRow155,
} from "../../../contracts/src/rulings/rulings-155.ts";

/** The key of the pass handoff switch (feature 153, row 8 of annex E §E.2). */
export const LEDGER_HANDOFF_KEY = "carry.ledger_handoff";

/** The strategies of the closed set of row 55 (`classic`, `micro`). */
export type LoopStrategy = "micro" | "classic";

/** The key of annex X §X.7 row 36 that names the proposer (F124-FR-026). */
export const PROPOSER_NAME_KEY = "roles.proposer.harness";

/**
 * F124-FR-026 — the name of the proposer of a run: the as-is variable
 * `SPECSTRIDE_PROPOSER` (an alias of the row-36 key, read at rank 4 by the
 * merge), the key `roles.proposer.harness` in the project file (rank 5; the
 * key's trust class is neutral, §K.1 row 36), or the same key in the user
 * configuration (rank 6). The ranks of F110-FR-014 decide between them.
 * Nothing here reads `SPECSTRIDE_CONFIG`: the launch allow list of §F.6 may
 * carry that name across, but no reader of the product consumes it — this
 * function reads the ordinary files instead (`user:config` and the workspace
 * `specstride.yaml`).
 */
export function proposerNameOf(input: {
  readonly home: string;
  readonly workdir: string;
  readonly environment: NodeJS.ProcessEnv;
}): string | undefined {
  const files = loadConfigFiles({
    home: input.home,
    // The configuration home the ENVIRONMENT names (F110-FR-003): a run whose
    // environment sets `XDG_CONFIG_HOME` — a parity drive of the oracle among
    // them — reads its user configuration there, and that is where the
    // selection of the named profile `parity` stands.
    ...(input.environment.XDG_CONFIG_HOME === undefined
      ? {}
      : { xdgConfigHome: input.environment.XDG_CONFIG_HOME }),
    workspaceRealPath: realpathSync(input.workdir),
    startDir: input.workdir,
  });
  const resolved = resolveConfiguration({
    ...(files.user === undefined ? {} : { user: files.user }),
    ...(files.project === undefined ? {} : { project: files.project }),
    environment: input.environment,
    aliasTable: true,
  });
  const merged = resolved.values.get(PROPOSER_NAME_KEY);
  const value = merged?.value;
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/**
 * F158-FR-007, F158-FR-008 — one setting of the composed verb, read through
 * the real configuration of feature 110. The scope `user` resolves the USER
 * file alone (the project file of the workspace and the environment are
 * never consulted — a project value cannot name the judgment harness); the
 * scope `merged` resolves the user file, the project file and the
 * environment through the alias table (F110-FR-020), the ranks of
 * F110-FR-014 deciding. A key no source in scope holds reads as
 * `{ value: undefined, source: "default" }` — the callers apply the
 * consumer default, this function never guesses one.
 */
export function settingOf(
  input: {
    readonly home: string;
    readonly workdir: string;
    readonly environment: NodeJS.ProcessEnv;
  },
  key: string,
  scope: "user" | "merged",
): { value: unknown; source: string } {
  const files = loadConfigFiles({
    home: input.home,
    ...(input.environment.XDG_CONFIG_HOME === undefined
      ? {}
      : { xdgConfigHome: input.environment.XDG_CONFIG_HOME }),
    workspaceRealPath: realpathSync(input.workdir),
    startDir: input.workdir,
  });
  const sources =
    scope === "user"
      ? { ...(files.user === undefined ? {} : { user: files.user }) }
      : {
          ...(files.user === undefined ? {} : { user: files.user }),
          ...(files.project === undefined ? {} : { project: files.project }),
        };
  if (scope === "user" && files.user === undefined) return { value: undefined, source: "default" };
  const resolved = resolveConfiguration({
    ...sources,
    ...(scope === "user" ? {} : { environment: input.environment }),
    ...(scope === "user" ? {} : { aliasTable: true }),
  });
  const merged = resolved.values.get(key);
  return merged === undefined
    ? { value: undefined, source: "default" }
    : { value: merged.value, source: merged.source };
}

/**
 * The values of `key` the configuration loader REFUSED for its range (a
 * `type` error of the loader: F158-FR-017's unknown `relaunch.owner` among
 * them). The merge answers a refused value with nothing — the key reads its
 * default as if no source held it — so the refused value is invisible to
 * `settingOf`; the consumer that must distinguish "not configured" from
 * "configured with a value the range refuses" reads the loader's errors
 * here, over the same files `settingOf` reads, and never guesses.
 */
export function configurationTypeErrorsOf(
  input: {
    readonly home: string;
    readonly workdir: string;
    readonly environment: NodeJS.ProcessEnv;
  },
  key: string,
): readonly { readonly source: string; readonly value: unknown }[] {
  const files = loadConfigFiles({
    home: input.home,
    ...(input.environment.XDG_CONFIG_HOME === undefined
      ? {}
      : { xdgConfigHome: input.environment.XDG_CONFIG_HOME }),
    workspaceRealPath: realpathSync(input.workdir),
    startDir: input.workdir,
  });
  const refused: { source: string; value: unknown }[] = [];
  for (const file of [files.user, files.project]) {
    if (file === undefined) continue;
    for (const error of file.errors ?? []) {
      if (error.key === key && error.reason === "type") {
        refused.push({ source: file.path, value: error.value });
      }
    }
  }
  return refused;
}

/** The loop configuration of a run, as the composition root reads it. */
export type LoopConfiguration = {
  /**
   * The named profile the merge selected (`undefined` where none did). Under
   * the `parity` profile the run restores the as-is state layout: the gate
   * files stand in the feature's `gates/` directory and the control plane
   * stands in the as-is state directory (row 116 of annex X §X.7), so the
   * oracle's parity drive of THIS engine reproduces the reference run.
   */
  readonly profile: string | undefined;
  /** The strategy in force (`micro` by default, F115-FR-001). */
  readonly strategy: LoopStrategy;
  /** `loop.micro.closing_check` (on by default, F115-FR-028). */
  readonly closingCheck: boolean;
  /** `loop.micro.caps.checkMin`, the time limit of one inner check, minutes. */
  readonly checkMin: number;
  /** The caps of F115-FR-022, with the defaults where the configuration is silent. */
  readonly caps: Caps;
  /** Where the strategy came from: a configuration file or the default. */
  readonly source: "configured" | "default";
  /** The configured value, as the configuration named it, when one did. */
  readonly configuredValue: unknown;
  /**
   * The raw value the merge resolved for `commit.backpressure` (feature 152,
   * row 134 of annex X §X.7), or `undefined` where no source held it. The
   * composition root passes it to `commitBackpressureIsOn`, whose default is
   * ON, so the key not held keeps the gate on and the `parity` profile's
   * annotated off switches it off.
   */
  readonly backpressureValue: unknown;
  /**
   * `verification.timeLimit.enforce` (feature 153, row 135 of annex X §X.7),
   * on by default and on under `parity` (CQ-153-13 A: a ruled defect fix). A
   * project-file value that would turn it off is ignored: the project file may
   * only narrow, and lifting the limit is not narrowing (F153-FR-005).
   */
  readonly timeLimitEnforced: boolean;
  /**
   * `loop.micro.closingCheck.skipWhenEqualToGate` (feature 153, row 136), on
   * by default and off under `parity`.
   */
  readonly closingCheckSkipsWhenEqualToGate: boolean;
  /**
   * `verification.inner.scoped` (feature 153, row 137), on by default and off
   * under `parity`.
   */
  readonly innerChecksAreScoped: boolean;
  /**
   * `critic.evidence.perTask` (feature 153, row 138), on by default and off
   * under `parity`.
   */
  readonly criticEvidenceIsPerTask: boolean;
  /**
   * `carry.ledger_handoff` (feature 153, row 8 of annex E §E.2), ON by
   * default and OFF under `parity` (F153-FR-059 — every pass is fresh under
   * parity, so the pass handoff of F103-FR-041 is written no more there).
   */
  readonly ledgerHandoff: boolean;
  /**
   * `carry.handoffMaxBytes` (feature 103), in bytes, default
   * `MAX_BYTES_DEFAULT` of the handoff writer.
   */
  readonly handoffMaxBytes: number;
  /**
   * `verification.parallelism` (feature 148, row 7 of annex E §E.2): a whole
   * number, default 1, ceiling 4. The trust class is `N lo` — a rank may
   * only narrow (lower) the value a rank above it held — so the effective
   * value is the LOWEST whole value any source held, clamped into 1 to 4,
   * and the `parity` profile reads 1, as the profile's own row 7 does.
   */
  readonly verificationParallelism: number;
  /**
   * `verification.redGate.ownBudget` (feature 153, row 139 of annex X §X.7),
   * on by default and OFF under `parity` (F153-FR-020: under parity a red
   * gate is a rejection with code 10 that counts toward the reject limit).
   */
  readonly redGateOwnBudget: boolean;
  /**
   * `verification.gate.attribution` (feature 159, row 168 of annex X §X.7,
   * F159-FR-004), on by default and OFF under the `parity` profile whatever a
   * source holds — under parity no attribution is computed.
   */
  readonly gateAttribution: boolean;
  /**
   * `verification.gate.aloneRerunOfOne` (feature 159, row 169, F159-FR-005),
   * on by default and OFF under the `parity` profile — under parity only a
   * failed member of a batch of more than one reruns (F148-FR-016).
   */
  readonly gateAloneRerunOfOne: boolean;
  /**
   * `verification.feedback.kinds` (feature 159, row 170, F159-FR-007), on by
   * default and OFF under the `parity` profile — under parity today's
   * preamble frame always.
   */
  readonly feedbackKinds: boolean;
  /**
   * `integrity.taskScope` (feature 159, row 171, F159-FR-009/-010), on by
   * default and OFF under the `parity` profile — under parity the protected
   * facts of the fact block stay the empty literals.
   */
  readonly integrityTaskScope: boolean;
  /**
   * `loop.progress.taskFiles` (feature 159, row 172, F159-FR-013), on by
   * default and OFF under the `parity` profile — under parity progress is
   * measured as F103-FR-016 measured it.
   */
  readonly progressTaskFiles: boolean;
  /**
   * `commit.gate.beforeCritic` (feature 153, row 140 of annex X §X.7), on by
   * default and off under `parity`. CQ-153-06 answered A on 2026-11-13: the
   * pre-critic scan runs only where `commit.backpressure` is also on, so the
   * composition root reads both switches.
   */
  readonly commitGateBeforeCritic: boolean;
  /**
   * `commit.scan.inPass` (feature 153, row 141 of annex X §X.7), on by
   * default and OFF under `parity`. CQ-153-17 answered A on 2026-11-13: the
   * switch gates whether the proposer prompt names the read-only command
   * `scan` (F153-FR-027: the prompt MAY name it only with the switch on).
   */
  readonly commitScanInPass: boolean;
  /**
   * `loop.taskGroups` (feature 153, row 142 of annex X §X.7), OFF by default
   * and OFF under `parity`. CQ-153-15 answered A on 2026-11-13: a group of at
   * most the sibling size key's tasks (default 5, a starting value with low
   * confidence; a project file may lower it, not raise it), groups in task
   * order and never splitting a task (F153-FR-054). The switch stays off
   * until one trial run with groups on has been read with `specstride
   * report`; under `parity` a unit is a checkpoint claim (F115-FR-009).
   */
  readonly taskGroupsAreSliced: boolean;
  /**
   * `loop.parallel.groupUnits` (feature 154, row 148 of annex X §X.7), OFF
   * by default and OFF under `parity` (CQ-154-02, -09). With it on, the
   * frozen task groups of the launch record are the planner's candidates for
   * a phase, one worker per group (F154-FR-031), and two groups run at once
   * only when `independenceOf` finds them independent (F154-FR-032) and
   * their write scopes are disjoint (F142-FR-009).
   */
  readonly parallelGroupUnits: boolean;
  /**
   * `loop.phases.parallel` (feature 154, US6; CQ-154-12), OFF by default and
   * OFF under `parity`. With it on, independent phases with disjoint write
   * scopes are worked at once in trees of their own and validated one at a
   * time in phase order (F154-FR-057..-059).
   */
  readonly phasesParallel: boolean;
  /**
   * `loop.speculate` and its three keys (feature 154, US7; row 153 of annex
   * X §X.7; CQ-154-18 A), OFF by default and OFF under `parity`. With it on,
   * a speculative unit may start past an open verdict only above the
   * measured approval rate (F154-FR-061, -062, -066).
   */
  readonly speculate: SpeculateConfiguration;
  /**
   * `loop.parallel.groupCheck` (feature 154, row 149 of annex X §X.7;
   * CQ-154-04 A), OFF by default and OFF under `parity`. With it on, the
   * group's frozen acceptance check runs in its WORKER TREE, run by the
   * runtime, after the worker's pass has ended (F154-FR-034) — and the
   * workspace run of the same check with the fixed 300 s stands down
   * (T078, `micro-layer.ts`); the check can only withhold a delta
   * (F154-FR-036). Under answer C of CQ-154-04 the switch never reads on
   * and the check stays on the workspace, as before.
   */
  readonly parallelGroupCheck: boolean;
  /**
   * `events.commitGateTiming` (feature 153, row 144 of annex X §X.7), ON by
   * default and OFF under `parity`. CQ-153-09 answered A on 2026-11-13: the
   * timed pair of the commit gate (`commit_gate.started`, `commit_gate.ended`)
   * is additive catalogue rows — no new `endCause` — and under `parity` the
   * compatibility projection drops the new types, so the engine emits neither.
   */
  readonly eventsCommitGateTiming: boolean;
  /**
   * `verification.redGate.limit` (F153-FR-021), the size of the red gate's
   * own budget: a whole number, at least 1, default 3 (CQ-153-05 budget A).
   * The trust class is `N lo` — a rank may only narrow (lower) the value a
   * rank above it held — so the effective value is the LOWEST whole value
   * any source held; a source value that is not a finite whole number ≥ 1 is
   * refused at launch, never clamped into shape. No setting makes it
   * unbounded (F153-FR-021): the key reads no `SPECSTRIDE_LIMITS` and no
   * limits-off state.
   */
  readonly redGateLimit: number;
  /** The keys of the loop layer `parallel`, as the ranks the layer reads. */
  readonly parallel: ParallelLoopConfiguration;
  /**
   * `loop.maxIter` (F103-FR-003), whole number, default 30. The as-is
   * variable `SPECSTRIDE_MAX_ITER` is the key's rank-4 alias (§K.8), so it
   * reaches this value through the alias table of F110-FR-020.
   */
  readonly maxIter: number;
  /**
   * `loop.maxRejects` (F101-FR-014), whole number, default 3. The as-is
   * variable `SPECSTRIDE_MAX_REJECTS` is the key's rank-4 alias (§K.8).
   */
  readonly maxRejects: number;
  /**
   * `loop.noProgressStructured` (F103-FR-018, row 59 of annex X §X.7): on by
   * default and off under the `parity` profile, where the baseline's defect
   * D-44 — no structured no-progress measurement — is kept.
   */
  readonly noProgressStructured: boolean;
};

/**
 * The keys of the loop layer `parallel` (feature 142), as the real merge of
 * feature 110 resolved them. The layer reads ranks by name (annex X §X.2), the
 * merge gives the winning rank layer and everything a higher rank shadowed, so
 * this record maps one onto the other: no rank of the layer is re-implemented
 * here, and no value of the merge is read twice.
 */
export type ParallelLoopConfiguration = {
  /** The ranks of `loop.parallel.units` the layer reads, filled from the merge. */
  readonly units: UnitsConfiguration;
  /** The two worker-count keys, by the source the layer trusts for each. */
  readonly workers: WorkerCountConfiguration;
  /** `loop.parallel.quota_headroom`, in per cent, where configuration set it. */
  readonly quotaHeadroomPerCent?: number;
  /** Where `loop.parallel.allow_detect` was found, for the layer's own reading. */
  readonly allowDetect: AllowDetectConfiguration;
};

/** The rank layer of the merge a rank name of the units switch answers to. */
const UNITS_RANK_OF_LAYER: Readonly<Partial<Record<string, keyof UnitsConfiguration>>> =
  Object.freeze({
    "launch-contract-pin": "launchContractPin",
    flag: "flag",
    environment: "environment",
    "project-configuration": "projectConfiguration",
    "user-configuration": "userConfiguration",
  });

/** The rank layer of the merge a source of the worker count answers to. */
const WORKERS_SOURCE_OF_LAYER: Readonly<
  Partial<Record<string, keyof Omit<WorkerCountConfiguration, never>>>
> = Object.freeze({
  "launch-contract-pin": "launchContract",
  "user-configuration": "userConfiguration",
  "project-configuration": "projectConfiguration",
});

/** The rank layer of the merge a source of `allow_detect` answers to. */
const ALLOW_DETECT_SOURCE_OF_LAYER: Readonly<
  Partial<Record<string, keyof AllowDetectConfiguration>>
> = Object.freeze({
  environment: "environment",
  flag: "flag",
  "project-configuration": "projectConfiguration",
  "user-configuration": "userConfiguration",
});

/**
 * The effective value of one key and everything a higher rank shadowed, as
 * the sources the layer names: the winner first, then the shadowed values.
 */
function offersOf(
  resolved: ResolvedConfiguration,
  key: string,
): readonly { readonly layer: string; readonly value: unknown }[] {
  const merged = resolved.values.get(key);
  if (merged === undefined) return Object.freeze([]);
  return Object.freeze([
    { layer: merged.source as string, value: merged.value },
    ...merged.shadowed.map((shadowed) => ({
      layer: shadowed.layer as string,
      value: shadowed.value,
    })),
  ]);
}

/** The merge's value of a boolean-kind key, as the two values of the switch say it. */
function unitsValueOfMerge(value: unknown): "on" | "off" | undefined {
  if (value === true || value === "on") return "on";
  if (value === false || value === "off") return "off";
  // A value that is neither is no value of the switch: the layer passes it
  // over, and the rank is left out rather than filled with a foreign value.
  return undefined;
}

/** The keys of the layer `parallel`, read from the one real merge. */
function parallelConfigurationOf(resolved: ResolvedConfiguration): ParallelLoopConfiguration {
  const units: { -readonly [K in keyof UnitsConfiguration]: UnitsConfiguration[K] } = {};
  const mergedUnits = resolved.values.get(UNITS_KEY);
  if (mergedUnits !== undefined) {
    const rank = UNITS_RANK_OF_LAYER[mergedUnits.source];
    const value = unitsValueOfMerge(mergedUnits.value);
    if (rank !== undefined && value !== undefined) units[rank] = value;
  }
  if (resolved.profile !== undefined) units.profile = resolved.profile;

  const workers: { -readonly [K in keyof WorkerCountConfiguration]: WorkerCountConfiguration[K] } =
    {};
  for (const [key, field] of [
    [WORKERS_KEY, "workers"],
    [WORKERS_MAX_KEY, "workersMax"],
  ] as const) {
    for (const offer of offersOf(resolved, key)) {
      const source = WORKERS_SOURCE_OF_LAYER[offer.layer];
      if (source === undefined || typeof offer.value !== "number") continue;
      workers[source] = { ...workers[source], [field]: offer.value };
    }
  }

  const allowDetect: {
    -readonly [K in keyof AllowDetectConfiguration]: AllowDetectConfiguration[K];
  } = {};
  for (const offer of offersOf(resolved, ALLOW_DETECT_KEY)) {
    const source = ALLOW_DETECT_SOURCE_OF_LAYER[offer.layer];
    if (source === undefined || typeof offer.value !== "boolean") continue;
    allowDetect[source] = offer.value;
  }

  const headroom = resolved.values.get("loop.parallel.quota_headroom");
  const headroomValue = Number(headroom?.value);
  return Object.freeze({
    units: Object.freeze(units),
    workers: Object.freeze(workers),
    ...(Number.isFinite(headroomValue) && headroom !== undefined
      ? { quotaHeadroomPerCent: headroomValue }
      : {}),
    allowDetect: Object.freeze(allowDetect),
  });
}

/** The key of the strategy in the catalogue. */
export const STRATEGY_KEY = "loop.strategy";

const NUMBER_KEYS: Readonly<Record<keyof Caps, string>> = Object.freeze({
  repairs: "loop.micro.caps.repairs",
  proposalMinutes: "loop.micro.caps.proposalMin",
  unitMinutes: "loop.micro.caps.unitMin",
  cyclesExtra: "loop.micro.caps.cyclesExtra",
  cyclesMin: "loop.micro.caps.cyclesMin",
  unresolvedUnits: "loop.micro.caps.unresolvedUnits",
});

/**
 * The reading of an `on, off` switch that `closingCheck` and
 * `commitBackpressureIsOn` already use: the literal `off`, a string that
 * starts with `off` (the cell of a row of the parity profile) and the boolean
 * `false` switch it off; everything else — including no value at all — keeps
 * it on, so a switch that no source holds stands at its default.
 */
function switchIsOn(value: unknown): boolean {
  if (typeof value === "string") return !value.startsWith("off");
  return value !== false;
}

/** The key of the enforced time limit of the check (feature 153, row 135). */
export const TIME_LIMIT_ENFORCE_KEY = "verification.timeLimit.enforce";

// The keys of feature 159 (rows 168 to 172 of annex X §X.7), each ON by
// default and OFF under the `parity` profile whatever a source holds.
export const GATE_ATTRIBUTION_KEY = "verification.gate.attribution";
export const GATE_ALONE_RERUN_OF_ONE_KEY = "verification.gate.aloneRerunOfOne";
export const FEEDBACK_KINDS_KEY = "verification.feedback.kinds";
export const INTEGRITY_TASK_SCOPE_KEY = "integrity.taskScope";
export const LOOP_PROGRESS_TASK_FILES_KEY = "loop.progress.taskFiles";

/**
 * The value of `verification.timeLimit.enforce`, read from the layers above
 * the project file (F153-FR-005): a project file may only narrow, and the
 * project file turning the enforcement off would lift the limit, so such an
 * offer is skipped and the next offer above it — or the default, on — stands.
 */
function timeLimitEnforcedOf(resolved: ResolvedConfiguration): boolean {
  for (const offer of offersOf(resolved, TIME_LIMIT_ENFORCE_KEY)) {
    if (offer.layer === "project-configuration" && !switchIsOn(offer.value)) continue;
    return switchIsOn(offer.value);
  }
  return true;
}

/** The key of the verification parallelism of the gate (feature 148, row 7). */
export const PARALLELISM_CONFIG_KEY = "verification.parallelism";

/** The ceiling of `verification.parallelism` (F148-FR-011). */
const PARALLELISM_CEILING = 4;

/**
 * The value of `verification.parallelism` (F148-FR-011): a whole number,
 * default 1, ceiling 4. The trust class is `N lo` — a rank may only narrow
 * (lower) the value a rank above it held, so a project file cannot raise a
 * value the user file set — and the effective value is therefore the LOWEST
 * whole value any source held, clamped into 1 to 4. Under the `parity`
 * profile the value is 1, exactly as the profile's own row 7 holds.
 */
function verificationParallelismOf(
  resolved: ResolvedConfiguration,
  profile: string | undefined,
): number {
  if (profile === "parity") return 1;
  // The lowest SOURCE value stands. The built-in default of the catalogue is
  // not a competing source — it is what stands when no source holds a value
  // — so the shadowed default never takes part in the lowest-wins rule.
  const held = offersOf(resolved, PARALLELISM_CONFIG_KEY)
    .filter((offer) => offer.layer !== "default")
    .map((offer) => Number(offer.value))
    .filter((value) => Number.isInteger(value));
  const lowest = held.length === 0 ? 1 : Math.min(...held);
  return Math.min(Math.max(lowest, 1), PARALLELISM_CEILING);
}

/** The key of the red gate's own budget switch (feature 153, row 139). */
export const RED_GATE_OWN_BUDGET_KEY = "verification.redGate.ownBudget";

/** The key of the size of the red gate's own budget (F153-FR-021). */
export const RED_GATE_LIMIT_KEY = "verification.redGate.limit";

/** The key of the pre-critic commit scan switch (feature 153, row 140). */
export const COMMIT_GATE_BEFORE_CRITIC_KEY = "commit.gate.beforeCritic";

/** The key of the in-pass scan command switch (feature 153, row 141). */
export const COMMIT_SCAN_IN_PASS_KEY = "commit.scan.inPass";

/** The key of the task-groups switch (feature 153, row 142). */
export const LOOP_TASK_GROUPS_KEY = "loop.taskGroups";

/** The key of the commit-gate timing switch (feature 153, row 144). */
export const EVENTS_COMMIT_GATE_TIMING_KEY = "events.commitGateTiming";

/**
 * The key of the task-groups-as-units switch (feature 154, row 148 of annex
 * X §X.7; CQ-154-02, -09): OFF by default and OFF under the `parity`
 * profile. With it on, a phase's frozen task groups — not the `[P]` tasks —
 * are the candidates of the planner (F154-FR-031), and the admission check
 * `dependency` travels beside the row 61 checks (`layer-parallel/src/types.ts`,
 * `PROPOSED_ADMISSION_CHECKS_154`).
 */
export const LOOP_PARALLEL_GROUP_UNITS_KEY = "loop.parallel.groupUnits";

/**
 * The key of the group-check-in-the-worker-tree switch (feature 154, row 149
 * of annex X §X.7; CQ-154-04 A): OFF by default and OFF under the `parity`
 * profile. With it on, the group's frozen acceptance check runs in its
 * worker tree, run by the runtime, with the check's declared limit
 * (F154-FR-034), and the workspace run with the fixed 300 s stands down
 * (T078).
 */
export const LOOP_PARALLEL_GROUP_CHECK_KEY = "loop.parallel.groupCheck";

/**
 * The key of the phases-in-trees switch (feature 154, US6; row 150 of annex
 * X §X.7; CQ-154-12): OFF by default and OFF under the `parity` profile. With
 * it on, the phases whose declared write scopes are pairwise disjoint and
 * that declare no dependency on each other are worked AT ONCE, each in a
 * worker tree of its own (F154-FR-057), and validated ONE AT A TIME in phase
 * order through the validation queue (`loop.phase-queue`, PQ-1..PQ-3;
 * F154-FR-058, -059).
 */
export const LOOP_PHASES_PARALLEL_KEY = "loop.phases.parallel";

/**
 * The key of the work-past-an-open-verdict switch (feature 154, US7; row 153
 * of annex X §X.7; CQ-154-08, -18): OFF by default and OFF under the `parity`
 * profile. With it on, a speculative unit may start in a tree of its own
 * while the gate and the critic judge (F154-FR-061), only above the measured
 * approval rate (F154-FR-066).
 */
export const LOOP_SPECULATE_KEY = "loop.speculate";
/** The key of the depth bound (F154-FR-062; default 1, CQ-154-18 A). */
export const LOOP_SPECULATE_DEPTH_KEY = "loop.speculate.depth";
/** The key of the window the rate reads over, in attempts (F154-FR-066; default 20). */
export const LOOP_SPECULATE_WINDOW_KEY = "loop.speculate.window";
/** The key of the rate threshold, in per cent (F154-FR-066; default 50). */
export const LOOP_SPECULATE_MIN_RATE_KEY = "loop.speculate.minRate";

/** The speculation keys in force, as the composition root reads them (T143). */
export type SpeculateConfiguration = {
  /** `loop.speculate` (off by default, off under `parity`, F154-FR-001). */
  readonly on: boolean;
  /** `loop.speculate.depth` (default 1, CQ-154-18 A). */
  readonly depth: number;
  /** `loop.speculate.window`, in attempts (default 20, CQ-154-18 A). */
  readonly window: number;
  /** `loop.speculate.minRate`, in per cent (default 50, CQ-154-18 A). */
  readonly minRatePerCent: number;
};

/**
 * The speculation configuration of a run (T143): the READ of the three keys
 * lives IN THE LAYER (`speculateKeysInForce` of `layer-parallel/register.ts`,
 * over the core's exported defaults), so the layer owns it and the
 * composition root only wires it (F154-FR-003). The rule of the speculation
 * table (SP-1…SP-6) is the same under any values (CQ-154-18 A).
 */
function speculateConfigurationOf(resolved: ResolvedConfiguration): SpeculateConfiguration {
  const valueOf = (key: string): unknown => resolved.values.get(key)?.value;
  const keys = speculateKeysInForce(
    {
      depth: valueOf(LOOP_SPECULATE_DEPTH_KEY),
      window: valueOf(LOOP_SPECULATE_WINDOW_KEY),
      minRate: valueOf(LOOP_SPECULATE_MIN_RATE_KEY),
    },
    // The DEFAULTS are the core rule module's exported ones — the literals
    // live once, in core (CQ-154-18 A) — handed to the layer's read, which
    // owns it (T143).
    {
      depth: SPECULATE_DEPTH_DEFAULT,
      window: SPECULATE_WINDOW_DEFAULT,
      minRatePerCent: SPECULATE_MIN_RATE_DEFAULT,
    },
  );
  return Object.freeze({
    // Off by default and OFF under the `parity` profile whatever a source
    // holds (F154-FR-001; row 153 of annex X §X.7): under parity no
    // speculative unit ever starts, exactly as before US7.
    on:
      resolved.profile !== "parity" &&
      switchIsOn(valueOf(LOOP_SPECULATE_KEY)) &&
      valueOf(LOOP_SPECULATE_KEY) !== undefined,
    depth: keys.depth,
    window: keys.window,
    minRatePerCent: keys.minRatePerCent,
  });
}

/** The default of the red-gate budget (CQ-153-05, budget A). */
export const RED_GATE_LIMIT_DEFAULT = 3;

/**
 * The value of `verification.redGate.limit` (F153-FR-021): a whole number,
 * at least 1, default 3. The trust class is `N lo` — a rank may only narrow
 * (lower) the value a rank above it held — so the effective value is the
 * LOWEST whole value any source held (the built-in default of the catalogue
 * is not a competing source, as with the parallelism above). A source value
 * that is not a finite whole number ≥ 1 is refused at launch (T341), never
 * guessed or clamped; and the budget is finite under every profile — this
 * reading consults neither `SPECSTRIDE_LIMITS` nor the limits-off state, so
 * no setting makes it unbounded.
 */
function redGateLimitOf(resolved: ResolvedConfiguration): number {
  const held = offersOf(resolved, RED_GATE_LIMIT_KEY).filter((offer) => offer.layer !== "default");
  for (const offer of held) {
    const number = Number(offer.value);
    if (!Number.isFinite(number) || !Number.isInteger(number) || number < 1) {
      throw new Error(
        `configuration: ${RED_GATE_LIMIT_KEY} must be a whole number of at least 1 — ` +
          `refused the value ${String(offer.value)} from ${offer.layer}`,
      );
    }
  }
  return held.length === 0 ? RED_GATE_LIMIT_DEFAULT : Math.min(...held.map((o) => Number(o.value)));
}

/**
 * Resolve the loop keys of a run through the real configuration: the files
 * the loader finds (the user file of `user:config`, the project file
 * `specstride.yaml` of the workspace), the environment and the defaults of
 * the catalogue, merged through the eight ranks of F110-FR-014.
 */
export function loopConfigurationOf(input: {
  readonly home: string;
  readonly workdir: string;
  readonly environment: NodeJS.ProcessEnv;
}): LoopConfiguration {
  const files = loadConfigFiles({
    home: input.home,
    // The configuration home the ENVIRONMENT names (F110-FR-003): a run whose
    // environment sets `XDG_CONFIG_HOME` — a parity drive of the oracle among
    // them — reads its user configuration there, and that is where the
    // selection of the named profile `parity` stands.
    ...(input.environment.XDG_CONFIG_HOME === undefined
      ? {}
      : { xdgConfigHome: input.environment.XDG_CONFIG_HOME }),
    workspaceRealPath: realpathSync(input.workdir),
    startDir: input.workdir,
  });
  const resolved = resolveConfiguration({
    ...(files.user === undefined ? {} : { user: files.user }),
    ...(files.project === undefined ? {} : { project: files.project }),
    environment: input.environment,
  });
  const valueOf = (key: string): { value: unknown; source: string } => {
    const merged = resolved.values.get(key);
    return merged === undefined
      ? { value: undefined, source: "default" }
      : { value: merged.value, source: merged.source };
  };

  const strategy = valueOf(STRATEGY_KEY);
  const configured = strategy.source !== "default" && strategy.value !== undefined;
  // The two loop limits through the ALIAS TABLE (§K.8, F110-FR-020): the
  // as-is variables `SPECSTRIDE_MAX_ITER` and `SPECSTRIDE_MAX_REJECTS` are
  // the rank-4 aliases of `loop.maxIter` (F103-FR-003) and `loop.maxRejects`
  // (F101-FR-014), so a run driven by the baseline's variable names — a
  // fixture of the oracle among them — holds the limits the baseline held.
  // The alias table is a reading of the merge, not a second one: it is why
  // this merge carries `aliasTable: true` and only these two keys are read
  // out of it.
  const withAliases = resolveConfiguration({
    ...(files.user === undefined ? {} : { user: files.user }),
    ...(files.project === undefined ? {} : { project: files.project }),
    environment: input.environment,
    aliasTable: true,
  });
  const limitOf = (key: string, fallback: number): number => {
    const number = Number(withAliases.values.get(key)?.value);
    return Number.isSafeInteger(number) && number > 0 ? number : fallback;
  };
  const caps = capsFor(
    Object.fromEntries(
      (Object.keys(NUMBER_KEYS) as (keyof Caps)[]).map((name) => {
        const read = valueOf(NUMBER_KEYS[name]);
        const number = Number(read.value);
        return [name, Number.isFinite(number) ? number : undefined];
      }),
    ),
  );
  return Object.freeze({
    profile: resolved.profile,
    strategy: strategy.value === "classic" ? ("classic" as const) : ("micro" as const),
    // The catalogue types the switch `on, off`, which the merge reads as a
    // boolean; both spellings of "off" switch it off.
    closingCheck: (() => {
      const read = valueOf("loop.micro.closing_check").value;
      return read !== "off" && read !== false;
    })(),
    checkMin: Number(valueOf("loop.micro.caps.checkMin").value) || 5,
    caps,
    source: configured ? ("configured" as const) : ("default" as const),
    configuredValue: configured ? strategy.value : undefined,
    backpressureValue: valueOf("commit.backpressure").value,
    timeLimitEnforced: timeLimitEnforcedOf(resolved),
    closingCheckSkipsWhenEqualToGate: switchIsOn(
      valueOf("loop.micro.closingCheck.skipWhenEqualToGate").value,
    ),
    innerChecksAreScoped: switchIsOn(valueOf("verification.inner.scoped").value),
    criticEvidenceIsPerTask: switchIsOn(valueOf("critic.evidence.perTask").value),
    // F153-FR-059 — the pass handoff is on by default and always off under
    // the `parity` profile, whatever a source holds: every pass is fresh.
    ledgerHandoff:
      resolved.profile !== "parity" && switchIsOn(valueOf("carry.ledger_handoff").value),
    handoffMaxBytes: (() => {
      const number = Number(valueOf("carry.handoffMaxBytes").value);
      return Number.isSafeInteger(number) && number > 0 ? number : MAX_BYTES_DEFAULT;
    })(),
    verificationParallelism: verificationParallelismOf(resolved, resolved.profile),
    // Row 139 of annex X §X.7 (F153-FR-020): on by default, OFF under the
    // `parity` profile whatever a source holds — under parity a red gate is
    // a rejection with code 10 that counts toward the reject limit.
    redGateOwnBudget:
      resolved.profile !== "parity" && switchIsOn(valueOf(RED_GATE_OWN_BUDGET_KEY).value),
    // Feature 159, rows 168 to 172 of annex X §X.7: on by default, OFF under
    // the `parity` profile whatever a source holds.
    gateAttribution:
      resolved.profile !== "parity" && switchIsOn(valueOf(GATE_ATTRIBUTION_KEY).value),
    gateAloneRerunOfOne:
      resolved.profile !== "parity" && switchIsOn(valueOf(GATE_ALONE_RERUN_OF_ONE_KEY).value),
    feedbackKinds: resolved.profile !== "parity" && switchIsOn(valueOf(FEEDBACK_KINDS_KEY).value),
    integrityTaskScope:
      resolved.profile !== "parity" && switchIsOn(valueOf(INTEGRITY_TASK_SCOPE_KEY).value),
    progressTaskFiles:
      resolved.profile !== "parity" && switchIsOn(valueOf(LOOP_PROGRESS_TASK_FILES_KEY).value),
    // Row 140 of annex X §X.7 (F153-FR-024): on by default, OFF under the
    // `parity` profile whatever a source holds — under parity the scan runs
    // at the approval commit only.
    commitGateBeforeCritic:
      resolved.profile !== "parity" && switchIsOn(valueOf(COMMIT_GATE_BEFORE_CRITIC_KEY).value),
    // Row 141 of annex X §X.7 (F153-FR-027): on by default, OFF under the
    // `parity` profile whatever a source holds — under parity no such
    // command is named to the proposer (CQ-153-17 A, answered 2026-11-13).
    commitScanInPass:
      resolved.profile !== "parity" && switchIsOn(valueOf(COMMIT_SCAN_IN_PASS_KEY).value),
    // Row 142 of annex X §X.7 (F153-FR-054): OFF by default — off until one
    // trial run with groups on has been read with `specstride report` — and
    // OFF under the `parity` profile whatever a source holds, where a unit
    // stays a checkpoint claim (CQ-153-15 A, answered 2026-11-13).
    taskGroupsAreSliced:
      resolved.profile !== "parity" && switchIsOn(valueOf(LOOP_TASK_GROUPS_KEY).value),
    // Row 148 of annex X §X.7 (feature 154; CQ-154-02, -09): OFF by default
    // and OFF under the `parity` profile whatever a source holds — under
    // parity a unit stays a checkpoint claim and the check `dependency`
    // travels nowhere (F154-FR-002).
    parallelGroupUnits:
      resolved.profile !== "parity" && switchIsOn(valueOf(LOOP_PARALLEL_GROUP_UNITS_KEY).value),
    // Row 149 of annex X §X.7 (feature 154; CQ-154-04 A): OFF by default and
    // OFF under the `parity` profile whatever a source holds — under parity
    // the group's acceptance check stays on the workspace with the fixed
    // 300 s (R-C19), exactly as feature 153 ran it.
    parallelGroupCheck:
      resolved.profile !== "parity" && switchIsOn(valueOf(LOOP_PARALLEL_GROUP_CHECK_KEY).value),
    // Row 150 of annex X §X.7 (feature 154, US6; CQ-154-12): OFF by default
    // and OFF under the `parity` profile whatever a source holds — under
    // parity every phase runs alone on the workspace, exactly as before
    // US6 (F154-FR-001, -002).
    phasesParallel:
      resolved.profile !== "parity" && switchIsOn(valueOf(LOOP_PHASES_PARALLEL_KEY).value),
    // Row 153 of annex X §X.7 (feature 154, US7; CQ-154-18 A): OFF by
    // default and OFF under the `parity` profile whatever a source holds —
    // under parity no speculative unit ever starts (F154-FR-001, -002). At
    // the defaults (depth 1, window 20, 50 %) the switch starts nothing on
    // the measured runs either (F154-SC-013), by design.
    speculate: speculateConfigurationOf(resolved),
    // Row 144 of annex X §X.7 (F153-FR-036): on by default and OFF under the
    // `parity` profile whatever a source holds — under parity the
    // compatibility projection drops the new types (CQ-153-09 A, answered
    // 2026-11-13: the timed pair is additive catalogue rows, no new end
    // cause), so the engine emits neither of them.
    eventsCommitGateTiming:
      resolved.profile !== "parity" && switchIsOn(valueOf(EVENTS_COMMIT_GATE_TIMING_KEY).value),
    redGateLimit: redGateLimitOf(resolved),
    // Row 59 of annex X §X.7 (`loop.noProgressStructured`): on by default and
    // OFF under the `parity` profile (defect D-44 kept — the baseline has no
    // structured no-progress measurement, so under parity the breaker is not
    // evaluated; F103-FR-018).
    noProgressStructured: switchIsOn(valueOf(NO_PROGRESS_STRUCTURED_KEY).value),
    maxIter: limitOf("loop.maxIter", REQUEST_DEFAULTS.passLimit),
    maxRejects: limitOf("loop.maxRejects", REJECT_LIMIT_DEFAULT),
    parallel: parallelConfigurationOf(resolved),
  });
}

/* ------------------------------------------------------------------ *
 * Feature 155 — true rejections: the 13 switches and the three
 * narrowing values (T016, T018; F155-FR-001, -010, -011, -019, -022,
 * -036, -049). Rows 154 to 166 of annex X §X.7
 * (`packages/contracts/data/parity-profile.json`, owner `155`).
 * ------------------------------------------------------------------ */

/**
 * The 13 switches of spec 155, in the order of spec.md "Rows of the `parity`
 * profile", each with the ruling rows of data-model.md D13 it needs before it
 * may read on (tasks.md, the `Switch` line of each phase). A switch whose
 * ruling is `null` in `packages/contracts/data/rulings-155.json` refuses `on`
 * with a configuration warning and reads `off` (F155-FR-011).
 */
export const SWITCHES_155 = Object.freeze([
  { key: "loop.rejections.reportRows", profileRow: 154, rulings: [] },
  { key: "budget.lever.bound", profileRow: 155, rulings: [] },
  { key: "loop.digest.markerNotOk", profileRow: 156, rulings: [] },
  { key: "loop.digest.marks", profileRow: 157, rulings: ["CQ-155-26"] },
  {
    key: "loop.stop.frozenSignature",
    profileRow: 158,
    rulings: ["CQ-155-03", "CQ-155-16", "CQ-155-20", "CQ-155-21"],
  },
  { key: "loop.diagnostician.signatureSource", profileRow: 159, rulings: [] },
  { key: "loop.diagnostician.idsOnly", profileRow: 160, rulings: ["CQ-155-04"] },
  { key: "loop.diagnostician.cap", profileRow: 161, rulings: ["CQ-155-24"] },
  { key: "loop.feedback.handoffOutput", profileRow: 162, rulings: [] },
  { key: "loop.feedback.groundingDocs", profileRow: 163, rulings: [] },
  { key: "loop.feedback.oracle", profileRow: 164, rulings: [] },
  { key: "launch.sliceCheck", profileRow: 165, rulings: ["CQ-155-07"] },
  { key: "commitGate.fixtureExemption", profileRow: 166, rulings: ["CQ-155-08"] },
] as const satisfies ReadonlyArray<{
  key: string;
  profileRow: number;
  rulings: readonly RulingRow155[];
}>);

/** One switch key of spec 155. */
export type Switch155Key = (typeof SWITCHES_155)[number]["key"];

/** Why a switch of spec 155 reads what it reads. */
export type Switch155Why =
  /** No source asked for it: off, its default. */
  | "default"
  /** A source asked for it off. */
  | "asked-off"
  /** The `parity` profile is in force: off whatever a source holds (F155-FR-001). */
  | "parity"
  /** Asked on, but a ruling row it needs is `null`: off, with a warning (F155-FR-011). */
  | "ruling-open"
  /** Asked on, and every ruling it needs is answered. */
  | "on";

/** The reading of one switch of spec 155. */
export type Switch155Reading = {
  readonly key: Switch155Key;
  readonly on: boolean;
  /** A source held the switch on (whatever it then reads). */
  readonly askedOn: boolean;
  readonly why: Switch155Why;
  /** The ruling rows still `null` that the switch needs. */
  readonly openRulings: readonly RulingRow155[];
};

/**
 * The directory of a ruling copy the trial harness wrote, over the file
 * system: `@specstride/contracts` holds no node built-in, so the read it needs
 * is handed in from here. It reads and never writes; an absent file is
 * `undefined` (the shipped record stands), any other failure is raised.
 */
export function rulingRootAt(dir: string): RulingRoot155 {
  return Object.freeze({
    dir,
    readText: (path: string): string | undefined => {
      try {
        return readFileSync(path, "utf8");
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
        throw error;
      }
    },
  });
}

/** The key of K, the number of consecutive equal gate deaths that end a phase (F155-FR-036). */
export const FROZEN_SIGNATURE_K_KEY = "loop.stop.frozenSignature.k";
/** The default of K in the default layer (F155-FR-036; the catalogue's default). */
export const FROZEN_SIGNATURE_K_DEFAULT = 3;
/** The key of the diagnostician's cap per phase (F155-FR-049); its default is CQ-155-24's `value`. */
export const DIAGNOSTICIAN_CAP_CALLS_KEY = "loop.diagnostician.cap.calls";
/** The key of the lever bound: diagnostician calls per rejected attempt (F155-FR-021, -022). */
export const LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY = "budget.lever.bound.diagnosticianCalls";
/** The default of the lever bound in the default layer: the serial loop's count (F155-FR-021). */
export const LEVER_BOUND_DIAGNOSTICIAN_CALLS_DEFAULT = 1;

/** A value that a project file may only narrow (F155-FR-010, -022). */
export type NarrowedValue155 = {
  readonly key: string;
  /** The value in force; `null` where no layer and no ruling gives one. */
  readonly value: number | null;
  /** Where the value in force came from. */
  readonly from: "default" | "ruling" | "consumer" | "project-configuration" | "none";
  /** The value the default layer or the consumer gave, before the project file. */
  readonly ceiling: number | null;
};

/** The configuration of spec 155 of a run. */
export type RejectionsConfiguration155 = {
  readonly profile: string | undefined;
  readonly switches: Readonly<Record<Switch155Key, Switch155Reading>>;
  readonly frozenSignatureK: NarrowedValue155;
  readonly diagnosticianCap: NarrowedValue155;
  readonly leverBoundDiagnosticianCalls: NarrowedValue155;
  /**
   * The `calls` ceilings in force at role scope and at run scope (T062;
   * F155-FR-020): `budget.role.<role>.calls` and `budget.run.calls`, as the
   * ceilings of feature 127 hold them. An off ceiling is kept with its limit:
   * the evaluation reads it as off (F127-FR-024).
   */
  readonly callCeilings: readonly Ceiling[];
  /** The configuration warnings, one line each (F155-FR-011, -010). */
  readonly warnings: readonly string[];
};

/** The lever bound of a launch (T062, T063; F155-FR-020…-024). */
export type LeverBoundLaunch155 = {
  /** The switch `budget.lever.bound` reads on. */
  readonly on: boolean;
  /** The `specstride.lever-bound/1` record the launch and the dry run print. */
  readonly record: LeverBoundRecord;
  /** The diagnostician calls a rejected attempt may make (the narrowed value in force). */
  readonly diagnosticianCalls: number;
};

/** The roles of the critic class the bound counts. */
export const LEVER_ROLES_155 = Object.freeze(["diagnostician", "critic"] as const);

/**
 * The lever bound of a launch (T062, T063): off, or the record of the declared
 * bound. The default layer's counts are the serial loop's; the one lever this
 * engine can switch on today is the pin that raises the diagnostician's calls
 * per rejected attempt (`budget.lever.bound.diagnosticianCalls` above its
 * default), declared as the count of its calls so the announced multiplier
 * equals it (F155-FR-024). The run bound in calls is the run-scope `calls`
 * ceiling where it is active, else the declared count of the run: the
 * per-attempt calls times the attempts the loop may start (`loop.maxIter`).
 * A cost the tree does not record is `null` (F155-FR-022).
 */
export function leverBoundLaunchOf(
  config: RejectionsConfiguration155,
  loop: { readonly maxIter: number },
): LeverBoundLaunch155 {
  const on = config.switches["budget.lever.bound"].on;
  const diagnosticianCalls = config.leverBoundDiagnosticianCalls.value ?? 0;
  if (!on)
    return {
      on: false,
      record: leverBoundRecordOf({ diagnosticianCalls, levers: [], runCalls: 0, runCostUsd: null }),
      diagnosticianCalls,
    };
  const levers =
    diagnosticianCalls > 1
      ? [
          {
            key: LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY,
            role: "diagnostician" as const,
            callsPerAttempt: diagnosticianCalls,
            costUsdPerCall: null,
          },
        ]
      : [];
  const active = (dimension: "calls" | "costUsd", scope: "role" | "run"): number | null => {
    let limit: number | null = null;
    for (const ceiling of config.callCeilings) {
      if (ceiling.dimension !== dimension || ceiling.scope !== scope) continue;
      if (
        typeof ceiling.limit !== "number" ||
        !Number.isFinite(ceiling.limit) ||
        ceiling.limit === 0
      )
        continue;
      limit = limit === null ? ceiling.limit : Math.min(limit, ceiling.limit);
    }
    return limit;
  };
  const perAttempt = 1 + 1 + diagnosticianCalls;
  const record = leverBoundRecordOf({
    diagnosticianCalls,
    levers,
    runCalls: active("calls", "run") ?? perAttempt * Math.max(1, loop.maxIter),
    runCostUsd: active("costUsd", "run"),
  });
  return { on, record, diagnosticianCalls };
}

/**
 * The reading of the 13 switches (T016): each OFF by default, OFF under the
 * `parity` profile whatever a source holds (F155-FR-001), and OFF with a
 * configuration warning when a ruling row it needs is `null` (F155-FR-011,
 * -019). Under `parity` no warning is written: no line without an as-is
 * equivalent is printed there (row 19 of annex X §X.7).
 */
function switches155Of(
  resolved: ResolvedConfiguration,
  rulingsRoot: RulingRoot155 | undefined,
  warnings: string[],
): Readonly<Record<Switch155Key, Switch155Reading>> {
  const readings = {} as Record<Switch155Key, Switch155Reading>;
  for (const row of SWITCHES_155) {
    const merged = resolved.values.get(row.key);
    const held = merged !== undefined && merged.source !== "default";
    const askedOn = held && switchIsOn(merged.value);
    const openRulings = row.rulings.filter((ruling) => rulingOf(ruling, rulingsRoot) === null);
    let why: Switch155Why;
    if (resolved.profile === "parity") why = "parity";
    else if (!held) why = "default";
    else if (!askedOn) why = "asked-off";
    else if (openRulings.length > 0) why = "ruling-open";
    else why = "on";
    if (why === "ruling-open") {
      warnings.push(
        `configuration: \`${row.key}\` is asked on, but the ruling ` +
          `${openRulings.join(", ")} is not answered (\`answer: null\` in ` +
          `packages/contracts/data/rulings-155.json); the switch reads off (F155-FR-011)`,
      );
    }
    readings[row.key] = Object.freeze({
      key: row.key,
      on: why === "on",
      askedOn,
      why,
      openRulings: Object.freeze(openRulings),
    });
  }
  return Object.freeze(readings);
}

/** A whole number of at least `min`, or undefined. */
function wholeAtLeast(value: unknown, min: number): number | undefined {
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof number === "number" && Number.isSafeInteger(number) && number >= min
    ? number
    : undefined;
}

/**
 * A narrowing value (T018; F155-FR-010, -022): the value in force is the
 * default layer's (or the ruling's) or the consumer's — the highest-ranked
 * source other than the project file — LOWERED by a project file and never
 * raised. A project value above it is ignored with a warning, whether the
 * trust filter of feature 110 already refused it (`N lo`) or the ceiling is
 * one the filter cannot see (a pin, a flag, or a default that lives in a
 * ruling). A value that is not a whole number of at least `min` is ignored
 * with a warning, never guessed or clamped.
 */
function narrowedValueOf(
  resolved: ResolvedConfiguration,
  key: string,
  fallback: { readonly value: number | null; readonly from: "default" | "ruling" | "none" },
  min: number,
  warnings: string[],
): NarrowedValue155 {
  let ceiling = fallback.value;
  let from: NarrowedValue155["from"] = fallback.from;
  const offers = offersOf(resolved, key);
  const consumer = offers.find(
    (offer) => offer.layer !== "project-configuration" && offer.layer !== "default",
  );
  if (consumer !== undefined) {
    const number = wholeAtLeast(consumer.value, min);
    if (number === undefined) {
      warnings.push(
        `configuration: \`${key}\` must be a whole number of at least ${min}; the value ` +
          `${String(consumer.value)} from ${consumer.layer} is ignored`,
      );
    } else {
      ceiling = number;
      from = "consumer";
    }
  }
  let value = ceiling;
  // The trust filter refused a project value that raises a value it can see.
  for (const outcome of resolved.trust) {
    if (outcome.key === key && !outcome.accepted) {
      warnings.push(
        `configuration: ${outcome.launchMessage}; a project file lowers \`${key}\` and never raises it (F155-FR-010)`,
      );
    }
  }
  for (const offer of offers.filter((o) => o.layer === "project-configuration")) {
    const number = wholeAtLeast(offer.value, min);
    if (number === undefined) {
      warnings.push(
        `configuration: \`${key}\` must be a whole number of at least ${min}; the value ` +
          `${String(offer.value)} from the project file is ignored`,
      );
    } else if (ceiling !== null && number > ceiling) {
      warnings.push(
        `configuration: the project file raises \`${key}\` from ${ceiling} to ${number}; ` +
          `the raise is ignored — a project file lowers it and never raises it (F155-FR-010)`,
      );
    } else if (ceiling === null) {
      warnings.push(
        `configuration: the project file sets \`${key}\` to ${number}, but no default and no ` +
          `consumer value stands for it to lower; the value is ignored (F155-FR-010)`,
      );
    } else {
      value = number;
      from = "project-configuration";
    }
  }
  return Object.freeze({ key, value, from, ceiling });
}

/**
 * The configuration of spec 155 over one resolved configuration (T016, T018).
 * `rulingsRoot`, when the trial harness gives one, names the directory whose
 * copy of the ruling record is read instead of the shipped one.
 */
export function rejectionsConfigurationOfResolved(
  resolved: ResolvedConfiguration,
  options: { readonly rulingsRoot?: string | undefined } = {},
): RejectionsConfiguration155 {
  const warnings: string[] = [];
  const rulingsRoot =
    options.rulingsRoot === undefined ? undefined : rulingRootAt(options.rulingsRoot);
  const switches = switches155Of(resolved, rulingsRoot, warnings);
  const frozenSignatureK = narrowedValueOf(
    resolved,
    FROZEN_SIGNATURE_K_KEY,
    { value: FROZEN_SIGNATURE_K_DEFAULT, from: "default" },
    1,
    warnings,
  );
  // The cap's default is the `value` of CQ-155-24's ruling, never a literal:
  // while the row is open there is no default, and the switch refuses on.
  const capRuling = rulingOf("CQ-155-24", rulingsRoot);
  const capDefault = wholeAtLeast(capRuling?.value, 0);
  const diagnosticianCap = narrowedValueOf(
    resolved,
    DIAGNOSTICIAN_CAP_CALLS_KEY,
    capDefault === undefined
      ? { value: null, from: "none" }
      : { value: capDefault, from: "ruling" },
    0,
    warnings,
  );
  const leverBoundDiagnosticianCalls = narrowedValueOf(
    resolved,
    LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY,
    { value: LEVER_BOUND_DIAGNOSTICIAN_CALLS_DEFAULT, from: "default" },
    0,
    warnings,
  );
  return Object.freeze({
    profile: resolved.profile,
    switches,
    frozenSignatureK,
    diagnosticianCap,
    leverBoundDiagnosticianCalls,
    callCeilings: callCeilingsOf(resolved),
    warnings: Object.freeze(warnings),
  });
}

/**
 * The `calls` ceilings of the bound (T062; F155-FR-020) from the one real
 * merge: `budget.role.<role>.calls` for each role of the critic class, and
 * `budget.run.calls`. A value that is not a whole number is kept as `null`
 * (off): the evaluation of the ceilings never guesses (F127-FR-024).
 */
function callCeilingsOf(resolved: ResolvedConfiguration): readonly Ceiling[] {
  const whole = (key: string): number | null => {
    const merged = resolved.values.get(key);
    if (merged === undefined) return null;
    const number = wholeAtLeast(merged.value, 0);
    return number === undefined ? null : number;
  };
  const runCalls = whole("budget.run.calls");
  const runCost = resolved.values.get("budget.run.costUsd");
  const runCostNumber =
    runCost === undefined
      ? null
      : typeof runCost.value === "number" && Number.isFinite(runCost.value) && runCost.value > 0
        ? runCost.value
        : null;
  return Object.freeze([
    ...LEVER_ROLES_155.map((role) => ({
      scope: "role" as const,
      role,
      dimension: "calls" as const,
      limit: whole(`budget.role.${role}.calls`),
    })),
    { scope: "run" as const, dimension: "calls" as const, limit: runCalls },
    { scope: "run" as const, dimension: "costUsd" as const, limit: runCostNumber },
  ]);
}

/**
 * The configuration of spec 155 of a run, through the REAL configuration of
 * feature 110 — the user file, the project file `specstride.yaml` of the
 * workspace, the environment, the defaults of the catalogue — and, where a
 * launch contract gives them, its pins (the consumer's raise, F155-FR-022).
 */
export function rejectionsConfigurationOf(input: {
  readonly home: string;
  readonly workdir: string;
  readonly environment: NodeJS.ProcessEnv;
  readonly pins?: Readonly<Record<string, unknown>> | undefined;
  readonly rulingsRoot?: string | undefined;
}): RejectionsConfiguration155 {
  const files = loadConfigFiles({
    home: input.home,
    ...(input.environment.XDG_CONFIG_HOME === undefined
      ? {}
      : { xdgConfigHome: input.environment.XDG_CONFIG_HOME }),
    workspaceRealPath: realpathSync(input.workdir),
    startDir: input.workdir,
  });
  const resolved = resolveConfiguration({
    ...(input.pins === undefined ? {} : { pins: input.pins }),
    ...(files.user === undefined ? {} : { user: files.user }),
    ...(files.project === undefined ? {} : { project: files.project }),
    environment: input.environment,
  });
  return rejectionsConfigurationOfResolved(resolved, { rulingsRoot: input.rulingsRoot });
}

/* ------------------------------------------------------------------ *
 * Feature 159, part B (F159-FR-023) — the key of the literal source's
 * existence rule (row 173 of annex X §X.7).
 * ------------------------------------------------------------------ */

/**
 * The key of the discovery deferral (feature 159, row 167 of annex X §X.7,
 * F159-FR-001): ON by default and OFF under the `parity` profile whatever a
 * source holds — under parity the discovery flows as it did, so the oracle's
 * fixtures read as they did.
 */
export const DISCOVERY_DEFER_TO_DOCUMENT_KEY = "verification.discovery.deferToDocument";

/**
 * Whether a loaded verification-commands document is the declaration of the
 * discovery (F159-FR-001): ON by default, OFF under the `parity` profile.
 */
export function discoveryDefersToTheDocument(input: {
  readonly home: string;
  readonly workdir: string;
  readonly environment: NodeJS.ProcessEnv;
}): boolean {
  const files = loadConfigFiles({
    home: input.home,
    ...(input.environment.XDG_CONFIG_HOME === undefined
      ? {}
      : { xdgConfigHome: input.environment.XDG_CONFIG_HOME }),
    workspaceRealPath: realpathSync(input.workdir),
    startDir: input.workdir,
  });
  const resolved = resolveConfiguration({
    ...(files.user === undefined ? {} : { user: files.user }),
    ...(files.project === undefined ? {} : { project: files.project }),
    environment: input.environment,
  });
  return (
    resolved.profile !== "parity" &&
    switchIsOn(resolved.values.get(DISCOVERY_DEFER_TO_DOCUMENT_KEY)?.value)
  );
}

/** The key of the literal source's existence rule (F159-FR-023). */
export const LITERAL_EXISTING_PATH_KEY = "verification.literal.existingPath";

/**
 * Whether a path-like literal executable declares only where it names an
 * existing file (F159-FR-023): ON by default and OFF under the `parity`
 * profile whatever a source holds — under parity the literal source keeps
 * today's rule, so the oracle's fixtures read as they did.
 */
export function literalExistingPathIsTheRule(input: {
  readonly home: string;
  readonly workdir: string;
  readonly environment: NodeJS.ProcessEnv;
}): boolean {
  const files = loadConfigFiles({
    home: input.home,
    ...(input.environment.XDG_CONFIG_HOME === undefined
      ? {}
      : { xdgConfigHome: input.environment.XDG_CONFIG_HOME }),
    workspaceRealPath: realpathSync(input.workdir),
    startDir: input.workdir,
  });
  const resolved = resolveConfiguration({
    ...(files.user === undefined ? {} : { user: files.user }),
    ...(files.project === undefined ? {} : { project: files.project }),
    environment: input.environment,
  });
  return (
    resolved.profile !== "parity" &&
    switchIsOn(resolved.values.get(LITERAL_EXISTING_PATH_KEY)?.value)
  );
}
