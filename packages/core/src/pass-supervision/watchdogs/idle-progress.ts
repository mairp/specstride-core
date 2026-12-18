/**
 * T022 of feature 118 — the idle watchdog and the disk-progress watchdog
 * (F118-FR-003; C-058; B-0601, B-0603, B-0707, B-0711).
 *
 * Both are pure functions over the observations the tick loop (T025) hands
 * in: the clock, the CPU sum of the pass tree (the `ProcessList` port) and
 * the newest modification time under the progress roots (the `FileReader`
 * port). No file and no process is read here.
 *
 * Idle: the pass is ended only after the idle period in which the CPU sum of
 * the whole process tree did not change, with the kill reason `idle_timeout`
 * (default period 900 seconds).
 *
 * Progress: checked every fourth tick only; any file created or modified
 * under the progress roots resets the timer; after the progress period
 * without a change the pass is ended with the kill reason `progress_stall`
 * (default period 1,800 seconds; a period of 0 disables the watchdog).
 */

/** The default idle period of the idle watchdog, in seconds (F118-FR-001). */
export const IDLE_TIMEOUT_DEFAULT_SEC = 900;

/** The default progress period of the disk-progress watchdog, in seconds. */
export const PROGRESS_TIMEOUT_DEFAULT_SEC = 1800;

/** The disk-progress watchdog is checked every fourth tick (F118-FR-002). */
export const PROGRESS_EVERY_NTH_TICK = 4;

/** What the idle watchdog decided. */
export interface IdleKill {
  readonly reason: "idle_timeout";
  /** How long the pass had run when the idle period was judged spent. */
  readonly elapsedSec: number;
  /** How long the CPU sum had stayed unchanged, in seconds. */
  readonly idleSec: number;
}

/** The observations one idle check reads (all times in milliseconds). */
export interface IdleCheck {
  /** The time of this tick. */
  readonly nowMs: number;
  /** When the pass started. */
  readonly startedAtMs: number;
  /** The idle period in force, in seconds (0 does not disable — the pass
   *  must stay bounded; only the progress watchdog has a 0 = off). */
  readonly idleTimeoutSec: number;
  /** The CPU sum of the pass tree at this tick (`ProcessList` port). */
  readonly cpuSumMs: number;
  /** The CPU sum at the previous tick (equal means "no progress"). */
  readonly previousCpuSumMs: number;
  /** The last time the CPU sum changed. */
  readonly cpuLastChangedAtMs: number;
}

/**
 * The idle watchdog. Fires only when the CPU sum of the whole tree is
 * unchanged since the previous tick AND has been unchanged for at least the
 * whole idle period. A tree that burned CPU in between resets the clock.
 */
export function idleWatchdog(check: IdleCheck): IdleKill | undefined {
  const unchangedThisTick = check.cpuSumMs === check.previousCpuSumMs;
  if (!unchangedThisTick) return undefined;
  const unchangedForMs = check.nowMs - check.cpuLastChangedAtMs;
  if (unchangedForMs < check.idleTimeoutSec * 1000) return undefined;
  return {
    reason: "idle_timeout",
    elapsedSec: Math.round((check.nowMs - check.startedAtMs) / 1000),
    idleSec: Math.round(unchangedForMs / 1000),
  };
}

/** What the disk-progress watchdog decided. */
export interface ProgressKill {
  readonly reason: "progress_stall";
  readonly elapsedSec: number;
  /** How long nothing under the roots had changed, in seconds. */
  readonly stallSec: number;
}

/** The observations one disk-progress check reads (times in milliseconds). */
export interface ProgressCheck {
  readonly nowMs: number;
  readonly startedAtMs: number;
  /** The progress period in force, in seconds; 0 disables the watchdog. */
  readonly progressTimeoutSec: number;
  /** The newest modification time under the roots this tick observed, or
   *  the pass start when nothing exists yet. */
  readonly newestModifiedAtMs: number;
  /** The newest modification time the previous ticks observed. */
  readonly lastRecordedProgressAtMs: number;
}

/** True when the disk-progress watchdog runs on this tick (every fourth). */
export function progressDueThisTick(tick: number): boolean {
  return tick % PROGRESS_EVERY_NTH_TICK === 0;
}

/**
 * The disk-progress watchdog. A file created or modified under the roots
 * (a newer `newestModifiedAtMs`) resets the timer by being newer than the
 * recorded progress; after the progress period without a change the pass is
 * ended with `progress_stall`.
 */
export function progressWatchdog(check: ProgressCheck): ProgressKill | undefined {
  if (check.progressTimeoutSec === 0) return undefined;
  const newest = Math.max(check.newestModifiedAtMs, check.lastRecordedProgressAtMs);
  const quietForMs = check.nowMs - newest;
  if (quietForMs < check.progressTimeoutSec * 1000) return undefined;
  return {
    reason: "progress_stall",
    elapsedSec: Math.round((check.nowMs - check.startedAtMs) / 1000),
    stallSec: Math.round(quietForMs / 1000),
  };
}

/* ------------------------------------------------------------------ *
 * F159-FR-014 — the idle ceiling of the proposer (T031 of feature 159)
 * ------------------------------------------------------------------ */

/**
 * F159-FR-014 — the default of the idle ceiling, in seconds, read from the
 * key `roles.proposer.idleSec` (the roles/limits input the settings of this
 * module group resolve; `proposerIdleSec` in `../settings.ts`).
 */
export const PROPOSER_IDLE_SEC_DEFAULT = 900;

/**
 * F159-FR-014 — the configuration key of the idle ceiling.
 */
export const PROPOSER_IDLE_SEC_KEY = "roles.proposer.idleSec" as const;

/**
 * F159-FR-014 — `SPECSTRIDE_LIMITS=off` lifts neither the idle ceiling nor
 * the no-progress breaker. The ceiling bounds a pass that produces nothing,
 * not a pass that takes long, so it is not a time limit of the switch and
 * nothing in this module reads the environment: the value arrives resolved
 * by `../settings.ts`, which consults no `SPECSTRIDE_LIMITS` either. The
 * constant records the decision for a reader who comes looking for it.
 */
export const THE_IDLE_CEILING_IS_NOT_LIFTED_BY_LIMITS_OFF = true as const;

/** What the idle-ceiling check reads (all times in milliseconds). */
export interface IdleCeilingCheck {
  /** The time of this tick. */
  readonly nowMs: number;
  /** When the pass started. */
  readonly startedAtMs: number;
  /** The idle ceiling in force, in seconds (`roles.proposer.idleSec`; 900). */
  readonly idleSec: number;
  /** The last time the pass made progress, or `undefined` when the pass has
   *  made none yet — the ceiling then counts from the pass start. */
  readonly lastProgressAtMs: number | undefined;
}

/**
 * What the idle ceiling decided. The reason is `progress_stall` and its
 * class `futility`, as row 10 of annex X §X.6 classes it
 * (`./reasons.ts`), which the closed set of `@specstride/contracts` holds
 * too — no extension of either family was needed.
 */
export interface IdleCeilingKill {
  readonly reason: "progress_stall";
  readonly class: "futility";
  /** How long the pass had run when the ceiling was judged spent. */
  readonly elapsedSec: number;
  /** How long the pass had made no progress, in seconds. */
  readonly idleSec: number;
}

/**
 * The idle ceiling of the proposer (F159-FR-014). A pass with no progress
 * for `idleSec` seconds, counted from the LAST PROGRESS, is ended: the kill
 * carries the reason `progress_stall` and the class `futility`, and the pass
 * it ends counts toward the no-progress breaker (F103-FR-017) as any ended
 * pass does — the ceiling does not bypass the accounting, it is one more
 * way a pass ends.
 *
 * There is no 0 = off: the ceiling bounds a pass that produces nothing, so
 * like the CPU idle period it must stay bounded; only the disk-progress
 * watchdog of F118 has a period of 0 that disables it. `SPECSTRIDE_LIMITS=off`
 * lifts neither (see `THE_IDLE_CEILING_IS_NOT_LIFTED_BY_LIMITS_OFF`).
 */
export function idleCeilingWatchdog(check: IdleCeilingCheck): IdleCeilingKill | undefined {
  // A non-positive ceiling is treated as the default, never as off: the
  // pass must stay bounded (F159-FR-014).
  const ceilingSec = check.idleSec > 0 ? check.idleSec : PROPOSER_IDLE_SEC_DEFAULT;
  const lastProgressAtMs = check.lastProgressAtMs ?? check.startedAtMs;
  const idleForMs = check.nowMs - lastProgressAtMs;
  if (idleForMs < ceilingSec * 1000) return undefined;
  return {
    reason: "progress_stall",
    class: "futility",
    elapsedSec: Math.round((check.nowMs - check.startedAtMs) / 1000),
    idleSec: Math.round(idleForMs / 1000),
  };
}
