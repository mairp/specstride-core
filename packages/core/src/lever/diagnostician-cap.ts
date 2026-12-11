/**
 * T140 — the diagnostician's cap per phase of spec 155 (US5; F155-FR-049,
 * -003, -021; constraint 11; CQ-155-24).
 *
 * A moving signature turns one diagnostician call per phase into one per new
 * failure, so the calls are capped per phase by a declared count with a finite
 * default (CQ-155-24), announced at launch as a count and a multiplier.
 * Before a call each due diagnosis asks `diagnosticianCapOf(facts)`: the
 * decision of the pure table `DIAGNOSTICIAN_CAP_TABLE`
 * (`packages/core/data/diagnostician-cap-table.json`, point
 * `recovery.diagnostician-cap`), evaluated through the house op-tree of
 * `@specstride/kernel`. Its rows run in the table's order and the first match
 * decides:
 *
 * - DC-1: the signature equals the one diagnosed → `stale`: no call, the event
 *   `recovery.stale-diagnosis`, and nothing ends (F155-FR-048);
 * - DC-2: the calls of the phase are at the cap → `refuse-cap`: the call is
 *   refused, a warning is written, no hint is (F155-FR-049, -051);
 * - DC-3: the bound refuses → `refuse-bound`;
 * - DC-4: otherwise → `call`, recorded against the cap and the bound.
 *
 * The cap narrows BEFORE anything pauses: a refusal enters no pause, blocks
 * nothing and ends nothing (F155-FR-023, -049).
 *
 * `diagnosticianCapLineOf(cap)` is the one line the launch prints with
 * `loop.diagnostician.cap` on: the count and the multiplier against the serial
 * loop's one call per phase — a counted number, never a forecast (F155-FR-009,
 * -021), and never a token (F155-FR-022). The cap's default is the `value` of
 * CQ-155-24's ruling, never a literal here: with no cap declared there is no
 * line and the switch refuses `on`.
 *
 * Pure: no I/O, no clock, no randomness, no model. The composition root wires
 * the count of the ledger and the verdict of the bound (F155-FR-003).
 */
import { evaluateTable, loadTable, type Decision } from "@specstride/kernel";
import { DIAGNOSTICIAN_CAP_TABLE } from "./tables.ts";

/** The decision point of the table. */
export const DIAGNOSTICIAN_CAP_POINT = "recovery.diagnostician-cap";

/** The calls of the serial loop's diagnostician per phase: one (F101-FR-021). */
export const SERIAL_LOOP_DIAGNOSTICIAN_CALLS_PER_PHASE = 1 as const;

/** The three signals of `recovery.diagnostician-cap`, read from the markers, the ledger and the bound. */
export type DiagnosticianCapFacts = {
  /** The signature of the rejection equals the one recorded as diagnosed for the phase. */
  readonly signatureDiagnosed: boolean;
  /** The calls made for the phase reached the declared cap. */
  readonly callsAtCap: boolean;
  /** The lever bound (LB table) refuses the call. */
  readonly boundRefuses: boolean;
};

/** The closed choices of the table. */
export type DiagnosticianCapChoice = "stale" | "refuse-cap" | "refuse-bound" | "call";

/** One decision: the choice and the rule id that fired. */
export type DiagnosticianCapDecision = {
  readonly choice: DiagnosticianCapChoice;
  readonly ruleId: string;
};

const LOADED = loadTable(DIAGNOSTICIAN_CAP_TABLE);

/**
 * F155-FR-048, -049 — the decision over one due diagnosis: `stale`,
 * `refuse-cap`, `refuse-bound` or `call`, with the rule id DC-1…DC-4.
 */
export function diagnosticianCapOf(facts: DiagnosticianCapFacts): DiagnosticianCapDecision {
  const decision: Decision = evaluateTable(LOADED, DIAGNOSTICIAN_CAP_POINT, {
    signatureDiagnosed: facts.signatureDiagnosed === true,
    callsAtCap: facts.callsAtCap === true,
    boundRefuses: facts.boundRefuses === true,
  });
  return { choice: decision.choice as DiagnosticianCapChoice, ruleId: decision.ruleId };
}

/**
 * F155-FR-021, -049 — the one line of the cap at launch: the count per phase
 * and the multiplier against the serial loop's one call. `null` where no cap
 * is declared (the ruling open): no line.
 */
export function diagnosticianCapLineOf(cap: number | null): string | null {
  if (cap === null) return null;
  const calls = `call${cap === 1 ? "" : "s"}`;
  return (
    `diagnostician cap: at most ${String(cap)} ${calls} per phase; ` +
    `multiplier ${String(cap)} against the serial loop's ${String(SERIAL_LOOP_DIAGNOSTICIAN_CALLS_PER_PHASE)}`
  );
}
