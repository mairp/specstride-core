/**
 * T053 (spec 155, F155-FR-014…-017; data-model.md D1) — the reader behind the report's
 * rows of `loop.rejections.reportRows`: the source classes, the notice rows, the frozen
 * runs and the shares.
 *
 * It READS and decides nothing. Every decision is a pure function of
 * `@specstride/core/report` (`rejectionClassOf` over `REJECTION_CLASS_TABLE`,
 * `noticeRowsOf`, `frozenRunsOf`, `actionabilitySharesOf` over the OS and BM tables,
 * `approvalSharesOf`). The digest reader is `@specstride/verification`'s
 * `failingTestIdsOf` / `namedFailingTestsOf`, wired here because the core may not
 * import it. What it reads:
 *
 * - the notices: `features/<slug>/set-aside/phase<N>/phase<N>.<k>.md` and
 *   `features/<slug>/feedback/phase<N>.<k>.md` of the control root (a set-aside copy
 *   stands where both exist);
 * - the write scopes: the paths the task lines of each phase section of the
 *   feature's `tasks.md` name (the control root's copy, else `specs/<slug>/tasks.md` of
 *   the workdir); a phase with no section has no write-scope record (OS-3);
 * - the test file of a named failing test: the test files of the package the notice's
 *   stdout names it under, in the WORKDIR's tree (not the attempt's), whose declared
 *   test title matches the name. A `${…}` in a template title matches any text. The
 *   file is derivable only when exactly one file matches; otherwise it is `null`
 *   (OS-3), never a guess.
 *
 * Nothing is written (F155-FR-018); a part that cannot be read contributes nothing and
 * the report still answers (F155-FR-007).
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import * as specfmt from "@specstride/spec-formats";
import type { model as specModel } from "@specstride/spec-formats";
import {
  actionabilitySharesOf,
  approvalSharesOf,
  attemptFactsOf,
  classCountsOf,
  frozenRunsOf,
  noticeRowsOf,
  type ClassCounts,
  type FrozenRun,
  type NoticeCounts,
  type NoticeDigestReader,
  type NoticeRow,
  type ReportEvent,
  type ReportNotice,
  type RunEvents,
  type Share,
  type WriteScopes,
} from "@specstride/core/report";
import { failingTestIdsOf, namedFailingTestsOf } from "@specstride/verification";

/** The `$id` of the `--json` document of the rows (`report-rows-155.schema.json`). */
export const REPORT_ROWS_155_SCHEMA_ID = "specstride.report-rows-155/1" as const;

/** The digest reader of `@specstride/verification`. */
export const DIGEST_READER: NoticeDigestReader = {
  failingTestIdsOf: (notice: string) => failingTestIdsOf(notice),
  namedFailingTestsOf: (notice: string) => namedFailingTestsOf(notice),
};

const NOTICE_NAME = /^phase(\d+)\.(\d+)\.md$/;

function readText(path: string): string | undefined {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
}

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

/**
 * The rejection notices of a feature under a control root, sorted by phase, then
 * ordinal. A set-aside copy stands where the live `feedback/` also holds one.
 */
export function noticesOf(controlRoot: string, slug: string): readonly ReportNotice[] {
  const featureRoot = join(controlRoot, "features", slug);
  const byKey = new Map<string, ReportNotice>();
  const add = (dir: string, overwrite: boolean): void => {
    let names: string[];
    try {
      names = readdirSync(dir);
    } catch {
      return;
    }
    for (const name of names) {
      const match = NOTICE_NAME.exec(name);
      if (match === null) continue;
      const phase = Number(match[1]);
      const attempt = Number(match[2]);
      const key = `${phase}|${attempt}`;
      if (!overwrite && byKey.has(key)) continue;
      const text = readText(join(dir, name));
      if (text === undefined) continue;
      byKey.set(key, { phase, attempt, text });
    }
  };
  const setAside = join(featureRoot, "set-aside");
  let phaseDirs: string[] = [];
  try {
    phaseDirs = readdirSync(setAside).filter((name) => /^phase\d+$/.test(name));
  } catch {
    phaseDirs = [];
  }
  for (const dir of phaseDirs) add(join(setAside, dir), true);
  add(join(featureRoot, "feedback"), false);
  return [...byKey.values()].sort((a, b) => a.phase - b.phase || a.attempt - b.attempt);
}

/** A path a task line names (the rule of the ledger's row M3). */
const TASK_PATH = /[\w./-]+\.(?:ts|md|json|mjs|yaml|txt)/g;

/**
 * The write scopes per phase: the paths the task lines of each phase section name.
 *
 * F104-SC-001: the phase heading and the task line are read by the grammar owner
 * (`@specstride/spec-formats`, the `speckit-tasks` adapter), never by a regular
 * expression of this package. A text the grammar cannot read gives `{}` (F155-FR-007).
 */
export function writeScopesOfTasks(tasks: string): WriteScopes {
  let phases: readonly specModel.SpecPhase[];
  try {
    phases = specfmt.validate.parse({
      file: "tasks.md",
      text: tasks,
      format: "speckit-tasks",
      feature: "feature",
    }).phases;
  } catch {
    return {};
  }
  const scopes: Record<number, string[]> = {};
  for (const phase of phases) {
    scopes[phase.number] ??= [];
    for (const task of phase.tasks) {
      // The adapter decides what a task line is (F104-SC-001); its text has no checkbox.
      for (const path of task.text.match(TASK_PATH) ?? []) {
        const clean = path.replace(/^(?:\.\/)+/, "");
        if (!scopes[phase.number]!.includes(clean)) scopes[phase.number]!.push(clean);
      }
    }
  }
  return scopes;
}

/** The feature's task list: the control root's copy, else `specs/<slug>/tasks.md` of the workdir. */
export function tasksTextOf(
  controlRoot: string,
  slug: string,
  workdir: string,
): string | undefined {
  return (
    readText(join(controlRoot, "features", slug, "tasks.md")) ??
    readText(join(workdir, "specs", slug, "tasks.md"))
  );
}

/** The package line of `scripts/ci-test.mjs`: `packages/<name>: <n> files, exit <c>`. */
const PACKAGE_LINE = /^((?:packages|tools)\/[\w.-]+): \d+ files?, exit \S+\s*$/;
/** A TAP `not ok` line. */
const NOT_OK = /^\s*not ok \d+ - (.*?)(?: # .*)?\s*$/;

/** The package each named test of a notice was printed under, by its name. */
function packagesOfNames(notice: string): ReadonlyMap<string, string> {
  const out = new Map<string, string>();
  let current: string | null = null;
  for (const line of notice.replace(/\r\n?/g, "\n").split("\n")) {
    const pkg = PACKAGE_LINE.exec(line.trim());
    if (pkg !== null) {
      current = pkg[1]!;
      continue;
    }
    const name = NOT_OK.exec(line);
    if (name !== null && current !== null && !out.has(name[1]!.trim()))
      out.set(name[1]!.trim(), current);
  }
  return out;
}

const TEST_FILE = /\.test\.(?:ts|mts|mjs|js)$/;
const SKIPPED_DIRS: ReadonlySet<string> = new Set(["node_modules", "fixtures", "dist", "build"]);

/** The test files under a directory (symbolic links followed; fixtures and dot dirs left out). */
function testFilesUnder(root: string): readonly string[] {
  const out: string[] = [];
  const walk = (dir: string, depth: number): void => {
    if (depth > 12) return;
    let names: string[];
    try {
      names = readdirSync(dir).sort();
    } catch {
      return;
    }
    for (const name of names) {
      if (name.startsWith(".") || SKIPPED_DIRS.has(name)) continue;
      const path = join(dir, name);
      if (isDirectory(path)) walk(path, depth + 1);
      else if (TEST_FILE.test(name)) out.push(path);
    }
  };
  walk(root, 0);
  return out;
}

/** A call that declares a test: `test(`, `it(`, `describe(`, `suite(`, `t.test(`. */
const DECLARATION = /(?:^|[^\w$])(?:test|it|describe|suite)\s*\(\s*(["'`])/g;

/** The declared titles of a test file, each as an anchored pattern. */
export function titlePatternsOf(source: string): readonly RegExp[] {
  const out: RegExp[] = [];
  DECLARATION.lastIndex = 0;
  for (let match = DECLARATION.exec(source); match !== null; match = DECLARATION.exec(source)) {
    const quote = match[1]!;
    let i = match.index + match[0].length;
    let pattern = "";
    let literal = "";
    let closed = false;
    const flush = (): void => {
      pattern += literal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      literal = "";
    };
    while (i < source.length) {
      const ch = source[i]!;
      if (ch === "\\") {
        const next = source[i + 1] ?? "";
        literal += next === "n" ? "\n" : next === "t" ? "\t" : next;
        i += 2;
        continue;
      }
      if (ch === quote) {
        closed = true;
        break;
      }
      if (quote !== "`" && ch === "\n") break;
      if (quote === "`" && ch === "$" && source[i + 1] === "{") {
        flush();
        let depth = 1;
        i += 2;
        while (i < source.length && depth > 0) {
          if (source[i] === "{") depth += 1;
          else if (source[i] === "}") depth -= 1;
          i += 1;
        }
        pattern += "[\\s\\S]+?";
        continue;
      }
      literal += ch;
      i += 1;
    }
    if (!closed) continue;
    flush();
    if (pattern === "") continue;
    try {
      out.push(new RegExp(`^${pattern}$`));
    } catch {
      // A title this reader cannot turn into a pattern matches nothing.
    }
  }
  return out;
}

/**
 * The test file of a named failing test in the workdir's tree, or `null`. It is
 * derivable only when exactly one test file of the package the notice names declares
 * a matching title. Files are read once per package.
 */
export function testPathResolverOf(
  workdir: string,
): (id: string, notice: { readonly text: string }) => string | null {
  const patternsByPackage = new Map<
    string,
    readonly { path: string; patterns: readonly RegExp[] }[]
  >();
  const filesOf = (pkg: string) => {
    let entry = patternsByPackage.get(pkg);
    if (entry === undefined) {
      entry = testFilesUnder(join(workdir, pkg)).map((path) => ({
        path: relative(workdir, path).split("\\").join("/"),
        patterns: titlePatternsOf(readText(path) ?? ""),
      }));
      patternsByPackage.set(pkg, entry);
    }
    return entry;
  };
  return (id, notice) => {
    const pkg = packagesOfNames(notice.text).get(id);
    if (pkg === undefined || !existsSync(join(workdir, pkg))) return null;
    const hits = new Set(
      filesOf(pkg)
        .filter((file) => file.patterns.some((pattern) => pattern.test(id)))
        .map((file) => file.path),
    );
    return hits.size === 1 ? [...hits][0]! : null;
  };
}

/** The rows of `loop.rejections.reportRows`, computed once for both forms. */
export type Rows155 = {
  readonly classes: ReturnType<typeof classCountsOf>;
  readonly notices: ReturnType<typeof noticeRowsOf>;
  readonly frozenRuns: readonly FrozenRun[];
  readonly shares: readonly Share[];
};

/** The run id of a run file's logical name `run:<runId>:events`. */
export function runIdOfLogicalName(logicalName: string, fallback: string | null): string | null {
  const match = /^run:(.+):events$/.exec(logicalName);
  return match !== null ? match[1]! : fallback;
}

/**
 * The rows of T047 to T052 over the attributed run files of a feature (`runs`, each
 * with its events) and the notices of the control root.
 */
export function rows155Of(input: {
  readonly controlRoot: string;
  readonly workdir: string;
  readonly feature: string;
  readonly runs: readonly RunEvents[];
  readonly mergedEvents: readonly ReportEvent[];
}): Rows155 {
  const notices = noticesOf(input.controlRoot, input.feature);
  const attempts = attemptFactsOf({ runs: input.runs, notices });
  const runOf = new Map(attempts.map((a) => [`${a.phase}|${a.attempt}`, a.run]));
  const located = notices.map((notice) => ({
    ...notice,
    run: runOf.get(`${notice.phase}|${notice.attempt}`) ?? null,
  }));
  const tasks = tasksTextOf(input.controlRoot, input.feature, input.workdir);
  const writeScopes = tasks === undefined ? {} : writeScopesOfTasks(tasks);
  return {
    classes: classCountsOf(attempts),
    notices: noticeRowsOf(located, DIGEST_READER),
    frozenRuns: frozenRunsOf(notices, DIGEST_READER),
    shares: [
      ...actionabilitySharesOf(notices, writeScopes, {
        ...DIGEST_READER,
        testPathOf: testPathResolverOf(input.workdir),
      }),
      ...approvalSharesOf(input.mergedEvents),
    ],
  };
}

function classesTerse(counts: ClassCounts): string {
  return (
    `gate-death=${counts.gateDeath}, critic-rejected=${counts.criticRejected}, ` +
    `malformed=${counts.malformed}, commit-blocked=${counts.commitBlocked}, ` +
    `approved=${counts.approved}, unclassified=${counts.unclassified}`
  );
}

function noticesTerse(counts: NoticeCounts): string {
  return (
    `notices=${counts.notices}, red-gate=${counts.redGate}, ` +
    `red-gate under 400 bytes=${counts.redGateUnderLimit}, ` +
    `red-gate with a digest=${counts.redGateWithDigest}`
  );
}

function shareTerse(value: Share["value"]): string {
  return typeof value === "string" ? value : `${value.numerator} of ${value.denominator}`;
}

/** The scope label of a run: its id, or `none` for attempts no run file started. */
function runScope(run: string | null): string {
  return `run ${run ?? "none"}`;
}

/**
 * The terse lines of the rows: the classes (with their rule set), the notice counts and
 * one line per notice, the frozen runs (each labelled a count), then the shares (each
 * labelled a share). The totals are over the attributed run files, which the
 * `totals counted over:` line already names (F155-FR-018).
 */
export function rows155Lines(rows: Rows155): readonly string[] {
  const lines: string[] = [
    `source classes over the attributed run files (rule RC): ${classesTerse(rows.classes.total)}`,
  ];
  for (const row of rows.classes.perPhase)
    lines.push(`source classes phase ${row.phase}: ${classesTerse(row.counts)}`);
  for (const row of rows.classes.perRun)
    lines.push(`source classes ${runScope(row.run)}: ${classesTerse(row.counts)}`);
  lines.push(`notices over the attributed run files: ${noticesTerse(rows.notices.total)}`);
  for (const row of rows.notices.perPhase)
    lines.push(`notices phase ${row.phase}: ${noticesTerse(row.counts)}`);
  for (const row of rows.notices.perRun)
    lines.push(`notices ${runScope(row.run)}: ${noticesTerse(row.counts)}`);
  for (const row of rows.notices.rows) lines.push(noticeLine(row));
  for (const run of rows.frozenRuns)
    lines.push(
      `frozen run: phase=${run.phase} length=${run.length} first=${run.firstOrdinal} ` +
        `last=${run.lastOrdinal} compared-by=${run.keyKind} (${run.label})`,
    );
  for (const entry of rows.shares)
    lines.push(`${entry.label}: ${entry.name}: ${shareTerse(entry.value)}`);
  return lines;
}

function noticeLine(row: NoticeRow): string {
  return (
    `notice: phase=${row.phase} attempt=${row.attempt} kind=${row.kind} bytes=${row.bytes} ` +
    `lines=${row.lines} digest=${row.digestPresent ? "present" : "absent"}`
  );
}

/** The `--json` document of the rows, `specstride.report-rows-155/1`. */
export function rows155DocumentOf(input: {
  readonly feature: string;
  readonly read: readonly string[];
  readonly skipped: readonly { file: string; reason: string; ruleId: string }[];
  readonly rows: Rows155;
}): Record<string, unknown> {
  const classes = (scope: string, counts: ClassCounts) => ({ scope, ...counts });
  return {
    schema: REPORT_ROWS_155_SCHEMA_ID,
    feature: input.feature,
    runFiles: { read: [...input.read], skipped: input.skipped.map((s) => ({ ...s })) },
    classes: [
      classes("attributed run files", input.rows.classes.total),
      ...input.rows.classes.perPhase.map((row) => classes(`phase ${row.phase}`, row.counts)),
      ...input.rows.classes.perRun.map((row) => classes(runScope(row.run), row.counts)),
    ],
    notices: input.rows.notices.rows.map((row) => ({
      phase: row.phase,
      attempt: row.attempt,
      bytes: row.bytes,
      lines: row.lines,
      digestPresent: row.digestPresent,
    })),
    frozenRuns: input.rows.frozenRuns.map((run) => ({
      phase: run.phase,
      length: run.length,
      firstOrdinal: run.firstOrdinal,
      lastOrdinal: run.lastOrdinal,
      label: run.label,
    })),
    shares: input.rows.shares.map((entry) => ({
      name: entry.name,
      value: typeof entry.value === "string" ? entry.value : { ...entry.value },
      label: entry.label,
    })),
  };
}
