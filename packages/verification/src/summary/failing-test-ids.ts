/**
 * T025, T026, T027 of spec 155 — the canonical failing-test-id list of a
 * red-gate notice, and the key of the frozen-signature stop (F155-FR-035,
 * F155-FR-037, F155-FR-017; data-model.md D4; plan.md "Rule-id sets", KY).
 *
 * PURE: every function here reads only its arguments — no file system, no
 * clock, no environment, no randomness. The caller reads the durable notice
 * (`features/<slug>/feedback/phase<N>.<k>.md`, or its set-aside copy) and
 * hands in its text; the same text gives the same structure on every
 * derivation (F155-SC-003).
 *
 * The notice's digest is the failure summary of F105-FR-037
 * (`failure-summary.ts`): per failed command a section headed
 * `### <commandId> — exit <code>`, the argument line, the marker lines under
 * `Failing assertions / tests:` (at most 40, then `- … <n> more`), and the
 * ends of the streams. A notice without such a section is BARE (the 7-line
 * notice of a gate that names no command; T2): `digestPresent: false`.
 */
import { evaluateTable, loadTable, type LoadedTable } from "@specstride/kernel";

import { sha256Text } from "../plan/hash.ts";
import { MARKERS_HEADING, ABSENT_EXIT_CODE_TEXT } from "./failure-summary.ts";
import { NOTICE_KEY_TABLE } from "./tables-155.ts";

/** The `$id` of the derived structure (`notice-digest.schema.json`). */
export const NOTICE_DIGEST_SCHEMA_ID = "specstride.notice-digest/1" as const;

/** The marker vocabularies of F155-FR-028 (`v2` adds `not ok `; CQ-155-05). */
export type MarkerVocabulary = "v1" | "v2";

/**
 * The exit code a command section carries where the heading spells the
 * absent code (`exit None`: a command over its time limit or not started,
 * F105-FR-009). The schema's `exitCode` is an integer, so the absence is a
 * fixed integer that no process exit code can take.
 */
export const ABSENT_EXIT_CODE = -1 as const;

/** One failed command of the notice (`commands[]` of D4). */
export type NoticeCommand = {
  readonly commandId: string;
  readonly exitCode: number;
  readonly argv: readonly string[];
  /** The marker lines as listed in the notice, without the list syntax. */
  readonly markerLines: readonly string[];
  /** The `n` of `- … <n> more`, or 0. */
  readonly markerMore: number;
  /** `flaky: [<batch>, <alone>]` of F148-FR-016 where the section carries it. */
  readonly flaky: readonly [number, number] | null;
};

/** The marks of D4, per failing id. */
export type NoticeMark = "baseline" | "flaky" | "out-of-scope" | "scope-not-derivable";

/** `specstride.notice-digest/1` (data-model.md D4). */
export type NoticeDigest = {
  readonly schema: typeof NOTICE_DIGEST_SCHEMA_ID;
  readonly commands: readonly NoticeCommand[];
  readonly markerVocabulary: MarkerVocabulary;
  /** Sorted, without repeats, each id as the runner printed it (F155-FR-035). */
  readonly failingTestIds: readonly string[];
  readonly digestPresent: boolean;
  readonly marks?: Readonly<Record<string, readonly NoticeMark[]>>;
  readonly baselineCaptured?: boolean;
};

/** The heading of one command section (B-1034), with its two fields. */
const SECTION_HEADING = /^### (\S+) — exit (\S+)\s*$/;

/** The argument line of a section: `` `<argv>`  (cwd: <dir>) ``. */
const ARGUMENT_LINE = /^`(.*)`\s+\(cwd: .*\)\s*$/;

/** A marker line as the summary lists it: `` - `<line>` ``. */
const LISTED_MARKER = /^- `(.*)`\s*$/;

/** The overflow line of the list: `- … <n> more`. */
const MARKER_MORE = /^- … (\d+) more\s*$/;

/** The flaky mark of F148-FR-016 in its text form (D4): `flaky: [<batch>, <alone>]`. */
const FLAKY_LINE = /^flaky: \[(\d+), (\d+)\]\s*$/;

/** A TAP `not ok` line, any indentation: `not ok <n> - <name>`. */
const NOT_OK_LINE = /^\s*not ok \d+(?: - (.*?))?(?: # .*)?\s*$/;

/**
 * The id one marker line names, as the runner printed it, or `null` for a
 * line that names no test.
 *
 * - `FAILED <id>[ - <message>]` and `ERROR <id>[ - <message>]` (pytest's
 *   short summary): `<id>`, the node id up to the message.
 * - `not ok <n> - <name>` (TAP, `node --test`; the `v2` prefix): `<name>`.
 *   The ordinal `<n>` is the runner's count of the run, not the test's name:
 *   it moves when another test is added, so it is not part of the id.
 * - `E   <text>` (pytest's assertion detail): no id — it is the text of a
 *   failing assertion, not the name of a test.
 */
export function idOfMarkerLine(line: string): string | null {
  const text = line.trim();
  for (const prefix of ["FAILED ", "ERROR "]) {
    if (text.startsWith(prefix)) {
      const rest = text.slice(prefix.length);
      const cut = rest.indexOf(" - ");
      const id = (cut < 0 ? rest : rest.slice(0, cut)).trim();
      return id === "" ? null : id;
    }
  }
  const tap = NOT_OK_LINE.exec(text);
  if (tap !== null) {
    const name = (tap[1] ?? "").trim();
    return name === "" ? null : name;
  }
  return null;
}

/** Sorted (by UTF-16 code unit, as `Array.prototype.sort`), without repeats. */
function canonical(ids: Iterable<string>): readonly string[] {
  return Object.freeze([...new Set(ids)].sort());
}

/** The sections of a notice: one per `### <id> — exit <n>` heading, with its lines. */
function sectionsOf(
  notice: string,
): readonly { readonly id: string; readonly exit: string; readonly lines: readonly string[] }[] {
  const lines = notice.replace(/\r\n?/g, "\n").split("\n");
  const out: { id: string; exit: string; lines: string[] }[] = [];
  let current: { id: string; exit: string; lines: string[] } | undefined;
  // Inside a fence (the ends of a stream) no line is a heading: a command's
  // own output may print anything.
  let fenced = false;
  for (const line of lines) {
    if (line.startsWith("```")) {
      fenced = !fenced;
      current?.lines.push(line);
      continue;
    }
    if (fenced) {
      current?.lines.push(line);
      continue;
    }
    const heading = SECTION_HEADING.exec(line);
    if (heading !== null) {
      current = { id: heading[1]!, exit: heading[2]!, lines: [] };
      out.push(current);
      continue;
    }
    // A level-2 heading (`## References`, …) ends the digest's last section.
    if (current !== undefined && /^## /.test(line)) {
      current = undefined;
      continue;
    }
    current?.lines.push(line);
  }
  return out;
}

/** The marker lines listed under `Failing assertions / tests:`, and the overflow. */
function markerListOf(lines: readonly string[]): {
  readonly markers: readonly string[];
  readonly more: number;
} {
  const at = lines.findIndex((line) => line.trim() === MARKERS_HEADING);
  if (at < 0) return { markers: [], more: 0 };
  const markers: string[] = [];
  let more = 0;
  for (const line of lines.slice(at + 1)) {
    if (line.trim() === "" && markers.length === 0 && more === 0) continue;
    const listed = LISTED_MARKER.exec(line);
    if (listed !== null) {
      markers.push(listed[1]!);
      continue;
    }
    const overflow = MARKER_MORE.exec(line);
    if (overflow !== null) {
      more = Number(overflow[1]);
      continue;
    }
    break;
  }
  return { markers, more };
}

/** The stdout tail of a section: the lines of the fence under `stdout (last <n> lines):`. */
function stdoutTailOf(lines: readonly string[]): readonly string[] {
  const at = lines.findIndex((line) => /^stdout \(last \d+ lines\):\s*$/.test(line));
  if (at < 0) return [];
  const open = lines.findIndex((line, index) => index > at && line.startsWith("```"));
  if (open < 0) return [];
  const out: string[] = [];
  for (const line of lines.slice(open + 1)) {
    if (line.startsWith("```")) break;
    out.push(line);
  }
  return out;
}

function exitCodeOf(text: string): number {
  if (text === ABSENT_EXIT_CODE_TEXT) return ABSENT_EXIT_CODE;
  return /^-?\d+$/.test(text) ? Number(text) : ABSENT_EXIT_CODE;
}

/**
 * T025 — F155-FR-035: the canonical failing-test-id list of a notice.
 *
 * The ids come from the MARKER LINES of each `### <id> — exit <n>` section
 * (never from the stdout tail: that is `namedFailingTestsOf`), sorted,
 * without repeats, each as the runner printed it; the exit code of each
 * failed command is kept with it. A notice with no such section is bare:
 * `digestPresent: false`, no command and no id.
 *
 * `markerVocabulary` is the vocabulary the notice was written under (the
 * switch `loop.digest.markerNotOk`); where the caller does not give it, a
 * notice whose marker lines hold a `not ok ` line was written under `v2`
 * (only `v2` lists such a line), and any other under `v1`.
 */
export function failingTestIdsOf(
  notice: string,
  options: { readonly markerVocabulary?: MarkerVocabulary } = {},
): NoticeDigest {
  const commands: NoticeCommand[] = [];
  const ids: string[] = [];
  for (const section of sectionsOf(notice)) {
    const argumentLine = section.lines.map((line) => ARGUMENT_LINE.exec(line)).find((m) => m);
    const argv =
      argumentLine === undefined || argumentLine === null
        ? []
        : argumentLine[1]!.split(" ").filter((part) => part !== "");
    const { markers, more } = markerListOf(section.lines);
    const flakyLine = section.lines.map((line) => FLAKY_LINE.exec(line)).find((m) => m);
    commands.push(
      Object.freeze({
        commandId: section.id,
        exitCode: exitCodeOf(section.exit),
        argv: Object.freeze(argv),
        markerLines: Object.freeze([...markers]),
        markerMore: more,
        flaky:
          flakyLine === undefined || flakyLine === null
            ? null
            : (Object.freeze([Number(flakyLine[1]), Number(flakyLine[2])]) as readonly [
                number,
                number,
              ]),
      }),
    );
    for (const line of markers) {
      const id = idOfMarkerLine(line);
      if (id !== null) ids.push(id);
    }
  }
  const markerVocabulary: MarkerVocabulary =
    options.markerVocabulary ??
    (commands.some((command) => command.markerLines.some((line) => line.startsWith("not ok ")))
      ? "v2"
      : "v1");
  return Object.freeze({
    schema: NOTICE_DIGEST_SCHEMA_ID,
    commands: Object.freeze(commands),
    markerVocabulary,
    failingTestIds: canonical(ids),
    digestPresent: commands.length > 0,
  });
}

/** Where the named failing tests of a notice were read from (F155-FR-017). */
export type NamedFailingTestsSource = "marker-section" | "stdout-tail" | "none";

/** The named failing tests of a notice, and where they were read. */
export type NamedFailingTests = {
  readonly source: NamedFailingTestsSource;
  /** Sorted, without repeats, each as the runner printed it. */
  readonly ids: readonly string[];
};

/**
 * T026 — F155-FR-017: the failing tests a notice NAMES, for the report's
 * shares. The marker-section ids where there are any; else, for a `v1`
 * notice whose marker section is empty, the `not ok` lines of its stdout
 * tail — the form the record holds (research.md, spec 153 L-5: under `v1`
 * the `node --test` lines are not markers, so the eight digest-bearing
 * notices of 153 carry the names only in the tail). A bare notice names none.
 */
export function namedFailingTestsOf(notice: string): NamedFailingTests {
  const digest = failingTestIdsOf(notice);
  if (!digest.digestPresent) return Object.freeze({ source: "none", ids: Object.freeze([]) });
  if (digest.failingTestIds.length > 0) {
    return Object.freeze({ source: "marker-section", ids: digest.failingTestIds });
  }
  if (digest.markerVocabulary !== "v1") {
    return Object.freeze({ source: "none", ids: Object.freeze([]) });
  }
  const ids: string[] = [];
  for (const section of sectionsOf(notice)) {
    for (const line of stdoutTailOf(section.lines)) {
      if (!NOT_OK_LINE.test(line)) continue;
      const id = idOfMarkerLine(line);
      if (id !== null) ids.push(id);
    }
  }
  return ids.length === 0
    ? Object.freeze({ source: "none", ids: Object.freeze([]) })
    : Object.freeze({ source: "stdout-tail", ids: canonical(ids) });
}

/** The two ruling rows the key reads (data-model.md D13), `null` while open. */
export type NoticeKeyRulings = {
  /** CQ-155-20: the key of a bare notice — `A` its bytes' content hash, `B` none. */
  readonly "CQ-155-20": string | null;
  /** CQ-155-21: is a flaky-marked id left out of the key — `A` yes, `B` no. */
  readonly "CQ-155-21": string | null;
};

/** The marks per failing id (D4), as `keyOf` reads them. */
export type NoticeMarks = Readonly<Record<string, readonly NoticeMark[]>>;

/** The rule ids of the KY table. */
export type NoticeKeyRuleId = "KY-1" | "KY-2" | "KY-3A" | "KY-3B" | "KY-4";

/** The key of one notice, with the rule id that gave it. */
export type NoticeKey =
  | {
      readonly key: string;
      readonly ruleId: "KY-1" | "KY-2" | "KY-3A";
      /** The ids the key holds (empty under KY-2 and KY-3A). */
      readonly ids: readonly string[];
      /** The exit codes of the failed commands, in the notice's order. */
      readonly exitCodes: readonly number[];
    }
  | { readonly key: null; readonly ruleId: "KY-3B" | "KY-4"; readonly reason: "no-key" }
  | { readonly key: null; readonly ruleId: null; readonly reason: "ruling-open" };

/** The loaded KY table: loaded once, and validated by the kernel's loader. */
const KY_TABLE: LoadedTable = loadTable(NOTICE_KEY_TABLE);
const KY_POINT = "stop.notice-key" as const;

/**
 * T027 — F155-FR-035, -037: the key of a notice, over `NOTICE_KEY_TABLE`.
 *
 * - KY-4: a digest whose every failing id is marked `baseline` → no key (a
 *   baseline failure never freezes).
 * - KY-1: a digest with at least one failing id left after the baseline ids
 *   and — under CQ-155-21 A — the flaky ids are set aside → those ids, sorted,
 *   without repeats, with the exit codes of the failed commands.
 * - KY-2: a digest with no failing id left → the empty list with the exit
 *   codes (equal empty lists and equal exit codes are equal keys).
 * - KY-3A / KY-3B: a bare notice → under CQ-155-20 A the content hash of its
 *   bytes (`bareNotice`, the notice's text); under any other answer no key.
 *
 * A ruling the notice needs that is still `null` gives
 * `{ key: null, reason: "ruling-open" }`: CQ-155-20 for a bare notice, and
 * CQ-155-21 for a digest with a flaky-marked id. No open ruling is decided
 * here (tasks.md "Ruling gates").
 */
export function keyOf(
  digest: NoticeDigest,
  marks: NoticeMarks,
  rulings: NoticeKeyRulings,
  bareNotice?: string,
): NoticeKey {
  const has = (id: string, mark: NoticeMark): boolean => (marks[id] ?? []).includes(mark);
  if (!digest.digestPresent && rulings["CQ-155-20"] === null) {
    return Object.freeze({ key: null, ruleId: null, reason: "ruling-open" as const });
  }
  if (
    digest.digestPresent &&
    rulings["CQ-155-21"] === null &&
    digest.failingTestIds.some((id) => has(id, "flaky"))
  ) {
    return Object.freeze({ key: null, ruleId: null, reason: "ruling-open" as const });
  }
  const flakyOut = rulings["CQ-155-21"] === "A";
  const kept = digest.failingTestIds.filter(
    (id) => !has(id, "baseline") && !(flakyOut && has(id, "flaky")),
  );
  const everyIdBaseline =
    digest.failingTestIds.length > 0 && digest.failingTestIds.every((id) => has(id, "baseline"));
  const decision = evaluateTable(KY_TABLE, KY_POINT, {
    digestPresent: digest.digestPresent,
    failingIdCount: kept.length,
    everyIdBaseline,
    ruling20: rulings["CQ-155-20"] ?? "open",
  });
  const ruleId = decision.ruleId as NoticeKeyRuleId;
  const exitCodes = Object.freeze(digest.commands.map((command) => command.exitCode));
  switch (decision.choice) {
    case "ids-and-exit-codes":
    case "empty-ids-and-exit-codes": {
      const ids = decision.choice === "ids-and-exit-codes" ? canonical(kept) : Object.freeze([]);
      return Object.freeze({
        key: `ids:${JSON.stringify({ ids, exitCodes })}`,
        ruleId: ruleId as "KY-1" | "KY-2",
        ids,
        exitCodes,
      });
    }
    case "bare-bytes":
      if (bareNotice === undefined) {
        throw new Error("keyOf: KY-3A needs the bare notice's text (its bytes are the key)");
      }
      return Object.freeze({
        key: `bytes:${sha256Text(bareNotice)}`,
        ruleId: "KY-3A" as const,
        ids: Object.freeze([]),
        exitCodes,
      });
    default:
      return Object.freeze({
        key: null,
        ruleId: ruleId as "KY-3B" | "KY-4",
        reason: "no-key" as const,
      });
  }
}
