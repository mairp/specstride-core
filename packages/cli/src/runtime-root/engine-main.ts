/**
 * Feature 156, T008 — the runtime root of a detached run request of kind
 * `engine` (F108-FR-009, F122-FR-009, F156-FR-017).
 *
 * `pipeline-main.ts` is the runtime root of a `pipeline` request (a launcher
 * file and a launch bundle). A reverse run (`specstride reverse --detach`)
 * carries no launch contract and no launcher file (F100-FR-159, F108-FR-009):
 * it submits a run request of kind `engine` through the same handshake of
 * feature 122 (`runLaunchHandshake`), and this module is the detached process
 * that answers step 3 of that handshake:
 *
 *   1. read the launch record (`launch:<launchId>:record`) written in step 1;
 *   2. take the workspace lock and write the lease (`startTheRoot`), which
 *      unblocks step 4 of the CLI's handshake and starts the heartbeat;
 *   3. write the supervision record (`launch:<launchId>:supervision`) and the
 *      run state so `specstride wait --until-change` can watch it;
 *   4. start the ONE engine start the request carries, asynchronously so the
 *      lease heartbeat stays live for the whole run;
 *   5. write the terminal state (`state.json`, `run:<runId>:terminal`) and
 *      the final `[DIGEST]` line, stop the heartbeat, and release the lock.
 *
 * F100-FR-003 — between the CLI and the runtime root there are only files:
 * the reach into `@specstride/runtime` stays by relative path here, matching
 * `pipeline-main.ts`.
 */
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";

import {
  resolve as resolveLogicalName,
  rootPathsOf,
} from "@specstride/contracts/ids/logical-names";
import { atomicWriteJson } from "@specstride/kernel";

import { digestLine } from "../../../pipeline/src/output/lines.ts";
import {
  emptySupervisionRecord,
  writeSupervisionRecord,
} from "../../../pipeline/src/supervisor/record.ts";
import { startTheRoot } from "../../../runtime/src/root/start.ts";
import { buildOwnerRecord } from "../../../runtime/src/lock/owner-record.ts";
import { controlPlaneOf } from "../router/guards.ts";

/** The width, in bytes, of the run token this root mints (F122-FR-024). */
const RUN_TOKEN_BYTES = 32;

/** Environment names through which the detached launch addresses its root. */
export const ENGINE_ROOT_ENTRY_VAR = "SPECSTRIDE_ENGINE_ROOT_ENTRY" as const;
export const ENGINE_ROOT_CONTROL_VAR = "SPECSTRIDE_ENGINE_ROOT_CONTROL" as const;
export const ENGINE_ROOT_WORKSPACE_VAR = "SPECSTRIDE_ENGINE_ROOT_WORKSPACE" as const;

type EngineLaunchRecord = {
  readonly launchId?: unknown;
  readonly runId?: unknown;
  readonly requestKind?: unknown;
  readonly request?: {
    readonly slug?: unknown;
    readonly argv?: unknown;
  };
  readonly engineExecutable?: {
    readonly cli?: unknown;
  };
};

function mintARunTokenHash(): string {
  return createHash("sha256")
    .update(randomBytes(RUN_TOKEN_BYTES).toString("hex"), "utf8")
    .digest("hex");
}

function rootsOf(place: { readonly controlRoot: string; readonly workspaceRealPath: string }) {
  return rootPathsOf({
    home: "",
    workspaceRealPath: place.workspaceRealPath,
    workspaceId: "",
    controlRoot: place.controlRoot,
    workerRoot: "",
  });
}

function readLaunchRecord(
  place: { readonly controlRoot: string; readonly workspaceRealPath: string },
  launchId: string,
): EngineLaunchRecord {
  const path = resolveLogicalName(
    "launch:<launchId>:record",
    { "<launchId>": launchId },
    rootsOf(place),
  );
  return JSON.parse(readFileSync(path, "utf8")) as EngineLaunchRecord;
}

/** Run the one engine child asynchronously so the lease heartbeat stays live. */
function runEngineChild(input: {
  readonly executable: string;
  readonly argv: readonly string[];
  readonly cwd: string;
  readonly env: NodeJS.ProcessEnv;
  readonly logPath: string;
}): Promise<{ readonly code: number; readonly signal: NodeJS.Signals | null }> {
  return new Promise((done) => {
    const child = spawn(input.executable, [...input.argv], {
      cwd: input.cwd,
      env: input.env,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const append = (chunk: Buffer, stream: "stdout" | "stderr"): void => {
      const text = chunk.toString("utf8");
      mkdirSync(dirname(input.logPath), { recursive: true });
      appendFileSync(input.logPath, text, "utf8");
      if (stream === "stdout") process.stdout.write(text);
      else process.stderr.write(text);
    };
    child.stdout?.on("data", (chunk: Buffer) => append(chunk, "stdout"));
    child.stderr?.on("data", (chunk: Buffer) => append(chunk, "stderr"));
    child.on("error", (error: Error) => {
      const line = `engine-root: failed to start engine: ${error.message}\n`;
      mkdirSync(dirname(input.logPath), { recursive: true });
      appendFileSync(input.logPath, line, "utf8");
      process.stderr.write(line);
      done({ code: 70, signal: null });
    });
    child.on("close", (code, signal) => {
      done({ code: code ?? (signal === "SIGTERM" ? 143 : signal === "SIGINT" ? 130 : 70), signal });
    });
  });
}

/**
 * The entry of the detached runtime root for a run request of kind `engine`
 * (F156-FR-017). Returns the process exit code: 0 on success, 24 on a lock
 * conflict, or the engine child's own exit code.
 */
export async function runEngineRoot(): Promise<number> {
  const launchId = process.env.SPECSTRIDE_LAUNCH_ID;
  const launchNonce = process.env.SPECSTRIDE_LAUNCH_NONCE;
  if (launchId === undefined || launchId === "") {
    process.stderr.write("engine-root: SPECSTRIDE_LAUNCH_ID is not set\n");
    return 70;
  }
  const workspace = realpathSync(process.env[ENGINE_ROOT_WORKSPACE_VAR] ?? process.cwd());
  const controlRoot =
    process.env[ENGINE_ROOT_CONTROL_VAR] ??
    controlPlaneOf(workspace, process.env.SPECSTRIDE_STATE_DIR).stateDir;
  const place = { controlRoot, workspaceRealPath: workspace };
  const record = readLaunchRecord(place, launchId);
  const runId =
    typeof record.runId === "string" && record.runId !== "" ? record.runId : `run-${launchId}`;
  const slug =
    typeof record.request?.slug === "string" && record.request.slug !== ""
      ? record.request.slug
      : "engine";
  const argv =
    Array.isArray(record.request?.argv) &&
    record.request.argv.every((one) => typeof one === "string")
      ? ([...record.request.argv] as string[])
      : [];
  const engineExecutable =
    typeof record.engineExecutable?.cli === "string" && record.engineExecutable.cli !== ""
      ? record.engineExecutable.cli
      : (process.env.SPECSTRIDE_ENGINE ?? "specstride");

  // Step 3 of the handshake: workspace lock + lease carrying `launchNonce`.
  const started = await startTheRoot({
    where: { place, slug, runId },
    launchId,
    launchNonce: launchNonce ?? launchId,
    owner: buildOwnerRecord({ launchId, runTokenHash: mintARunTokenHash() }),
  });
  const roots = rootsOf(place);
  const runDir = join(controlRoot, "features", slug, "runs", runId);
  const statePath = join(runDir, "state.json");
  const logPath = join(runDir, "engine.log");

  if (!started.started) {
    const refusal = `${started.refusal}: ${started.detail}`;
    process.stderr.write(`[BLOCKED] ${refusal}\n`);
    const digest = digestLine({
      state: "failed",
      exit: started.exit,
      lastStage: slug,
      childExit: null,
      evidence: runDir,
    });
    process.stdout.write(`${digest}\n`);
    return started.exit;
  }

  try {
    mkdirSync(runDir, { recursive: true });
    atomicWriteJson(statePath, {
      state: "running",
      slug,
      runId,
      launchId,
      startedAt: new Date().toISOString(),
    });
    const supervisionPath = resolveLogicalName(
      "launch:<launchId>:supervision",
      { "<launchId>": launchId },
      roots,
    );
    mkdirSync(dirname(supervisionPath), { recursive: true });
    writeSupervisionRecord(
      supervisionPath,
      emptySupervisionRecord({
        pipeline: slug,
        launchId,
        mode: "run",
        launcher: "",
        argv,
        cwd: workspace,
        runDir,
        statePath,
        launchLog: logPath,
        stageCount: 1,
        relaunchOwner: "root",
        firstLaunchedAt: Math.trunc(Date.now() / 1_000),
        pipelineLogOffset: 0,
      }),
    );

    const child = await runEngineChild({
      executable: engineExecutable,
      argv,
      cwd: workspace,
      env: { ...process.env, SPECSTRIDE_GIT_COMMITS: "off" },
      logPath,
    });

    const state =
      child.code === 0
        ? "completed"
        : child.code === 130 || child.code === 143
          ? "stopped"
          : "failed";
    const endedAt = new Date().toISOString();
    atomicWriteJson(statePath, {
      state,
      slug,
      runId,
      launchId,
      exitCode: child.code,
      endedAt,
    });
    const terminalPath = resolveLogicalName(
      "run:<runId>:terminal",
      { "<slug>": slug, "<runId>": runId },
      roots,
    );
    mkdirSync(dirname(terminalPath), { recursive: true });
    atomicWriteJson(terminalPath, {
      schema: "specstride.terminal/1",
      exitCode: child.code,
      stopReason: null,
      retryable: false,
      cause: state === "stopped" ? "normal" : child.code === 0 ? "normal" : "crash",
      causedBy: state === "stopped" ? "operator" : "self",
      runId,
      launchId,
      engineStartId: `${runId}-e1`,
      at: endedAt,
      synthesized: false,
    });

    const digest = digestLine({
      state,
      exit: child.code,
      lastStage: slug,
      childExit: child.code,
      evidence: runDir,
    });
    appendFileSync(logPath, `${digest}\n`, "utf8");
    process.stdout.write(`${digest}\n`);
    return child.code;
  } finally {
    started.heartbeat.stop();
    await started.provider.release?.(started.lease);
  }
}
