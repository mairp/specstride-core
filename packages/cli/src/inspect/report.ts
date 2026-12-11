/**
 * T151 to T154 — the handler of `report` (feature 153, F153-FR-039 to -041).
 *
 * `report` prints the rows of the loop report (F153-FR-040) of the events of
 * one run: in default output one terse line per row; under `--json` exactly
 * one JSON document. The handler reads the events file the selection names,
 * hands the events to the pure projection `reportRowsOf`
 * (`@specstride/core/report`) and prints what it returns — it decides
 * nothing, writes nothing and spawns nothing (F153-FR-039, F153-FR-006).
 *
 * The projection only ever prints ids and numbers through the engine's
 * ingress; no free-text field of an event reaches the output
 * (F153-FR-003, CQ-153-14).
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseInspectArgs } from "../router/inspect-args.ts";
import type { RoutedCall } from "../router/route.ts";
import { controlPlaneOf } from "../router/guards.ts";
import { controlRootOfWorkspace } from "../engine/workspace-control-root.ts";
import { reportEventFiles, type SelectedFile, type SkippedRunFile } from "./select.ts";
import {
  NOT_IN_EVENTS,
  groupSummaryOf,
  reportRows154Of,
  reportRowsOf,
  speculationRowsOf,
  type Report,
  type ReportEvent,
  type ReportRow,
} from "@specstride/core/report";
import { readEvents as readEnveloped, type ReadResult } from "../status/event-reader.ts";
import { rejectionsConfigurationOf } from "../engine/loop-config.ts";
import {
  rows155DocumentOf,
  rows155Lines,
  rows155Of,
  runIdOfLogicalName,
  type Rows155,
} from "./rejections-155.ts";

/** The terse marking of a row the events cannot hold (F153-FR-040). */
const TERSE_NOT_IN_EVENTS = "not in the events";

/**
 * T152 — read the events through the shared reader and adapt them to {type, at, data}.
 * The reader tolerates torn lines, skipped lines and records gaps.
 */
function readReportEvents(path: string): readonly ReportEvent[] {
  const rr: ReadResult = readEnveloped(path, { offset: 0, lastSeq: 0 });
  if (rr.events.length > 0) {
    return rr.events.map((env) => ({
      type: env.type,
      at: Date.parse(env.ts),
      data: env.data as Record<string, unknown>,
    }));
  }
  // Thin mapper fallback: tolerate the plain {type, at, data} form used by frozen fixtures.
  const events: ReportEvent[] = [];
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (line.trim() === "") continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      continue;
    }
    if (typeof parsed !== "object" || parsed === null) continue;
    const record = parsed as Record<string, unknown>;
    if (typeof record["type"] !== "string") continue;
    const at =
      typeof record["at"] === "number"
        ? record["at"]
        : typeof record["at"] === "string"
          ? Date.parse(record["at"])
          : Number.NaN;
    if (!Number.isFinite(at)) continue;
    const data =
      typeof record["data"] === "object" && record["data"] !== null
        ? (record["data"] as Record<string, unknown>)
        : {};
    events.push({ type: record["type"], at, data });
  }
  return events;
}

/** The events of several run files in time order; ties keep file then line order. */
function mergedInTime(streams: readonly (readonly ReportEvent[])[]): readonly ReportEvent[] {
  return streams
    .flat()
    .map((event, index) => ({ event, index }))
    .sort((a, b) => a.event.at - b.event.at || a.index - b.index)
    .map((entry) => entry.event);
}

/** The terse form of one value: `unknown`, the marking, `k=v` records, a unit on a number. */

export function terseValue(row: ReportRow): string {
  if (row.value === null) return "unknown";
  if (row.value === NOT_IN_EVENTS) return TERSE_NOT_IN_EVENTS;
  if (typeof row.value === "number")
    return row.unit === undefined ? String(row.value) : `${row.value} ${row.unit}`;
  if (typeof row.value === "string") return row.value;
  const keys = Object.keys(row.value);
  if (keys.length === 0) return "none";
  return keys
    .map((key) => {
      const val = (row.value as Record<string, number>)[key];
      return `${key}=${String(val)}`;
    })
    .join(", ");
}

/** The terse lines of the report: one `<row>: <value> <unit>` line per row. */
export function terseLines(report: Report): readonly string[] {
  return report.rows.map((row) => `${row.row}: ${terseValue(row)}`);
}

/**
 * T040 — the feature-154 rows (F154-FR-012, -014, -015), as terse ReportRow
 * lines. The window shares, the in-pass check time outside the passes, the
 * counts over groups and workers, and one line per group. Terse only: no
 * forecast and no saving is ever printed (F154-FR-008, -017).
 */
export function rows154Lines(
  events: readonly ReportEvent[],
  feature: string,
  workerChecks?: ReadonlyMap<string, { readonly result: string; readonly phase: number }>,
): readonly string[] {
  const rows154 = reportRows154Of(events, feature);
  const summary = groupSummaryOf(events);
  const shares = rows154.windowShares;
  const lines: string[] = [
    `window share proposer passes: ${share(shares.proposerPasses)}`,
    `window share in-pass checks: ${share(shares.inPassChecks)}`,
    `window share gate and critic outside checks: ${share(shares.gateAndCriticOutsideChecks)}`,
    `window share rest: ${share(shares.rest)}`,
    `in-pass check time outside passes: ${marking(rows154.inPassCheckTimeOutsidePasses)} ms`,
    `groups by outcome: ${terseCounts(summary.groupsByOutcome)}`,
    `workers by outcome: ${terseCounts(summary.workersByOutcome)}`,
    `worker refusals by reason: ${terseCounts(summary.workerRefusalsByReason)}`,
    `concurrent check time: ${summary.concurrentCheckTimeMs} ms`,
  ];
  for (const group of rows154.groups) {
    lines.push(
      `group: phase=${group.phase} outcome=${group.outcome} appliedPaths=${group.appliedPathCount} ` +
        `mergeCheck=${group.mergeCheckResult ?? "unknown"} wallTimeMs=${group.wallTimeMs}`,
    );
  }
  // T086 (F154-FR-015) — ONE line per group whose acceptance check refused
  // the group (`failed` or `tainted`): the record `specstride.worker-check/1`
  // is the surface, not the events, so the line is printed only where a
  // record is found under the control plane. `passed` and `unchecked`
  // groups print nothing.
  if (workerChecks !== undefined) {
    for (const [groupId, check] of workerChecks) {
      if (check.result !== "failed" && check.result !== "tainted") continue;
      lines.push(`group-check: groupId=${groupId} result=${check.result}`);
    }
  }
  // T148 (F154-FR-064, -066) — the speculation lines, from the same events:
  // the starts, the refusals by their closed-set reason, the integrations,
  // the set-asides and their cost. With `loop.speculate` off (no admission
  // event at all) nothing is printed (F154-FR-001).
  const speculation = speculationRowsOf(events);
  if (speculation.started !== NOT_IN_EVENTS) {
    lines.push(`speculation units started: ${speculation.started}`);
    // The reason counts are a record only when the events hold them; the
    // string is the not-in-the-events mark, printed as it is above.
    const refusals = speculation.refusalsByReason;
    if (typeof refusals === "object" && Object.keys(refusals).length > 0)
      lines.push(`speculation units by refusal: ${terseCounts(refusals)}`);
    lines.push(`speculation units integrated: ${speculation.integrated}`);
    lines.push(`speculation units set aside: ${speculation.setAside}`);
    if (typeof speculation.setAsideCost !== "string") {
      const cost = speculation.setAsideCost;
      lines.push(
        `speculation set-aside cost: tokens=${cost.tokens} wallTimeMs=${cost.wallTimeMs} cycles=${cost.cycles}`,
      );
    }
  }
  return lines;
}

/**
 * T086 (F154-FR-015) — the reader of the worker-check records of one run
 * (`specstride.worker-check/1`, T080): every worker-check.json record under
 * `features/<slug>/runs/<runId>/parallel/phaseN/groups/<groupId>/` in the
 * control plane, as `groupId → {result, phase}`. The records a
 * group wrote are the only surface of the worker check (F142-FR-066's event
 * vocabulary is unchanged); the reader reads, it decides nothing.
 */
export function workerCheckResultsOf(
  controlRoot: string,
  feature: string,
  runId?: string,
): ReadonlyMap<string, { readonly result: string; readonly phase: number }> {
  const results = new Map<string, { result: string; phase: number }>();
  const runsRoot = join(controlRoot, "features", feature, "runs");
  if (!existsSync(runsRoot)) return results;
  const runDirs =
    runId !== undefined
      ? [runId]
      : existsSync(runsRoot)
        ? readdirSync(runsRoot, { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => entry.name)
        : [];
  for (const run of runDirs) {
    const parallelRoot = join(runsRoot, run, "parallel");
    if (!existsSync(parallelRoot)) continue;
    for (const phaseDir of readdirSync(parallelRoot, { withFileTypes: true })) {
      if (!phaseDir.isDirectory() || !/^phase\d+$/.test(phaseDir.name)) continue;
      const phase = Number(phaseDir.name.slice("phase".length));
      const groupsRoot = join(parallelRoot, phaseDir.name, "groups");
      if (!existsSync(groupsRoot)) continue;
      for (const groupDir of readdirSync(groupsRoot, { withFileTypes: true })) {
        if (!groupDir.isDirectory()) continue;
        const recordPath = join(groupsRoot, groupDir.name, "worker-check.json");
        if (!existsSync(recordPath)) continue;
        try {
          const parsed = JSON.parse(readFileSync(recordPath, "utf8")) as {
            result?: unknown;
            groupId?: unknown;
          };
          if (typeof parsed.result !== "string") continue;
          results.set(typeof parsed.groupId === "string" ? parsed.groupId : groupDir.name, {
            result: parsed.result,
            phase,
          });
        } catch {
          // A torn record contributes nothing; the report stays read only.
        }
      }
    }
  }
  return results;
}

/** A count record in the terse `k=v` form, `none` when empty. */
function terseCounts(counts: Readonly<Record<string, number>>): string {
  const keys = Object.keys(counts);
  if (keys.length === 0) return "none";
  return keys.map((key) => `${key}=${String(counts[key])}`).join(", ");
}

/** A share: the number in per cent, or the marking (F154-FR-012). */
function share(value: number | string): string {
  return typeof value === "number" ? `${value}%` : value;
}

/** A duration in ms, or the marking where the events hold none. */
function marking(value: number | string): string {
  return typeof value === "number" ? String(value) : value;
}

/**
 * T041, T044 (spec 155, F155-FR-013, -018) — the run-file lines of the terse form.
 * First the label of every total: the run files the totals count, by name, so that
 * a segment figure is never printed as a feature total. Then each run file that
 * was skipped, by name, with its reason and its rule id. Only names, counts and
 * closed-set reasons are printed; no forecast.
 */
export function runFileLines(
  feature: string,
  read: readonly SelectedFile[],
  skipped: readonly SkippedRunFile[],
): readonly string[] {
  const noun = read.length === 1 ? "run file" : "run files";
  const lines: string[] = [
    `totals counted over: ${read.length} attributed ${noun} of ${feature}, ${skipped.length} skipped`,
  ];
  for (const file of read) {
    const rule = (file as { ruleId?: unknown }).ruleId;
    lines.push(
      `run file counted: ${file.logicalName}${typeof rule === "string" ? ` rule=${rule}` : ""}`,
    );
  }
  for (const file of skipped) {
    lines.push(`run file skipped: ${file.file} reason=${file.reason} rule=${file.ruleId}`);
  }
  return lines;
}

/**
 * T041, T044 — the run files of the `--json` document, in the shape of
 * `runFiles` of `specstride.report-rows-155/1`: the logical names read and the
 * skipped ones as `{ file, reason, ruleId }`. The key is added only when the
 * attribution of spec 155 changed the read: a file was skipped, or a file was read
 * by a rule other than RA-1 (today's rule). A control plane the old rule fully
 * covers keeps the document of `specstride.report-rows/1` byte for byte
 * (F155-FR-013: on under `parity`, changing only runs the old rule could not attribute).
 */
export function runFilesDocumentOf(
  read: readonly SelectedFile[],
  skipped: readonly SkippedRunFile[],
):
  | {
      readonly read: readonly string[];
      readonly skipped: readonly { file: string; reason: string; ruleId: string }[];
    }
  | undefined {
  const beyondToday = read.some((file) => {
    const rule = (file as { ruleId?: unknown }).ruleId;
    return typeof rule === "string" && rule !== "RA-1";
  });
  if (skipped.length === 0 && !beyondToday) return undefined;
  return {
    read: read.map((file) => file.logicalName),
    skipped: skipped.map((file) => ({ file: file.file, reason: file.reason, ruleId: file.ruleId })),
  };
}

/**
 * T053 (spec 155, F155-FR-001) — is `loop.rejections.reportRows` on for this call?
 * The switch is read through the configuration of feature 110 (the user file, the
 * workdir's project file, the environment alias `SPECSTRIDE_LOOP_REJECTIONS_REPORT_ROWS`,
 * the catalogue's default `off`). It reads off under the `parity` profile whatever a
 * source holds (`rejectionsConfigurationOf`). A configuration that cannot be read
 * leaves the rows out with one line on standard error, and the report still answers
 * (F155-FR-007).
 */
export function reportRowsSwitchOf(call: RoutedCall): { readonly on: boolean } {
  if (process.env.SPECSTRIDE_PROFILE === "parity") return { on: false };
  try {
    const config = rejectionsConfigurationOf({
      home: process.env.HOME ?? homedir(),
      workdir: call.workdir,
      environment: process.env,
    });
    return { on: config.switches["loop.rejections.reportRows"].on };
  } catch (error) {
    call.io.err(
      `specstride report: the configuration could not be read (${(error as Error).message}); ` +
        "the rows of `loop.rejections.reportRows` are left out\n",
    );
    return { on: false };
  }
}

/**
 * T151 to T154 — the handler of `report`. Without a readable events file it
 * writes one line to standard error and returns 1; otherwise it prints the
 * rows (terse by default, one JSON document under `--json`) and returns 0.
 */
export function reportHandler(call: RoutedCall): number {
  const args = parseInspectArgs(call.extras);
  // The engine writes a workspace under `~/.specstride/workspaces/<id>`
  // (controlRootOfWorkspace, the root `stop` reads); the control plane of the
  // call is `<workdir>/.specstride` unless the host named one, and its
  // `features/<slug>/runs/*/events.jsonl` are launch records, not engine
  // events. Engine runs win: the call's plane, then the engine's root of the
  // workdir, then the single file of the older layout.
  const engineRoot = controlPlaneOf(call.workdir, controlRootOfWorkspace(call.workdir));
  const found = [call.controlPlane, engineRoot]
    .map((cp) => ({ cp, found: reportEventFiles(args, cp, true) }))
    .find((candidate) => candidate.found.files.length > 0);
  const chosen = found?.found ?? reportEventFiles(args, call.controlPlane);
  // The control root the run files were read from holds the feature's notices (T053).
  const chosenRoot = (found?.cp ?? call.controlPlane).stateDir;
  if (chosen.files.length === 0) {
    // T041 — the skipped run files are named even when none could be read.
    for (const file of chosen.skipped)
      call.io.out(`run file skipped: ${file.file} reason=${file.reason} rule=${file.ruleId}\n`);
    call.io.err(
      `specstride report: no events of the feature ${chosen.feature} in the control plane\n`,
    );
    return 1;
  }
  const streams = chosen.files.map((file) => readReportEvents(file.path));
  const events = streams.length === 1 ? (streams[0] ?? []) : mergedInTime(streams);
  const report = reportRowsOf(events, chosen.runId ?? null);
  // T053 — the rows of spec 155 (F155-FR-014…-017), only with `loop.rejections.reportRows`
  // on; never under `parity` (F155-FR-001).
  const rows155: Rows155 | undefined = reportRowsSwitchOf(call).on
    ? rows155Of({
        controlRoot: chosenRoot,
        workdir: call.workdir,
        feature: chosen.feature,
        runs: chosen.files.map((file, index) => ({
          runId: runIdOfLogicalName(file.logicalName, chosen.runId ?? null) ?? file.logicalName,
          events: streams[index] ?? [],
        })),
        mergedEvents: events,
      })
    : undefined;
  if (args.json === true && rows155 !== undefined) {
    // T056 — with the switch on, the one JSON document is `specstride.report-rows-155/1`
    // (F155-FR-008): the run files read and skipped, the classes, the notices, the
    // frozen runs and the shares. The rows of 153 stay in the terse form.
    const document = rows155DocumentOf({
      feature: chosen.feature,
      read: chosen.files.map((file) => file.logicalName),
      skipped: chosen.skipped.map((file) => ({
        file: file.file,
        reason: file.reason,
        ruleId: file.ruleId,
      })),
      rows: rows155,
    });
    call.io.out(`${JSON.stringify(document, null, 2)}\n`);
    return 0;
  }
  if (args.json === true) {
    // T154 — one JSON document and nothing else. T041/T044 — with the run files
    // read and skipped where the attribution of spec 155 changed the read.
    const runFiles = runFilesDocumentOf(chosen.files, chosen.skipped);
    const document = runFiles === undefined ? report : { ...report, runFiles };
    call.io.out(`${JSON.stringify(document, null, 2)}\n`);
    return 0;
  }
  // T041/T044 — the label of the totals and the skipped run files, by name.
  for (const line of runFileLines(chosen.feature, chosen.files, chosen.skipped))
    call.io.out(`${line}\n`);
  for (const line of terseLines(report)) call.io.out(`${line}\n`);
  // T040 — the feature-154 rows (F154-FR-012, -014, -015) follow the rows of
  // feature 153, in default output only. Under the `parity` profile none of
  // them is printed: the events they read do not exist there and no line
  // without an as-is equivalent reaches the output (F154-FR-001, F154-SC-012,
  // F119-FR-029). The verb stays read only (F154-FR-017).
  if (process.env.SPECSTRIDE_PROFILE === "parity") return 0;
  // T086 (F154-FR-015) — the worker-check records of the runs the events came
  // from, read from both planes the events were searched in; the group-check
  // lines follow the per-group lines, in default output only.
  const workerChecks = new Map<string, { result: string; phase: number }>();
  for (const cp of [call.controlPlane.stateDir, engineRoot.stateDir]) {
    for (const [groupId, check] of workerCheckResultsOf(
      cp,
      chosen.feature,
      chosen.runId ?? undefined,
    )) {
      if (!workerChecks.has(groupId)) workerChecks.set(groupId, check);
    }
  }
  for (const line of rows154Lines(events, chosen.feature, workerChecks)) call.io.out(`${line}\n`);
  // T053 — the rows of spec 155 follow the rows of 154 (F155-FR-014…-017).
  if (rows155 !== undefined) for (const line of rows155Lines(rows155)) call.io.out(`${line}\n`);
  return 0;
}
