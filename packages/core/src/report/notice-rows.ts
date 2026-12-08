/**
 * T049, T051, T052 — the notice rows, the frozen runs and the shares of the report
 * (spec 155, F155-FR-015, -016, -017; data-model.md D1).
 *
 * - `noticeRowsOf(notices, reader)`: per notice its size in bytes and lines and whether
 *   it carried a digest; counted per phase, per run and over the attributed run files
 *   (F155-FR-015).
 * - `frozenRunsOf(notices, reader)`: per phase, the longest run of consecutive attempts
 *   whose rejected notices have equal keys, with its first and last ordinal, labelled
 *   `count` (F155-FR-016). The key of a digest-bearing notice is its failing-test ids and
 *   exit codes (`failingTestIdsOf`). Where the marker section is empty (the `v1`
 *   `node --test` form the record holds), the named tests of the stdout tail are used
 *   (`namedFailingTestsOf`). The key of any other notice is its bytes. This is the
 *   form the record was measured in (M1). No ruling is read here: KY-3's branch
 *   (CQ-155-20) is the stop's, not the report's (data-model.md D13).
 * - `actionabilitySharesOf(notices, writeScopes, readers)`: among the named failing
 *   tests of the digest-bearing red-gate notices, the shares in scope, out of scope
 *   (OS rule), marked baseline (BM rule) and flaky. "not derivable" stands where the
 *   record cannot give a share, never a number, and never the words "not baseline"
 *   (F155-FR-017).
 * - `approvalSharesOf(events)`: approvals per attempt started (`reportRowsOf`'s
 *   definition in `rows.ts`), and the approvals on the attempt right after a hint and right
 *   after a critic rejection, each labelled `share` (F155-FR-017).
 *
 * Pure: no I/O, no clock, no randomness. `@specstride/core` may not import
 * the verification package (the package graph), so the digest reader
 * (`failingTestIdsOf`, `namedFailingTestsOf` of
 * `packages/verification/src/summary/failing-test-ids.ts`) is handed in by the cli.
 */
import { evaluateTable, loadTable, type LoadedTable } from "@specstride/kernel";
import { BASELINE_MARK_TABLE, SCOPE_MARK_TABLE } from "../gate/tables-155.ts";
import { noticeKindOf, type NoticeKind, type RejectionNotice } from "./rejection-classes.ts";
import { reportRowsOf, type ReportEvent } from "./rows.ts";

/** The printed value of a share the record cannot give (F155-FR-017). */
export const NOT_DERIVABLE = "not derivable" as const;

/** The size under which a red-gate notice is counted small (the ledger's row T2). */
export const NOTICE_SIZE_LIMIT_BYTES = 400;

/** What the report needs of `failingTestIdsOf` (`specstride.notice-digest/1`). */
export type NoticeDigestView = {
  readonly digestPresent: boolean;
  readonly failingTestIds: readonly string[];
  readonly commands: readonly {
    readonly exitCode: number;
    readonly flaky: readonly [number, number] | null;
  }[];
};

/** The digest reader of the verification package, handed in by the caller. */
export type NoticeDigestReader = {
  readonly failingTestIdsOf: (notice: string) => NoticeDigestView;
  readonly namedFailingTestsOf: (notice: string) => {
    readonly source: string;
    readonly ids: readonly string[];
  };
};

/** One notice of the feature, with the run of its attempt where known. */
export type ReportNotice = RejectionNotice & { readonly run?: string | null };

/** One row per notice (the `notices[]` item of `report-rows-155.schema.json`, with its kind). */
export type NoticeRow = {
  readonly phase: number;
  readonly attempt: number;
  readonly run: string | null;
  readonly kind: NoticeKind;
  readonly bytes: number;
  readonly lines: number;
  readonly digestPresent: boolean;
};

/** The counts of the notices of one scope. */
export type NoticeCounts = {
  readonly notices: number;
  /** Notices of a gate death (the feedback kind `gate-failed`). */
  readonly redGate: number;
  /** Red-gate notices under `NOTICE_SIZE_LIMIT_BYTES`. */
  readonly redGateUnderLimit: number;
  readonly redGateWithDigest: number;
};

export type NoticeRowsReport = {
  readonly rows: readonly NoticeRow[];
  readonly total: NoticeCounts;
  readonly perPhase: readonly { readonly phase: number; readonly counts: NoticeCounts }[];
  readonly perRun: readonly { readonly run: string | null; readonly counts: NoticeCounts }[];
};

const ENCODER = new TextEncoder();

/** The size in UTF-8 bytes of a text. */
function bytesOf(text: string): number {
  return ENCODER.encode(text).length;
}

/** The lines of a text: its line feeds, plus an unterminated last line. */
function linesOf(text: string): number {
  if (text === "") return 0;
  const normalised = text.replace(/\r\n?/g, "\n");
  const feeds = normalised.split("\n").length - 1;
  return normalised.endsWith("\n") ? feeds : feeds + 1;
}

function byOrdinal<T extends RejectionNotice>(notices: readonly T[]): readonly T[] {
  return [...notices].sort((a, b) => a.phase - b.phase || a.attempt - b.attempt);
}

function zeroCounts(): { -readonly [K in keyof NoticeCounts]: number } {
  return { notices: 0, redGate: 0, redGateUnderLimit: 0, redGateWithDigest: 0 };
}

/**
 * T049 — F155-FR-015: per notice its bytes, lines and whether it carried a digest
 * (`failingTestIdsOf(...).digestPresent`); the counts per phase (ascending), per run
 * (first appearance) and over all the notices.
 */
export function noticeRowsOf(
  notices: readonly ReportNotice[],
  reader: NoticeDigestReader,
): NoticeRowsReport {
  const rows: NoticeRow[] = byOrdinal(notices).map((notice) =>
    Object.freeze({
      phase: notice.phase,
      attempt: notice.attempt,
      run: notice.run ?? null,
      kind: noticeKindOf(notice.text),
      bytes: bytesOf(notice.text),
      lines: linesOf(notice.text),
      digestPresent: reader.failingTestIdsOf(notice.text).digestPresent,
    }),
  );
  const total = zeroCounts();
  const perPhase = new Map<number, ReturnType<typeof zeroCounts>>();
  const perRun = new Map<string | null, ReturnType<typeof zeroCounts>>();
  for (const row of rows) {
    if (!perPhase.has(row.phase)) perPhase.set(row.phase, zeroCounts());
    if (!perRun.has(row.run)) perRun.set(row.run, zeroCounts());
    for (const counts of [total, perPhase.get(row.phase)!, perRun.get(row.run)!]) {
      counts.notices += 1;
      if (row.kind !== "gate-failed") continue;
      counts.redGate += 1;
      if (row.bytes < NOTICE_SIZE_LIMIT_BYTES) counts.redGateUnderLimit += 1;
      if (row.digestPresent) counts.redGateWithDigest += 1;
    }
  }
  return Object.freeze({
    rows: Object.freeze(rows),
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

/** The named failing tests of a digest-bearing notice: the marker ids, else the tail's. */
function namedIdsOf(text: string, digest: NoticeDigestView, reader: NoticeDigestReader) {
  return digest.failingTestIds.length > 0
    ? digest.failingTestIds
    : reader.namedFailingTestsOf(text).ids;
}

/** The key a notice is compared by in a frozen run, and its kind. */
function frozenKeyOf(
  text: string,
  reader: NoticeDigestReader,
): { readonly key: string; readonly kind: "ids" | "bytes" } {
  const digest = reader.failingTestIdsOf(text);
  if (!digest.digestPresent) return { key: `bytes:${text}`, kind: "bytes" };
  const ids = [...new Set(namedIdsOf(text, digest, reader))].sort();
  const exitCodes = digest.commands.map((command) => command.exitCode);
  return { key: `ids:${JSON.stringify({ ids, exitCodes })}`, kind: "ids" };
}

/** One frozen run (the `frozenRuns[]` item of `report-rows-155.schema.json`, with its key kind). */
export type FrozenRun = {
  readonly phase: number;
  readonly length: number;
  readonly firstOrdinal: number;
  readonly lastOrdinal: number;
  /** A count of attempts, never a time and never a saving. */
  readonly label: "count";
  /** What the notices of the run were compared by. */
  readonly keyKind: "ids" | "bytes";
};

/**
 * T049 — F155-FR-016: per phase (ascending), the longest run of consecutive
 * attempts whose rejected notices have equal keys. Consecutive means the ordinals
 * follow one another: a gap ends a run. Among runs of equal length, the earliest is kept.
 */
export function frozenRunsOf(
  notices: readonly RejectionNotice[],
  reader: NoticeDigestReader,
): readonly FrozenRun[] {
  const phases = new Map<number, RejectionNotice[]>();
  for (const notice of byOrdinal(notices)) {
    if (!phases.has(notice.phase)) phases.set(notice.phase, []);
    phases.get(notice.phase)!.push(notice);
  }
  const out: FrozenRun[] = [];
  for (const [phase, sequence] of [...phases.entries()].sort((a, b) => a[0] - b[0])) {
    const keys = sequence.map((notice) => frozenKeyOf(notice.text, reader));
    let best = { length: 1, first: 0, last: 0 };
    let start = 0;
    for (let i = 1; i < sequence.length; i += 1) {
      const follows = sequence[i]!.attempt === sequence[i - 1]!.attempt + 1;
      if (!follows || keys[i]!.key !== keys[i - 1]!.key) start = i;
      const length = i - start + 1;
      if (length > best.length) best = { length, first: start, last: i };
    }
    out.push(
      Object.freeze({
        phase,
        length: best.length,
        firstOrdinal: sequence[best.first]!.attempt,
        lastOrdinal: sequence[best.last]!.attempt,
        label: "count" as const,
        keyKind: keys[best.first]!.kind,
      }),
    );
  }
  return Object.freeze(out);
}

/** A share: a numerator over a denominator, or "not derivable" (F155-FR-017). */
export type Share = {
  readonly name: string;
  readonly value:
    { readonly numerator: number; readonly denominator: number } | typeof NOT_DERIVABLE;
  readonly label: "share";
};

function share(name: string, numerator: number, denominator: number): Share {
  return Object.freeze({
    name,
    value: denominator === 0 ? NOT_DERIVABLE : Object.freeze({ numerator, denominator }),
    label: "share" as const,
  });
}

function notDerivable(name: string): Share {
  return Object.freeze({ name, value: NOT_DERIVABLE, label: "share" as const });
}

/** The write scopes per phase: repository-relative paths, a directory or a file each. */
export type WriteScopes = Readonly<Record<number, readonly string[]>>;

/** What the shares read besides the notices. */
export type ShareReaders = NoticeDigestReader & {
  /** The repository-relative test file a named test lives in; `null` where not derivable. */
  readonly testPathOf: (id: string, notice: RejectionNotice) => string | null;
  /**
   * The failing set of the base tree's capture for a phase, or `"not-captured"`
   * (BM-1). Absent: no capture exists anywhere (today's record).
   */
  readonly baselineOf?: (phase: number) => readonly string[] | "not-captured";
};

const SCOPE_TABLE: LoadedTable = loadTable(SCOPE_MARK_TABLE);
const BASELINE_TABLE: LoadedTable = loadTable(BASELINE_MARK_TABLE);

/** `path` is `scope` or lies under it as a directory. */
function inside(path: string, scope: string): boolean {
  const clean = scope.replace(/^\.\//, "").replace(/\/+$/, "");
  return clean !== "" && (path === clean || path.startsWith(`${clean}/`));
}

/**
 * T051 — F155-FR-017: the actionability shares of the named failing tests
 * (`namedFailingTestsOf`) of the digest-bearing red-gate notices:
 *
 * - scope, by the OS rule (`SCOPE_MARK_TABLE`): OS-2 in scope, OS-1 out of scope,
 *   OS-3 scope not derivable (no test file, or no write-scope record for the phase);
 *   "not in scope" is OS-1 together with OS-3;
 * - baseline, by the BM rule (`BASELINE_MARK_TABLE`): "not derivable" as soon as one
 *   phase has no capture (BM-1), never the words "not baseline";
 * - flaky: a named test of a notice whose command carries the `flaky:` line of
 *   F148-FR-016. "not derivable" where a notice has several commands and only some
 *   carry the line, because the tail does not say which command a name came from.
 *
 * The bare red-gate notices name no test: their three shares are "not derivable".
 * Each share names its sample.
 */
export function actionabilitySharesOf(
  notices: readonly RejectionNotice[],
  writeScopes: WriteScopes,
  readers: ShareReaders,
): readonly Share[] {
  let named = 0;
  let inScope = 0;
  let outOfScope = 0;
  let scopeNotDerivable = 0;
  let baseline = 0;
  let baselineDerivable = true;
  let flaky = 0;
  let flakyDerivable = true;
  let digestNotices = 0;
  let bareNotices = 0;
  for (const notice of byOrdinal(notices)) {
    if (noticeKindOf(notice.text) !== "gate-failed") continue;
    const digest = readers.failingTestIdsOf(notice.text);
    if (!digest.digestPresent) {
      bareNotices += 1;
      continue;
    }
    digestNotices += 1;
    const ids = readers.namedFailingTestsOf(notice.text).ids;
    const scopes = writeScopes[notice.phase];
    const capture = readers.baselineOf?.(notice.phase) ?? "not-captured";
    const flakyCommands = digest.commands.filter((command) => command.flaky !== null).length;
    const everyIdFlaky = flakyCommands > 0 && flakyCommands === digest.commands.length;
    if (flakyCommands > 0 && !everyIdFlaky && ids.length > 0) flakyDerivable = false;
    for (const id of ids) {
      named += 1;
      const path = readers.testPathOf(id, notice);
      const scopeMark = evaluateTable(SCOPE_TABLE, "digest.scope-mark", {
        pathDerivable: path !== null && scopes !== undefined,
        pathInsideAWriteScope: path !== null && (scopes ?? []).some((scope) => inside(path, scope)),
      }).choice;
      if (scopeMark === "none") inScope += 1;
      else if (scopeMark === "out-of-scope") outOfScope += 1;
      else scopeNotDerivable += 1;
      const baselineMark = evaluateTable(BASELINE_TABLE, "digest.baseline-mark", {
        captureExists: capture !== "not-captured",
        idInCaptureFailingSet: capture !== "not-captured" && capture.includes(id),
      }).choice;
      if (baselineMark === "not-captured") baselineDerivable = false;
      else if (baselineMark === "baseline") baseline += 1;
      if (everyIdFlaky) flaky += 1;
    }
  }
  const sample = `on the ${digestNotices} digest-bearing notices`;
  const bare = `on the ${bareNotices} bare red-gate notices`;
  const shares: Share[] = [
    share(`named failing tests in scope, ${sample}`, inScope, named),
    share(`named failing tests not in scope, ${sample}`, outOfScope + scopeNotDerivable, named),
    share(`named failing tests out of scope, ${sample}`, outOfScope, named),
    share(`named failing tests scope not derivable, ${sample}`, scopeNotDerivable, named),
    baselineDerivable
      ? share(`named failing tests baseline, ${sample}`, baseline, named)
      : notDerivable(`named failing tests baseline, ${sample}`),
    flakyDerivable
      ? share(`named failing tests flaky, ${sample}`, flaky, named)
      : notDerivable(`named failing tests flaky, ${sample}`),
  ];
  if (bareNotices > 0) {
    shares.push(
      notDerivable(`named failing tests out of scope of the bare notices, ${bare}`),
      notDerivable(`named failing tests baseline of the bare notices, ${bare}`),
      notDerivable(`named failing tests flaky of the bare notices, ${bare}`),
    );
  }
  return Object.freeze(shares);
}

function whole(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 1 ? value : null;
}

/** `gate:<phase>:<attempt>:prompt`, the prompt reference of a `critic.call`. */
const PROMPT_REF = /^gate:(\d+):(\d+):/;

/** The events that record a hint handed to the next attempt (the diagnostician's). */
const HINT_EVENTS: ReadonlySet<string> = new Set(["diagnostician_done", "recovery.diagnosis_done"]);

/**
 * T052 — F155-FR-017: from the events alone,
 *
 * - approvals per attempt started: the row `approvals per attempt started` of
 *   `reportRowsOf` (`rows.ts`; PR #40's definition), as a share;
 * - the approvals on the attempt right after a hint: over the attempts with a hint
 *   (`diagnostician_done`, `recovery.diagnosis_done`) whose next ordinal was started,
 *   the share whose next ordinal was approved;
 * - the same right after a critic rejection (`critic.call` `REJECTED`, or
 *   `attempt.ended` `endCause: rejected`).
 *
 * An approval is the one `reportRowsOf` counts: `phase.ended` with the outcome
 * `approved` (or none, the old vocabulary), or `attempt.ended` `approved`. A share
 * whose denominator is 0 is "not derivable".
 */
export function approvalSharesOf(events: readonly ReportEvent[]): readonly Share[] {
  const started = new Set<string>();
  const approved = new Set<string>();
  const hinted = new Set<string>();
  const criticRejected = new Set<string>();
  const key = (phase: number, attempt: number): string => `${phase}|${attempt}`;
  for (const event of events) {
    const data = event.data;
    if (event.type === "critic.call") {
      const ref = typeof data.promptRef === "string" ? PROMPT_REF.exec(data.promptRef) : null;
      if (ref !== null && data.outcome === "REJECTED")
        criticRejected.add(key(Number(ref[1]), Number(ref[2])));
      continue;
    }
    const phase = whole(data.phase);
    const attempt = whole(data.attempt);
    if (phase === null || attempt === null) continue;
    if (event.type === "attempt.started") started.add(key(phase, attempt));
    else if (event.type === "phase.ended") {
      const outcome = data.outcome;
      if (outcome === undefined || outcome === null || outcome === "approved")
        approved.add(key(phase, attempt));
    } else if (event.type === "attempt.ended") {
      if (data.endCause === "approved") approved.add(key(phase, attempt));
      if (data.endCause === "rejected") criticRejected.add(key(phase, attempt));
    } else if (HINT_EVENTS.has(event.type)) hinted.add(key(phase, attempt));
  }
  const afterShare = (name: string, before: ReadonlySet<string>): Share => {
    let numerator = 0;
    let denominator = 0;
    for (const entry of before) {
      const [phase, attempt] = entry.split("|").map(Number) as [number, number];
      const next = key(phase, attempt + 1);
      if (!started.has(next)) continue;
      denominator += 1;
      if (approved.has(next)) numerator += 1;
    }
    return share(name, numerator, denominator);
  };
  const row = reportRowsOf(events, null).rows.find(
    (candidate) => candidate.row === "approvals per attempt started",
  );
  const perStarted = row?.value as { approvals?: unknown; started?: unknown } | undefined;
  const approvals = typeof perStarted?.approvals === "number" ? perStarted.approvals : 0;
  const attemptsStarted = typeof perStarted?.started === "number" ? perStarted.started : 0;
  return Object.freeze([
    share("approvals per attempt started", approvals, attemptsStarted),
    afterShare("approvals on the attempt right after a hint", hinted),
    afterShare("approvals on the attempt right after a critic rejection", criticRejected),
  ]);
}
