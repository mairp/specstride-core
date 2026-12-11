/**
 * T103 — the frozen-signature stop of spec 155 (US4; F155-FR-036, -037,
 * -043, -071; data-model.md D7; plan.md "Rule-id sets", FS): `streakOf` and
 * `frozenSignatureOf(facts)` over the pure table `FROZEN_SIGNATURE_TABLE`
 * (`packages/core/data/frozen-signature-table.json`, point
 * `stop.frozen-signature`, rows FS-0…FS-3).
 *
 *  - FS-0: the switch is off → continue.
 *  - FS-1: the newest attempt of the phase is not a gate death, or its
 *    notice has no key → continue (the streak is broken).
 *  - FS-2: the last K gate deaths of the phase stand at consecutive ordinals
 *    and carry one key → `end-phase`.
 *  - FS-3: otherwise → continue.
 *
 * THE STREAK IS DERIVED, NEVER STORED. It is read from the durable notices
 * of the phase on every call (`features/<slug>/feedback/phase<N>.<k>.md`, or
 * a record the caller read from them), so a resume and a relaunch read the
 * same streak, and nothing but a reset of the ledger — which moves the
 * notices aside — sets it aside (F155-FR-043). Only the names a directory
 * listing holds at its top level name a notice (`noticeOrdinalsOf`): a
 * `reset-<at>/` directory beside them contributes nothing.
 *
 * The key of a notice is not made here: the caller hands `keyOf(record)`
 * (`keyOf` of `packages/verification/src/summary/failing-test-ids.ts`, over
 * the KY table). A record whose key is `null` has no key (KY-3B, KY-4, an
 * open ruling): it breaks the streak and never ends a phase (FS-1).
 *
 * PURE: every function reads only its arguments.
 */
import { evaluateTable, loadTable, type LoadedTable } from "@specstride/kernel";

import { FROZEN_SIGNATURE_TABLE } from "./tables.ts";

/** The decision point of the table. */
export const FROZEN_SIGNATURE_POINT = "stop.frozen-signature" as const;

/** How one attempt of a phase ended, as its durable notice says. */
export type StreakRecordKind =
  "gate-failed" | "critic-rejected" | "malformed" | "commit-blocked" | "unknown";

/** One attempt of a phase, as a durable record describes it. */
export type StreakRecord = {
  /** The ordinal of the phase attempt, as the notice's name holds it. */
  readonly ordinal: number;
  /** How the attempt ended. */
  readonly kind: StreakRecordKind;
  /** The notice of the attempt, where it left one. */
  readonly text?: string | undefined;
};

/** A key as a reader gives it: `null` where the notice has none. */
export type StreakKey = { readonly key: string | null };

/** The reader of a record's key (the KY table through `keyOf`). */
export type StreakKeyOf = (record: StreakRecord) => StreakKey | null | undefined;

/** The streak that ends a phase: the last K gate deaths, consecutive, one key. */
export type Streak = {
  /** The number of consecutive equal gate deaths counted, up to K. */
  readonly length: number;
  /** The key they share. */
  readonly key: string;
  /** The ordinal of the oldest counted notice and of the newest. */
  readonly firstOrdinal: number;
  readonly lastOrdinal: number;
};

/** Whether a k is a whole number of at least 1 (F155-FR-036). */
export function kIsWellFormed(k: number): boolean {
  return Number.isSafeInteger(k) && k >= 1;
}

/**
 * The ordinals of the notices of `phase` a directory listing names, in
 * ascending order: the entries `phase<N>.<k>.md` at the TOP LEVEL of the
 * listing and no other. A `reset-<at>/` directory (the set-aside of
 * `--reset-counts`, F153-FR-021) is one entry that names no notice, and an
 * entry with a path separator is not a top-level name (F155-FR-043).
 */
export function noticeOrdinalsOf(names: readonly string[], phase: number): readonly number[] {
  const pattern = new RegExp(`^phase${String(phase)}\\.(\\d+)\\.md$`);
  const ordinals: number[] = [];
  for (const name of names) {
    if (name.includes("/") || name.includes("\\")) continue;
    const match = pattern.exec(name);
    if (match === null) continue;
    const ordinal = Number(match[1]);
    if (Number.isSafeInteger(ordinal) && ordinal >= 1) ordinals.push(ordinal);
  }
  return Object.freeze([...new Set(ordinals)].sort((left, right) => left - right));
}

/**
 * F155-FR-037 — the streak of one phase, from the newest attempt backwards.
 *
 * `records` are the durable records of the attempts of the phase (any order;
 * a repeated ordinal is one attempt). The walk starts at the newest record
 * and counts backwards while each attempt
 *
 *  - is a gate death (a critic rejection, a MALFORMED verdict, a commit
 *    block or an approval between two gate deaths breaks the streak), and
 *  - carries the newest's key (a notice without a key breaks the streak; a
 *    renamed failing test is another key, so it breaks the streak too), and
 *  - stands at the ordinal just below the one counted before it (ordinals
 *    are never renumbered: a gap breaks the streak).
 *
 * The count stops at `k`: the stop asks whether K consecutive equal gate
 * deaths stand, and the trail names the first and the last of those K
 * (data-model.md D7). `null` where no streak stands at the newest attempt.
 * A k that is not a whole number of at least 1 counts nothing.
 */
export function streakOf(
  records: readonly StreakRecord[],
  k: number,
  keyOf: StreakKeyOf,
): Streak | null {
  if (!kIsWellFormed(k) || records.length === 0) return null;
  const byOrdinal = new Map<number, StreakRecord>();
  for (const record of records) byOrdinal.set(record.ordinal, record);
  const ordinals = [...byOrdinal.keys()].sort((left, right) => left - right);
  const lastOrdinal = ordinals[ordinals.length - 1]!;
  const newest = byOrdinal.get(lastOrdinal)!;
  if (newest.kind !== "gate-failed") return null;
  const newestKey = keyOf(newest)?.key;
  if (newestKey === null || newestKey === undefined) return null;
  let length = 1;
  let firstOrdinal = lastOrdinal;
  while (length < k) {
    const before = byOrdinal.get(firstOrdinal - 1);
    if (before === undefined || before.kind !== "gate-failed") break;
    if (keyOf(before)?.key !== newestKey) break;
    firstOrdinal -= 1;
    length += 1;
  }
  return Object.freeze({ length, key: newestKey, firstOrdinal, lastOrdinal });
}

/** What the stop is told about one phase. */
export type FrozenSignatureFacts = {
  /** The switch `loop.stop.frozenSignature` as configuration holds it. */
  readonly switchOn: boolean;
  /** The durable records of the attempts of the phase. */
  readonly records: readonly StreakRecord[];
  /** K, through the narrowing reader (F155-FR-036). */
  readonly k: number;
  /** The reader of a record's key (KY). */
  readonly keyOf: StreakKeyOf;
};

/** The rule ids of the FS table. */
export type FrozenSignatureRuleId = "FS-0" | "FS-1" | "FS-2" | "FS-3";

/** The decision of the stop: continue, or end the phase (FS-2). */
export type FrozenSignatureVerdict =
  | { readonly choice: "continue"; readonly ruleId: FrozenSignatureRuleId }
  | {
      readonly choice: "end-phase";
      readonly ruleId: "FS-2";
      /** The key of the K equal notices. */
      readonly key: string;
      readonly k: number;
      readonly firstOrdinal: number;
      readonly lastOrdinal: number;
    };

const LOADED: LoadedTable = loadTable(FROZEN_SIGNATURE_TABLE);

/**
 * F155-FR-037, -003 — the decision of the frozen-signature stop over
 * `FROZEN_SIGNATURE_TABLE`. The streak is derived here from the durable
 * records on every call, never stored (F155-FR-043).
 */
export function frozenSignatureOf(facts: FrozenSignatureFacts): FrozenSignatureVerdict {
  const streak = facts.switchOn ? streakOf(facts.records, facts.k, facts.keyOf) : null;
  const decision = evaluateTable(LOADED, FROZEN_SIGNATURE_POINT, {
    switchOn: facts.switchOn,
    newestIsGateDeathWithKey: streak !== null,
    lastKConsecutiveEqual: streak !== null && streak.length >= facts.k,
  });
  const ruleId = decision.ruleId as FrozenSignatureRuleId;
  if (decision.choice === "end-phase" && streak !== null) {
    return Object.freeze({
      choice: "end-phase" as const,
      ruleId: "FS-2" as const,
      key: streak.key,
      k: facts.k,
      firstOrdinal: streak.lastOrdinal - streak.length + 1,
      lastOrdinal: streak.lastOrdinal,
    });
  }
  return Object.freeze({ choice: "continue" as const, ruleId });
}
