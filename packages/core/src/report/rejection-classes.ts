/**
 * T047 — the source class of an attempt (spec 155, F155-FR-014, F155-FR-003,
 * F155-FR-005; data-model.md D1; plan.md "Rule-id sets", RC).
 *
 * `rejectionClassOf(attempt)` is the decision of the pure table
 * `REJECTION_CLASS_TABLE` (`packages/core/data/rejection-class-table.json`, point
 * `report.rejection-class`), evaluated through the house op-tree of
 * `@specstride/kernel`. The rows run in the table's order and the first match decides:
 *
 * - RC-1: the attempt ended at the verification gate → `gate-death`;
 * - RC-2: the critic's verdict was REJECTED → `critic-rejected`;
 * - RC-3: the verdict was MALFORMED → `malformed`;
 * - RC-4: approved, and the approval commit was blocked → `commit-blocked`;
 * - RC-5: approved and committed → `approved`;
 * - RC-0 (default): `unclassified`.
 *
 * No model classifies an attempt (F155-FR-005). The four facts come from durable
 * records only: the feedback kind of the attempt's notice
 * (`features/<slug>/feedback/phase<N>.<k>.md` or its set-aside copy), `attempt.ended`
 * (`endCause`), the verdict events (`critic.call`), `commit_gate.blocked` and
 * `phase.ended`. `attemptFactsOf` reads them.
 *
 * Pure: no I/O, no clock, no randomness. The reader (`packages/cli/src/inspect/`)
 * hands in the run files' events and the notices' text.
 */
import { evaluateTable, loadTable, type LoadedTable } from "@specstride/kernel";
import type { ReportEvent } from "./rows.ts";
import { REJECTION_CLASS_TABLE } from "./tables-155.ts";

/** The decision point of the table. */
export const REJECTION_CLASS_POINT = "report.rejection-class";

/** The six classes of the table, in its order (the five source classes and `unclassified`). */
export const REJECTION_CLASSES = Object.freeze([
  "gate-death",
  "critic-rejected",
  "malformed",
  "commit-blocked",
  "approved",
  "unclassified",
] as const);

/** One class of the table. */
export type RejectionClass = (typeof REJECTION_CLASSES)[number];

/** The verdict on record for an attempt; `none` where no record gives one. */
export type AttemptVerdict = "REJECTED" | "MALFORMED" | "APPROVED" | "none";

/** The four signals of `report.rejection-class`, each read from a durable record. */
export type RejectionClassFacts = {
  /** The attempt ended at the verification gate (RC-1). */
  readonly endedGateFailed: boolean;
  /** The critic's verdict on record (RC-2, RC-3, RC-4, RC-5). */
  readonly verdict: AttemptVerdict;
  /** The commit gate blocked the approval commit (RC-4). */
  readonly commitBlocked: boolean;
  /** The approval was committed (RC-5). */
  readonly committed: boolean;
};

/** One decision: the class and the rule id that fired. */
export type RejectionClassDecision = {
  readonly choice: RejectionClass;
  readonly ruleId: string;
};

const LOADED: LoadedTable = loadTable(REJECTION_CLASS_TABLE);

/**
 * F155-FR-014 — the source class of one attempt over `REJECTION_CLASS_TABLE`,
 * with the rule id (RC-1…RC-5, RC-0).
 */
export function rejectionClassOf(attempt: RejectionClassFacts): RejectionClassDecision {
  const decision = evaluateTable(LOADED, REJECTION_CLASS_POINT, {
    endedGateFailed: attempt.endedGateFailed === true,
    verdict: attempt.verdict,
    commitBlocked: attempt.commitBlocked === true,
    committed: attempt.committed === true,
  });
  return { choice: decision.choice as RejectionClass, ruleId: decision.ruleId };
}

/** The feedback kind of a rejection notice, read from the heading the engine writes. */
export type NoticeKind =
  "gate-failed" | "critic-rejected" | "malformed" | "commit-blocked" | "unknown";

/** `# Phase <N> deterministic verification gate rejected` (`verification/src/gate/feedback.ts`). */
const GATE_HEADING = /^# Phase \d+ deterministic verification gate rejected\b/;
/** The notice `core/src/gate/feedback.ts` writes when the gate failed before the critic. */
const GATE_NOT_CALLED =
  /^> The verification gate failed in mode `[^`]*`, so the critic was not called\.$/m;
/** `# Phase <N> — attempt <k> was not approved: the commit gate blocked the approval commit`. */
const COMMIT_BLOCKED_HEADING = /^# Phase \d+ — .*the commit gate blocked the approval commit\s*$/;
/** `# Phase <N> — critic feedback (<RESULT>)` (`core/src/gate/feedback.ts`). */
const CRITIC_HEADING = /^# Phase \d+ — critic feedback \(([A-Z]+)\)\s*$/;

/**
 * The feedback kind of one notice: the engine's own heading and its fixed
 * "the critic was not called" line, never a reading of the critic's prose.
 */
export function noticeKindOf(text: string): NoticeKind {
  const normalised = text.replace(/\r\n?/g, "\n");
  const first = normalised.split("\n", 1)[0] ?? "";
  if (GATE_HEADING.test(first)) return "gate-failed";
  if (COMMIT_BLOCKED_HEADING.test(first)) return "commit-blocked";
  const critic = CRITIC_HEADING.exec(first);
  if (critic !== null) {
    if (GATE_NOT_CALLED.test(normalised)) return "gate-failed";
    if (critic[1] === "REJECTED") return "critic-rejected";
    if (critic[1] === "MALFORMED") return "malformed";
  }
  return "unknown";
}

/** One rejection notice of the feature: its phase, its attempt ordinal and its text. */
export type RejectionNotice = {
  readonly phase: number;
  readonly attempt: number;
  readonly text: string;
};

/** The events of one attributed run file. */
export type RunEvents = {
  readonly runId: string;
  readonly events: readonly ReportEvent[];
};

/** One unique attempt (phase, ordinal) with its run and its facts. */
export type AttemptRecord = {
  readonly phase: number;
  readonly attempt: number;
  /** The run file whose `attempt.started` for it is the latest; `null` where none started it. */
  readonly run: string | null;
  readonly facts: RejectionClassFacts;
};

function whole(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 1 ? value : null;
}

/** `gate:<phase>:<attempt>:prompt`, the prompt reference of a `critic.call`. */
const PROMPT_REF = /^gate:(\d+):(\d+):/;

const VERDICT_OF_END_CAUSE: Readonly<Record<string, AttemptVerdict>> = {
  rejected: "REJECTED",
  malformed: "MALFORMED",
  approved: "APPROVED",
};

const VERDICT_OF_KIND: Readonly<Record<NoticeKind, AttemptVerdict>> = {
  "gate-failed": "none",
  "critic-rejected": "REJECTED",
  malformed: "MALFORMED",
  // The commit gate blocks only the commit of an APPROVED attempt.
  "commit-blocked": "APPROVED",
  unknown: "none",
};

type Mutable = {
  run: string | null;
  runAt: number;
  endedGateFailed: boolean;
  noticeVerdict: AttemptVerdict;
  eventVerdict: AttemptVerdict;
  commitBlocked: boolean;
  committed: boolean;
};

/**
 * The facts of every unique attempt of the feature, from durable records:
 *
 * - the attempts are the union of the `attempt.started` records of the attributed
 *   run files, the notices and the approvals (`phase.ended`), one per (phase, ordinal);
 * - `endedGateFailed`: the notice's kind is `gate-failed`, or an `attempt.ended`
 *   carries `endCause: verification-failed`;
 * - `verdict`: the notice's kind where a notice exists; else the last `critic.call`
 *   of the attempt, else its `attempt.ended` end cause, else `APPROVED` for an
 *   attempt `phase.ended` approved;
 * - `commitBlocked`: a `commit-blocked` notice or a `commit_gate.blocked` event;
 * - `committed`: a `phase.ended` whose outcome is `approved` (or absent: the old
 *   vocabulary, as `reportRowsOf` reads it), or `attempt.ended` `approved`.
 *
 * Sorted by phase, then ordinal.
 */
export function attemptFactsOf(input: {
  readonly runs: readonly RunEvents[];
  readonly notices: readonly RejectionNotice[];
}): readonly AttemptRecord[] {
  const byKey = new Map<string, { phase: number; attempt: number; m: Mutable }>();
  const at = (phase: number, attempt: number): Mutable => {
    const key = `${phase}|${attempt}`;
    let entry = byKey.get(key);
    if (entry === undefined) {
      entry = {
        phase,
        attempt,
        m: {
          run: null,
          runAt: Number.NEGATIVE_INFINITY,
          endedGateFailed: false,
          noticeVerdict: "none",
          eventVerdict: "none",
          commitBlocked: false,
          committed: false,
        },
      };
      byKey.set(key, entry);
    }
    return entry.m;
  };
  for (const run of input.runs) {
    for (const event of run.events) {
      const data = event.data;
      if (event.type === "critic.call") {
        const ref = typeof data.promptRef === "string" ? PROMPT_REF.exec(data.promptRef) : null;
        const outcome = data.outcome;
        if (
          ref !== null &&
          (outcome === "REJECTED" || outcome === "MALFORMED" || outcome === "APPROVED")
        ) {
          at(Number(ref[1]), Number(ref[2])).eventVerdict = outcome;
        }
        continue;
      }
      const phase = whole(data.phase);
      const attempt = whole(data.attempt);
      if (phase === null || attempt === null) continue;
      if (event.type === "attempt.started") {
        const m = at(phase, attempt);
        if (event.at >= m.runAt) {
          m.run = run.runId;
          m.runAt = event.at;
        }
      } else if (event.type === "attempt.ended") {
        const m = at(phase, attempt);
        const cause = data.endCause;
        if (cause === "verification-failed") m.endedGateFailed = true;
        if (typeof cause === "string" && VERDICT_OF_END_CAUSE[cause] !== undefined) {
          if (m.eventVerdict === "none") m.eventVerdict = VERDICT_OF_END_CAUSE[cause]!;
          if (cause === "approved") m.committed = true;
        }
      } else if (event.type === "commit_gate.blocked") {
        at(phase, attempt).commitBlocked = true;
      } else if (event.type === "phase.ended") {
        const outcome = data.outcome;
        if (outcome === undefined || outcome === null || outcome === "approved") {
          at(phase, attempt).committed = true;
        }
      }
    }
  }
  for (const notice of input.notices) {
    const m = at(notice.phase, notice.attempt);
    const kind = noticeKindOf(notice.text);
    if (kind === "gate-failed") m.endedGateFailed = true;
    if (kind === "commit-blocked") m.commitBlocked = true;
    m.noticeVerdict = VERDICT_OF_KIND[kind];
  }
  return Object.freeze(
    [...byKey.values()]
      .sort((a, b) => a.phase - b.phase || a.attempt - b.attempt)
      .map(({ phase, attempt, m }) => {
        let verdict: AttemptVerdict = m.noticeVerdict !== "none" ? m.noticeVerdict : m.eventVerdict;
        if (verdict === "none" && m.committed) verdict = "APPROVED";
        return Object.freeze({
          phase,
          attempt,
          run: m.run,
          facts: Object.freeze({
            endedGateFailed: m.endedGateFailed,
            verdict,
            commitBlocked: m.commitBlocked,
            committed: m.committed,
          }),
        });
      }),
  );
}

/** The counts of the six classes (the `classes[]` item of `report-rows-155.schema.json`). */
export type ClassCounts = {
  readonly gateDeath: number;
  readonly criticRejected: number;
  readonly malformed: number;
  readonly commitBlocked: number;
  readonly approved: number;
  readonly unclassified: number;
};

const FIELD_OF: Readonly<Record<RejectionClass, keyof ClassCounts>> = {
  "gate-death": "gateDeath",
  "critic-rejected": "criticRejected",
  malformed: "malformed",
  "commit-blocked": "commitBlocked",
  approved: "approved",
  unclassified: "unclassified",
};

function zero(): { -readonly [K in keyof ClassCounts]: number } {
  return {
    gateDeath: 0,
    criticRejected: 0,
    malformed: 0,
    commitBlocked: 0,
    approved: 0,
    unclassified: 0,
  };
}

/** The class counts over the attributed run files, per phase and per run. */
export type ClassCountsReport = {
  /** Over every attempt of the attributed run files (never a segment figure). */
  readonly total: ClassCounts;
  readonly perPhase: readonly { readonly phase: number; readonly counts: ClassCounts }[];
  /** Per run file; an attempt no run file started is counted under `run: null`. */
  readonly perRun: readonly { readonly run: string | null; readonly counts: ClassCounts }[];
};

/**
 * F155-FR-014 — the count of attempts in each of the five source classes and
 * `unclassified`, over all the attempts, per phase (ascending) and per run (in
 * order of first appearance).
 */
export function classCountsOf(attempts: readonly AttemptRecord[]): ClassCountsReport {
  const total = zero();
  const perPhase = new Map<number, ReturnType<typeof zero>>();
  const perRun = new Map<string | null, ReturnType<typeof zero>>();
  for (const attempt of attempts) {
    const field = FIELD_OF[rejectionClassOf(attempt.facts).choice];
    total[field] += 1;
    if (!perPhase.has(attempt.phase)) perPhase.set(attempt.phase, zero());
    perPhase.get(attempt.phase)![field] += 1;
    if (!perRun.has(attempt.run)) perRun.set(attempt.run, zero());
    perRun.get(attempt.run)![field] += 1;
  }
  return Object.freeze({
    total: Object.freeze(total),
    perPhase: Object.freeze(
      [...perPhase.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([phase, counts]) => Object.freeze({ phase, counts: Object.freeze(counts) })),
    ),
    perRun: Object.freeze(
      [...perRun.entries()].map(([run, counts]) =>
        Object.freeze({ run, counts: Object.freeze(counts) }),
      ),
    ),
  });
}
