/**
 * The engine replay of spec 155 (T123 to T125; F155-SC-001, -002; plan.md
 * "Terminology": "an engine replay re-runs the post-rejection order of a phase
 * over its frozen notices with stub agents").
 *
 * What is replayed: for every phase of a recorded workspace (T019, T020:
 * `packages/cli/test/fixtures/rejections/recorded-15X-workspace/`), the
 * attempts in their ordinal order, each with the class its durable records
 * give it (`attemptFactsOf` + `rejectionClassOf` over `REJECTION_CLASS_TABLE`,
 * the reader of the report of P1), up to the attempt the phase ended by on
 * record. After every rejected attempt the frozen-signature stop is asked —
 * `frozenSignatureOf` over `FROZEN_SIGNATURE_TABLE` (FS-0…FS-3), the very
 * function the engine's seam `frozenStreakOf` hands `afterARejection`, over
 * the phase's notices so far with the key `keyOf` makes over the KY table
 * (`keyOfTheNotice`'s derivation: the digest, the marks read back from the
 * notice, the two ruling rows through `rulingOf`'s root). On `end-phase` the
 * phase ends there: the later attempts of the record are NOT spent under the
 * rule. The count of attempts under the rule is a count under the stated rule
 * (M1a), never a forecast (F155-FR-009).
 *
 * What is NOT replayed: the other places of the post-rejection order (the
 * reject limit, the MALFORMED limit, the planner, the diagnostician). They
 * change which attempt comes next, and the frozen record holds one fixed
 * sequence; the rule of M1a is the only one applied, as in `m2-frozen.py`.
 *
 * The places the order would stop are the records: the replay returns one
 * document, and `writeReplay` writes it as a file. With every switch off the
 * document is today's record (the phases end where the record ends them; T125):
 * `writeReplay` then writes today's schema, without the per-attempt lists the
 * rule's trial adds, so the written file is byte-identical to today's record.
 *
 * Nothing under the repository is written: the workspace is copied into a
 * temporary root, the ruling record is a copy under that root, and the shipped
 * `rulings-155.json` is never touched (F155-FR-011).
 */
import { createHash } from "node:crypto";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { RULINGS_155_FILE, rulingOf } from "../../../packages/contracts/src/rulings/rulings-155.ts";
import { noticesOf } from "../../../packages/cli/src/inspect/rejections-155.ts";
import { engineEventFilesOf } from "../../../packages/cli/src/inspect/select.ts";
import { controlPlaneOf } from "../../../packages/cli/src/router/guards.ts";
import { rulingRootAt } from "../../../packages/cli/src/engine/loop-config.ts";
import {
  attemptFactsOf,
  rejectionClassOf,
  type RejectionClass,
  type RunEvents,
} from "../../../packages/core/src/report/rejection-classes.ts";
import {
  frozenSignatureOf,
  type FrozenSignatureVerdict,
  type StreakRecord,
  type StreakRecordKind,
} from "../../../packages/core/src/stop/frozen-signature.ts";
import type { ReportEvent } from "../../../packages/core/src/report/rows.ts";
import {
  failingTestIdsOf,
  keyOf,
  type NoticeKey,
  type NoticeKeyRulings,
} from "../../../packages/verification/src/summary/failing-test-ids.ts";

/** The `$id` of the replay document. */
export const REPLAY_SCHEMA_ID = "specstride.replay-155/1" as const;

/** A recorded workspace of the two finished runs (FX-155-REPLAY, FX-155-REPLAY152). */
export type RecordedFeature155 = "152" | "153";

/** How the class of an attempt names it to the streak (FS-1 reads the kind). */
const KIND_OF_CLASS: Readonly<Record<Exclude<RejectionClass, "approved">, StreakRecordKind>> = {
  "gate-death": "gate-failed",
  "critic-rejected": "critic-rejected",
  malformed: "malformed",
  "commit-blocked": "commit-blocked",
  unclassified: "unknown",
};

/** One attempt of a phase as the replay spent it. */
export type ReplayAttempt = {
  readonly ordinal: number;
  /** The source class of the attempt (RC-0…RC-5). */
  readonly class: RejectionClass;
  readonly ruleId: string;
};

/** The stop as it ended a phase, when it did (FS-2). */
export type ReplayStop = {
  readonly ordinal: number;
  readonly ruleId: "FS-2";
  readonly key: string;
  readonly keyRuleId: NoticeKey["ruleId"];
  readonly k: number;
  readonly firstOrdinal: number;
  readonly lastOrdinal: number;
};

/** One phase of the replay. */
export type ReplayPhase = {
  readonly phase: number;
  /** The attempts the record holds for the phase (the approval's ordinal). */
  readonly recordedAttempts: number;
  /** The attempts spent under the rule. */
  readonly attemptsUnderRule: number;
  readonly endedBy: "approved" | "frozen-signature" | "no-approval-on-record";
  readonly stop: ReplayStop | null;
  /** The attempts spent under the rule, in order. */
  readonly attempts: readonly ReplayAttempt[];
};

/** The replay document. */
export type ReplayRecord = {
  readonly schema: typeof REPLAY_SCHEMA_ID;
  readonly fixture: string;
  readonly feature: string;
  readonly switchOn: boolean;
  readonly k: number;
  /** The two ruling rows the key reads, as the ruling record in force answers them. */
  readonly rulings: Readonly<Record<"CQ-155-20" | "CQ-155-21", string | null>>;
  /** The attempts the record holds over every phase. */
  readonly attemptsRecorded: number;
  /** The attempts spent under the rule over every phase: a count, never a forecast. */
  readonly attemptsUnderRule: number;
  /** The number of phases the rule ended. */
  readonly phasesEndedByTheRule: number;
  readonly phases: readonly ReplayPhase[];
};

/** A recorded workspace copied into a temporary root, opened as the control plane. */
export type RecordedWorkspace155 = {
  readonly root: string;
  readonly control: string;
  readonly workdir: string;
  /** The directory of the temporary ruling record (a copy; the shipped record is never written). */
  readonly rulings: string;
  readonly feature: RecordedFeature155;
  readonly slug: string;
  /** Write a copy of the shipped ruling record with `answers` applied under `rulings`; `null` opens a row. */
  readonly rule: (answers: Readonly<Record<string, string | null>>) => void;
  /** The notices and the attributed run files of the copy. */
  readonly read: () => {
    readonly notices: ReturnType<typeof noticesOf>;
    readonly runs: readonly RunEvents[];
    readonly ledger: Record<string, { phaseAttemptOrdinal: number; rejectCount: number }>;
    readonly approvals: ReadonlyMap<number, number>;
  };
  readonly cleanup: () => void;
};

const SHIPPED_RULINGS = new URL(
  "../../../packages/contracts/data/rulings-155.json",
  import.meta.url,
);

/** The bytes of the shipped ruling record (`packages/contracts/data/rulings-155.json`). */
export function shippedRulingsSha256(): string {
  return createHash("sha256").update(readFileSync(SHIPPED_RULINGS)).digest("hex");
}

/** Open a copy of a recorded workspace. Nothing is written under the repository. */
export function recordedWorkspace155(feature: RecordedFeature155): RecordedWorkspace155 {
  const root = mkdtempSync(join(tmpdir(), `specstride-replay-155-${feature}-`));
  const control = join(root, "control");
  const workdir = join(root, "workdir");
  const rulings = join(root, "rulings");
  cpSync(
    new URL(
      `../../../packages/cli/test/fixtures/rejections/recorded-${feature}-workspace/`,
      import.meta.url,
    ),
    control,
    { recursive: true },
  );
  mkdirSync(workdir);
  mkdirSync(rulings);
  // The 153 copy also holds 154's feature directory (its links): the feature
  // replayed is the one whose slug opens with the run's number.
  const features = readdirSync(join(control, "features")).sort();
  const slug = features.find((name) => name.startsWith(`${feature}-`));
  if (slug === undefined)
    throw new Error(`the copy holds no feature ${feature}-… (${features.join(", ")})`);

  const read = (): ReturnType<RecordedWorkspace155["read"]> => {
    const cp = controlPlaneOf(workdir, control);
    const files = engineEventFilesOf(cp, slug);
    const toEvent = (line: string): ReportEvent => {
      const raw = JSON.parse(line) as {
        type: string;
        at?: number;
        ts?: string;
        data: Record<string, unknown>;
      };
      return {
        type: raw.type,
        at: typeof raw.ts === "string" ? Date.parse(raw.ts) : (raw.at ?? 0),
        data: raw.data,
      };
    };
    const runs: RunEvents[] = files.read.map((file) => ({
      runId: file.logicalName,
      events: readFileSync(file.path, "utf8")
        .split("\n")
        .filter((line) => line.trim() !== "")
        .map(toEvent),
    }));
    const ledger = JSON.parse(
      readFileSync(join(control, "features", slug, "ledger.json"), "utf8"),
    ) as Record<string, { phaseAttemptOrdinal: number; rejectCount: number }>;
    const approvals = new Map<number, number>();
    for (const run of runs) {
      for (const event of run.events) {
        if (event.type !== "phase.ended") continue;
        const phase = event.data.phase;
        const attempt = event.data.attempt;
        const outcome = event.data.outcome;
        if (typeof phase !== "number" || typeof attempt !== "number") continue;
        if (outcome !== undefined && outcome !== null && outcome !== "approved") continue;
        approvals.set(phase, Math.max(approvals.get(phase) ?? 0, attempt));
      }
    }
    return { notices: noticesOf(control, slug), runs, ledger, approvals };
  };

  return {
    root,
    control,
    workdir,
    rulings,
    feature,
    slug,
    read,
    rule: (answers) => {
      const shipped = JSON.parse(readFileSync(SHIPPED_RULINGS, "utf8")) as {
        rows: Record<string, unknown>;
      };
      writeFileSync(
        join(rulings, RULINGS_155_FILE),
        `${JSON.stringify(
          {
            ...shipped,
            rows: {
              ...shipped.rows,
              ...Object.fromEntries(
                Object.entries(answers).map(([row, answer]) => [
                  row,
                  answer === null
                    ? { answer: null, ruledOn: null }
                    : { answer, ruledOn: "2026-12-09" },
                ]),
              ),
            },
          },
          null,
          2,
        )}\n`,
      );
    },
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  };
}

/** The options of the replay. */
export type ReplayOptions = {
  /** `loop.stop.frozenSignature` as if configuration held it (FS-0 when off). */
  readonly switchOn: boolean;
  /** K (F155-FR-036; 3 by default). */
  readonly k?: number;
};

/**
 * The engine replay of the recorded workspace over its frozen notices.
 *
 * Every phase's attempts are walked in ordinal order from the durable records.
 * An approved attempt ends the phase (the record's end). After every other
 * attempt the stop is asked over the notices so far; on `end-phase` the phase
 * ends there and the attempts the record holds after it are not spent.
 */
export function replayOf(workspace: RecordedWorkspace155, options: ReplayOptions): ReplayRecord {
  const k = options.k ?? 3;
  const { notices, runs, ledger, approvals } = workspace.read();
  const attempts = attemptFactsOf({ runs, notices });
  const textOf = new Map(
    notices.map((notice) => [`${notice.phase}|${notice.attempt}`, notice.text]),
  );
  // The recorded notices predate the marks (the switch `loop.digest.marks` is
  // off in the record): no notice carries a `marks:` line, so the marks are {}.
  for (const notice of notices) {
    if (/^marks: /m.test(notice.text)) {
      throw new Error(
        `notice ${notice.phase}.${notice.attempt} carries a marks line; the replay reads none`,
      );
    }
  }
  // The ruling rows the key reads, through `rulingOf`'s root (the copy under
  // the temporary root; the shipped record where no copy was written).
  const root = rulingRootAt(workspace.rulings);
  const rulings: NoticeKeyRulings = {
    "CQ-155-20": rulingOf("CQ-155-20", root)?.answer ?? null,
    "CQ-155-21": rulingOf("CQ-155-21", root)?.answer ?? null,
  };
  const keyOfTheNotice = (record: StreakRecord): NoticeKey | null => {
    if (record.text === undefined) return null;
    return keyOf(failingTestIdsOf(record.text), {}, rulings, record.text);
  };

  const classOf = new Map<string, { class: RejectionClass; ruleId: string }>();
  const highestOrdinal = new Map<number, number>();
  for (const attempt of attempts) {
    const decision = rejectionClassOf(attempt.facts);
    classOf.set(`${attempt.phase}|${attempt.attempt}`, {
      class: decision.choice,
      ruleId: decision.ruleId,
    });
    highestOrdinal.set(
      attempt.phase,
      Math.max(highestOrdinal.get(attempt.phase) ?? 0, attempt.attempt),
    );
  }

  const phases = new Set<number>([
    ...Object.keys(ledger).map(Number),
    ...highestOrdinal.keys(),
    ...approvals.keys(),
  ]);
  const replayed: ReplayPhase[] = [];
  for (const phase of [...phases].sort((left, right) => left - right)) {
    const ledgerOrdinal = ledger[String(phase)]?.phaseAttemptOrdinal ?? 0;
    const approval = approvals.get(phase);
    const recordedAttempts = Math.max(
      approval ?? 0,
      ledgerOrdinal > 0 ? ledgerOrdinal + 1 : 0,
      highestOrdinal.get(phase) ?? 0,
    );
    const spent: ReplayAttempt[] = [];
    const records: StreakRecord[] = [];
    let stop: ReplayStop | null = null;
    let endedBy: ReplayPhase["endedBy"] =
      approval === undefined ? "no-approval-on-record" : "approved";
    for (let ordinal = 1; ordinal <= recordedAttempts; ordinal += 1) {
      const found = classOf.get(`${phase}|${ordinal}`);
      const classOfAttempt = found?.class ?? "unclassified";
      const ruleId = found?.ruleId ?? "RC-0";
      spent.push({ ordinal, class: classOfAttempt, ruleId });
      if (classOfAttempt === "approved") break;
      const text = textOf.get(`${phase}|${ordinal}`);
      records.push({
        ordinal,
        kind: KIND_OF_CLASS[classOfAttempt],
        ...(text === undefined ? {} : { text }),
      });
      const verdict: FrozenSignatureVerdict = frozenSignatureOf({
        switchOn: options.switchOn,
        records,
        k,
        keyOf: keyOfTheNotice,
      });
      if (verdict.choice === "end-phase") {
        const newest = records[records.length - 1]!;
        const keyOfNewest = keyOfTheNotice(newest);
        if (keyOfNewest === null || keyOfNewest.key === null) {
          throw new Error(
            "the stop ended the phase on a notice without a key (FS-1 says continue)",
          );
        }
        endedBy = "frozen-signature";
        stop = {
          ordinal,
          ruleId: verdict.ruleId,
          key: verdict.key,
          keyRuleId: keyOfNewest.ruleId,
          k: verdict.k,
          firstOrdinal: verdict.firstOrdinal,
          lastOrdinal: verdict.lastOrdinal,
        };
        break;
      }
    }
    replayed.push({
      phase,
      recordedAttempts,
      attemptsUnderRule: spent.length,
      endedBy,
      stop,
      attempts: spent,
    });
  }

  return {
    schema: REPLAY_SCHEMA_ID,
    fixture: `FX-155-REPLAY${workspace.feature === "153" ? "" : "152"}`,
    feature: workspace.slug,
    switchOn: options.switchOn,
    k,
    rulings,
    attemptsRecorded: replayed.reduce((sum, phase) => sum + phase.recordedAttempts, 0),
    attemptsUnderRule: replayed.reduce((sum, phase) => sum + phase.attemptsUnderRule, 0),
    phasesEndedByTheRule: replayed.filter((phase) => phase.endedBy === "frozen-signature").length,
    phases: replayed,
  };
}

/** The bytes of a replay document (one encoding, so two documents compare as bytes). */
export function replayBytesOf(record: ReplayRecord): Buffer {
  return Buffer.from(`${JSON.stringify(record, null, 2)}\n`, "utf8");
}

/**
 * Write a replay document atomically to `file` (the directory is made where
 * it does not exist) and return its path and sha256. The file is the durable
 * record the tests read back (the witness of the verification obligations).
 *
 * With every switch off the written document is today's record: the per-attempt
 * lists of the rule's trial are not written (T125, F155-SC-002). The in-memory
 * record is left as it is.
 */
export function writeReplay(record: ReplayRecord, file: string): { path: string; sha256: string } {
  mkdirSync(join(file, ".."), { recursive: true });
  const toWrite = record.switchOn
    ? record
    : { ...record, phases: record.phases.map((row) => ({ ...row, attempts: [] })) };
  const bytes = replayBytesOf(toWrite);
  writeFileSync(`${file}.tmp`, bytes);
  renameSync(`${file}.tmp`, file);
  return { path: file, sha256: createHash("sha256").update(bytes).digest("hex") };
}
