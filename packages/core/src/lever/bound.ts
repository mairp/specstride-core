/**
 * T058, T059, T060 — the lever bound of spec 155 (US2; F155-FR-019…-024, -072).
 *
 * Every lever that adds a model call to the loop is opt-in and off by default
 * (F155-FR-019). Where a bound is declared, each optional call asks
 * `leverBoundOf(facts)` first: the decision of the pure table `LEVER_BOUND_TABLE`
 * (`packages/core/data/lever-bound-table.json`, point `lever.bound`), evaluated
 * through the house op-tree of `@specstride/kernel`. Its rows run in the
 * table's order and the first match decides:
 *
 * - LB-0: no bound declared → `no-bound`;
 * - LB-4: a hard ceiling of F127-FR-024 reached → `budget-cap` (the run ends
 *   resumable through the existing `budget-cap` path, F155-FR-020);
 * - LB-1: a call that is not optional → `allow`;
 * - LB-2: the role's count and the run's count both below the bound → `allow`;
 * - LB-3: otherwise → `refuse-warn`: the call is refused, a warning is written,
 *   nothing pauses and the run goes on (F155-FR-023). The bound narrows
 *   BEFORE anything pauses.
 *
 * `leverBoundRecordOf(config)` is the `specstride.lever-bound/1` record of a
 * launch (`packages/contracts/schemas/155/lever-bound.schema.json`; data-model.md
 * D2): the default layer's per-attempt counts (1 proposer pass, at most 1
 * critic completion, at most 1 diagnostician call on a rejected attempt), the
 * levers that are on, the multiplier against the serial loop and the run bound.
 * The multiplier is 1 with no lever; with levers on it is the declared count of
 * their calls per attempt, so an announced number is a counted one
 * (F155-FR-021, -024). The bound is declared in calls and in cost, never in
 * tokens (F155-FR-022, -072): a cost the tree does not record is `null`.
 *
 * `boundLineOf(record)` is the one terse line the launch and the dry run print.
 *
 * Pure: no I/O, no clock, no randomness, no model. The composition root wires
 * the counts of the ledger and the ceilings (F155-FR-003).
 */
import { evaluateTable, loadTable, type Decision } from "@specstride/kernel";
import { LEVER_BOUND_TABLE } from "./tables.ts";

/* ------------------------------------------------------------------ *
 * The decision (T058).
 * ------------------------------------------------------------------ */

/** The decision point of the table. */
export const LEVER_BOUND_POINT = "lever.bound";

/** The five signals of `lever.bound`, each read from the ledger and the ceilings. */
export type LeverBoundFacts = {
  /** A bound is declared (the switch `budget.lever.bound` is on). */
  readonly boundDeclared: boolean;
  /** The call may be skipped without halting the loop (the diagnostician on a new signature). */
  readonly callIsOptional: boolean;
  /** The count of the role's calls against its bound is still below the bound. */
  readonly roleCountBelowBound: boolean;
  /** The count of the run's calls is still below the run bound. */
  readonly runCountBelowBound: boolean;
  /** A hard ceiling of the `calls` dimension (role or run scope) is reached. */
  readonly hardCeilingReached: boolean;
};

/** The closed choices of the table. */
export type LeverBoundChoice = "no-bound" | "allow" | "refuse-warn" | "budget-cap";

/** One decision: the choice and the rule id that fired. */
export type LeverBoundDecision = {
  readonly choice: LeverBoundChoice;
  readonly ruleId: string;
};

const LOADED = loadTable(LEVER_BOUND_TABLE);

/**
 * F155-FR-020, F155-FR-023 — the decision over one optional call: `no-bound`,
 * `allow`, `refuse-warn` or `budget-cap`, with the rule id LB-0…LB-4.
 */
export function leverBoundOf(facts: LeverBoundFacts): LeverBoundDecision {
  const decision: Decision = evaluateTable(LOADED, LEVER_BOUND_POINT, {
    boundDeclared: facts.boundDeclared === true,
    callIsOptional: facts.callIsOptional === true,
    roleCountBelowBound: facts.roleCountBelowBound === true,
    runCountBelowBound: facts.runCountBelowBound === true,
    hardCeilingReached: facts.hardCeilingReached === true,
  });
  return { choice: decision.choice as LeverBoundChoice, ruleId: decision.ruleId };
}

/* ------------------------------------------------------------------ *
 * The record (T059).
 * ------------------------------------------------------------------ */

/** The schema id of the record (`lever-bound.schema.json`). */
export const LEVER_BOUND_SCHEMA = "specstride.lever-bound/1";

/** The two roles a lever may call. */
export type LeverRole = "diagnostician" | "critic";

/** A lever that is on: what it adds per attempt, in calls and in cost. */
export type LeverDeclaration = {
  /** The configuration key (or the pin) that switched the lever on. */
  readonly key: string;
  readonly role: LeverRole;
  /** The calls the lever declares per attempt. */
  readonly callsPerAttempt: number;
  /** The cost of one call in USD, or `null` where the tree records none. */
  readonly costUsdPerCall: number | null;
};

/** What the composition root hands the record builder. */
export type LeverBoundConfig = {
  /** The diagnostician calls a rejected attempt may make (the narrowed value in force). */
  readonly diagnosticianCalls: number;
  /** The levers that are on; may be empty. */
  readonly levers: readonly LeverDeclaration[];
  /** The run bound in calls: the run-scope `calls` ceiling where active, else the declared count of the run. */
  readonly runCalls: number;
  /** The run bound in cost, or `null` where no ceiling of cost stands. */
  readonly runCostUsd: number | null;
};

/** The record `specstride.lever-bound/1` (data-model.md D2). */
export type LeverBoundRecord = {
  readonly schema: typeof LEVER_BOUND_SCHEMA;
  readonly perAttempt: { readonly proposer: 1; readonly critic: 1; readonly diagnostician: number };
  readonly levers: readonly LeverDeclaration[];
  /** The declared calls per attempt against the serial loop's; 1 with no lever (F155-FR-021, -024). */
  readonly multiplier: number;
  readonly runBound: { readonly calls: number; readonly costUsd: number | null };
  readonly ruleId: "LB-0" | "LB-1" | "LB-2" | "LB-3" | "LB-4";
};

/**
 * The record of a launch under a declared bound. The default layer's counts are
 * the serial loop's (F155-FR-021); a consumer's pin raises the diagnostician's
 * count and a project file only lowers it (F155-FR-022, read by the caller).
 */
export function leverBoundRecordOf(config: LeverBoundConfig): LeverBoundRecord {
  const levers = config.levers.map((lever) => ({ ...lever }));
  const declared = levers.reduce((sum, lever) => sum + lever.callsPerAttempt, 0);
  return {
    schema: LEVER_BOUND_SCHEMA,
    perAttempt: { proposer: 1, critic: 1, diagnostician: config.diagnosticianCalls },
    levers,
    multiplier: levers.length === 0 ? 1 : Math.max(1, declared),
    runBound: { calls: config.runCalls, costUsd: config.runCostUsd },
    // The rule under which a call inside the declared bound goes ahead: the
    // record IS the declared bound, so its rule is LB-2.
    ruleId: "LB-2",
  };
}

/* ------------------------------------------------------------------ *
 * The line (T060).
 * ------------------------------------------------------------------ */

/** A count with its noun: `1 call`, `2 calls`. */
function callsOf(count: number): string {
  return `${String(count)} call${count === 1 ? "" : "s"}`;
}

/** A cost as the line prints it; a cost unknown says so (F155-FR-022). */
function costOf(costUsd: number | null): string {
  return costUsd === null ? "cost unknown" : `cost $${String(costUsd)}`;
}

/**
 * F155-FR-021, -022, -072 — the one terse line of the bound, for the launch
 * and for the dry run: the counts per attempt, the multiplier against the
 * serial loop, the run bound, and per lever that is on its calls and its
 * cost. It names no token: the tree records calls and cost, never tokens.
 */
export function boundLineOf(record: LeverBoundRecord): string {
  const diagnostician = record.perAttempt.diagnostician;
  const parts = [
    "bound: per attempt 1 proposer pass, ≤1 critic completion, " +
      `≤${String(diagnostician)} diagnostician call${diagnostician === 1 ? "" : "s"} on a rejected attempt`,
    `multiplier ${String(record.multiplier)}`,
    `run ≤${String(record.runBound.calls)} calls, ${costOf(record.runBound.costUsd)}`,
    ...record.levers.map(
      (lever) =>
        `lever ${lever.key}: ${callsOf(lever.callsPerAttempt)} per attempt, ` +
        (lever.costUsdPerCall === null
          ? "cost unknown"
          : `$${String(lever.costUsdPerCall)} per call`),
    ),
  ];
  return parts.join("; ");
}
