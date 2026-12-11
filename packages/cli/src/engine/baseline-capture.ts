/**
 * T087 — THE BASELINE CAPTURE of a phase (spec 155, US3; F155-FR-032, -007;
 * data-model.md D6; plan.md "The baseline"): `captureTheBaseline(phase, input)`.
 *
 * With the switch `loop.digest.marks` on, the runtime takes the failing set
 * of the phase's declared gate commands ON THE PHASE'S BASE TREE, before the
 * attempt, so that a failure the tree already held can be marked `baseline`
 * (BM-2) instead of being handed to the proposer as its own (M3, E16).
 *
 * How, in order:
 *
 *  1. the base snapshot of the phase — a `snapshot` of the tree store over the
 *     workdir as it stands at the start of the attempt (the tree id is the
 *     record's `baseFingerprint`) — is MATERIALIZED into a temporary tree of
 *     the worker root, outside the workspace and outside the control plane
 *     (F143-FR-005); the ignored paths are absent and the toolchain's
 *     `node_modules` is copied in, so the commands can run there (F143-FR-007);
 *  2. every command the phase's gate declares — the SAME argv, cwd and limit
 *     the gate gives them, in the plan's order — runs THERE, alone, through the
 *     ONE check runner (`runEngineCheck`, F153-FR-011), never on the workspace;
 *  3. the failing ids of each command are derived from its marker lines as the
 *     notice lists them (`v2`), so a notice id and a capture id compare equal;
 *  4. the record `specstride.baseline-capture/1` is validated against its
 *     schema and written ONCE, atomically, to
 *     `features/<slug>/verification/phase<N>.base.json` on the control plane;
 *  5. the tree is REMOVED, on success and on failure alike.
 *
 * A capture that fails anywhere — no git repository, a command that could not
 * start or was ended at its limit, a record that does not validate, a write
 * that fails — WRITES NOTHING and answers `not-captured` with its reason; the
 * run goes on and the notice prints `baseline: not captured` (BM-1; F155-FR-007).
 *
 * What this module never does (F155-FR-034): select, skip or reorder a command
 * of the gate, change an exit result, count a failure, or reach a critic-class
 * input. The gate of the attempt runs its full declared set on the workspace
 * exactly as it would have; the capture is a comparison on another tree.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";

import { Ajv2020 } from "ajv/dist/2020.js";
import baselineCaptureSchema from "@specstride/contracts/schemas/155/baseline-capture.schema.json" with { type: "json" };
import { atomicWriteJson } from "@specstride/kernel";
import type { TreeId, WorkerTree } from "@specstride/contracts/ep/tree-store";
import {
  initStore,
  releaseAWorkerTree,
  treeStore,
  type StorePlaces,
} from "../../../tree-store/src/index.ts";
import { runEngineCheck } from "./check-run.ts";
import { placesOfThePhaseTreeStore } from "./phase-trees.ts";
import { idOfMarkerLine } from "../../../verification/src/summary/failing-test-ids.ts";
import { markerLines } from "../../../verification/src/summary/failure-summary.ts";

/** The `$id` of the record (`baseline-capture.schema.json`). */
export const BASELINE_CAPTURE_SCHEMA_ID = "specstride.baseline-capture/1" as const;

/** The logical name's suffix: `feature:<slug>:verification:phase<N>:base`. */
export const BASELINE_CAPTURE_SUFFIX = "base" as const;

/** One command of the capture record (`commands[]` of D6). */
export type BaselineCaptureCommandRecord = {
  readonly commandId: string;
  readonly exitCode: number;
  readonly failingTestIds: readonly string[];
};

/** `specstride.baseline-capture/1` (data-model.md D6). */
export type BaselineCaptureRecord = {
  readonly schema: typeof BASELINE_CAPTURE_SCHEMA_ID;
  readonly phase: number;
  readonly baseFingerprint: string;
  readonly commands: readonly BaselineCaptureCommandRecord[];
  readonly capturedAt: string;
};

/** One declared gate command, as the plan holds it (the gate's own argv, cwd, limit). */
export type DeclaredGateCommand = {
  readonly id: string;
  readonly executable: string;
  readonly args: readonly string[];
  readonly cwd: string;
  readonly timeoutSec?: number | undefined;
};

/** What a capture needs from the composition root. */
export type BaselineCaptureInput = {
  /** The slug of the feature: the record lies under `features/<slug>/verification/`. */
  readonly feature: string;
  /** The workdir of the run; the tree the snapshot is taken of. Read, never written. */
  readonly workdir: string;
  /** The control root of the run (the record's store). */
  readonly controlRoot: string;
  /** The run id: the worker root of the tree is the run's own (`worker-roots/<runId>`). */
  readonly runId: string;
  /** The commands the phase's gate declares, in the plan's order. */
  readonly commands: readonly DeclaredGateCommand[];
  /** The runner profile the gate runs under (`parity` there, the default elsewhere). */
  readonly profile: string;
  /** The search path of the launch, which the runner uses in place of the live one (as the gate). */
  readonly searchPath: string;
  /** The store places, where the caller already holds them; else the phase-tree store's. */
  readonly places?: StorePlaces | undefined;
  /** The clock; `new Date()` where not given. */
  readonly now?: (() => Date) | undefined;
  /**
   * The capture the control plane already holds for the phase, where the
   * caller read one: a record of the SAME base fingerprint is reused and no
   * command runs (once per base, CQ-155-26 A); one of another base is
   * replaced by the new capture.
   */
  readonly existing?: BaselineCaptureOrNotCaptured | undefined;
};

/** The outcome of a capture: the record written, or `not-captured` with its reason. */
export type BaselineCaptureOutcome =
  | { readonly captured: "captured"; readonly record: BaselineCaptureRecord; readonly path: string }
  | { readonly captured: "not-captured"; readonly reason: string };

/** The record, or `"not-captured"` where none exists (`baselineOfThePhase`). */
export type BaselineCaptureOrNotCaptured = BaselineCaptureRecord | "not-captured";

/** The group of the capture's trees in the store's index. */
const GROUP_ID = "baseline-capture" as const;

/** The seed paths copied into the capture tree so the declared commands can run. */
const SEED_PATHS: readonly string[] = ["node_modules"];

/** The path of a phase's record on the control plane. */
export function baselineCapturePathOf(controlRoot: string, feature: string, phase: number): string {
  return join(controlRoot, "features", feature, "verification", `phase${String(phase)}.base.json`);
}

// `format: date-time` is not a compiled format here (`validateFormats: false`, as
// `rulings-155.ts` reads its record); the writer of the record gives an ISO time.
const validateRecord = new Ajv2020({ allErrors: true, validateFormats: false }).compile(
  baselineCaptureSchema,
);

/** Whether a value is a valid `specstride.baseline-capture/1` record. */
export function baselineCaptureIsValid(value: unknown): boolean {
  return validateRecord(value);
}

/**
 * Read a phase's capture from the control plane: the validated record, or
 * `"not-captured"` where no record exists or the one there does not validate
 * against the schema (F155-FR-008; a failed part degrades, F155-FR-007).
 */
export function readBaselineCapture(
  controlRoot: string,
  feature: string,
  phase: number,
): BaselineCaptureOrNotCaptured {
  const path = baselineCapturePathOf(controlRoot, feature, phase);
  if (!existsSync(path)) return "not-captured";
  try {
    const value: unknown = JSON.parse(readFileSync(path, "utf8"));
    return validateRecord(value) ? (value as BaselineCaptureRecord) : "not-captured";
  } catch {
    return "not-captured";
  }
}

/** The failing ids of one command's output: its marker lines (`v2`) as ids, without repeats. */
function failingIdsOf(stdout: string): readonly string[] {
  const ids: string[] = [];
  for (const line of markerLines(stdout, "v2")) {
    const id = idOfMarkerLine(line);
    if (id !== null && !ids.includes(id)) ids.push(id);
  }
  return Object.freeze(ids);
}

/** The cwd of a declared command inside the capture tree, or `null` where it lies outside it. */
function cwdInTree(workdir: string, treePath: string, cwd: string): string | null {
  const rel = relative(workdir, resolve(workdir, cwd));
  if (isAbsolute(rel) || rel === ".." || rel.startsWith("../")) return null;
  return rel === "" ? treePath : join(treePath, rel);
}

/**
 * One argument of a declared command, carried into the capture tree: an
 * argument that names the workspace, or a path under it, names the same
 * place in the tree (`npm --prefix <workspace> run test` becomes
 * `npm --prefix <tree> run test`); every other argument is the gate's own.
 * The GATE's argv is never touched — this is the capture's own copy.
 */
function argInTree(workdir: string, treePath: string, argument: string): string {
  if (argument === workdir) return treePath;
  if (argument.startsWith(`${workdir}/`)) return `${treePath}${argument.slice(workdir.length)}`;
  return argument;
}

/**
 * T087 — capture the baseline of a phase (F155-FR-032). See the module's head.
 * Never throws for a condition of the tree or of a command: that is
 * `not-captured`. The tree is removed before the answer returns.
 */
export async function captureTheBaseline(
  phase: number,
  input: BaselineCaptureInput,
): Promise<BaselineCaptureOutcome> {
  const notCaptured = (reason: string): BaselineCaptureOutcome =>
    Object.freeze({ captured: "not-captured" as const, reason });
  if (input.commands.length === 0) return notCaptured("the phase declares no gate command");

  const places =
    input.places ??
    placesOfThePhaseTreeStore({ controlRoot: input.controlRoot, runId: input.runId });
  let tree: (WorkerTree & { readonly temporaryDirectory?: string }) | undefined;
  try {
    // 1 — the base snapshot, materialized into a temporary tree.
    initStore(places);
    const store = treeStore(places, {
      runId: input.runId,
      groupId: GROUP_ID,
      seedSource: input.workdir,
      seedPaths: SEED_PATHS,
    });
    const treeId: TreeId = await store.snapshot(input.workdir);
    // Once per base fingerprint: the record of this very base is the capture.
    if (
      input.existing !== undefined &&
      input.existing !== "not-captured" &&
      input.existing.baseFingerprint === treeId
    ) {
      return Object.freeze({
        captured: "captured" as const,
        record: input.existing,
        path: baselineCapturePathOf(input.controlRoot, input.feature, phase),
      });
    }
    const workerId = createHash("sha256")
      .update(`${input.runId}:${String(phase)}:baseline`)
      .digest("hex")
      .slice(0, 16);
    const materialized = await store.materialize(treeId, workerId);
    tree = materialized;

    // 2 — every declared command, in the plan's order, THERE, through the one runner.
    const commands: BaselineCaptureCommandRecord[] = [];
    for (const command of input.commands) {
      const cwd = cwdInTree(input.workdir, materialized.path, command.cwd);
      if (cwd === null) {
        return notCaptured(
          `command ${command.id} runs outside the workspace (${command.cwd}); no capture tree holds it`,
        );
      }
      const result = await runEngineCheck(
        {
          id: command.id,
          argv: [command.executable, ...command.args].map((argument) =>
            argInTree(input.workdir, materialized.path, argument),
          ),
          cwd,
          environment: { searchPath: input.searchPath },
          // The gate's own reading of a declared limit: none declared, no timer.
          timeLimitMs: (command.timeoutSec ?? 0) * 1_000,
          phase,
        },
        input.profile,
      );
      if (result.exitCode === null) {
        return notCaptured(
          `command ${command.id} gave no exit code on the base tree (${result.signal ?? result.error ?? "not started"})`,
        );
      }
      // 3 — the failing ids, as the notice will list them.
      commands.push({
        commandId: command.id,
        exitCode: result.exitCode,
        failingTestIds: failingIdsOf(result.stdout),
      });
    }

    // 4 — the record, validated, written once.
    const record: BaselineCaptureRecord = {
      schema: BASELINE_CAPTURE_SCHEMA_ID,
      phase,
      baseFingerprint: treeId,
      commands,
      capturedAt: (input.now ?? (() => new Date()))().toISOString(),
    };
    if (!validateRecord(record)) {
      return notCaptured(
        "the capture record does not validate against specstride.baseline-capture/1",
      );
    }
    const path = baselineCapturePathOf(input.controlRoot, input.feature, phase);
    atomicWriteJson(path, record, { createDirectory: true });
    return Object.freeze({ captured: "captured" as const, record, path });
  } catch (error) {
    return notCaptured(error instanceof Error ? error.message : String(error));
  } finally {
    // 5 — the tree is removed, whatever the outcome.
    if (tree !== undefined) {
      try {
        releaseAWorkerTree(places, tree);
      } catch {
        // The removal is best-effort here; the stale-tree sweep of the store
        // (F143-FR-027) takes what could not be released.
      }
    }
  }
}
