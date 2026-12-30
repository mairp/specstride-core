/**
 * The verbs the composition root mounts on the front door. Each one hands its
 * arguments to the package that owns it and writes what that package returned;
 * no rule of a verb lives here.
 *
 * `launch` and `wait` are the detached run: the verb wiring of `launch`
 * (commands/launch.ts) resolves the launcher, runs the launch checks and the
 * handshake of feature 122; `wait` is the read model of feature 129 over the
 * control plane the router resolved.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { runArgv } from "../../../spec-formats/src/verb.ts";
import { runVerify } from "../../../verification/src/cli/verify.ts";
import { validateContract } from "../../../pipeline/src/contract/commands/validate.ts";
import {
  renderContract,
  launcherPathUnderState,
} from "../../../pipeline/src/contract/commands/render.ts";
import { derive } from "../../../pipeline/src/contract/commands/derive.ts";
import type { LearningBindingRulesPort } from "../../../pipeline/src/contract/ports.ts";
import {
  deriveLearningBlock,
  validateLearningBinding,
  type LearningMode,
} from "@specstride/learning";
import {
  loopConfigurationOf,
  rejectionsConfigurationOf,
  type Switch155Key,
} from "./loop-config.ts";
import {
  physicalPathOfLogicalName,
  contractStateName,
} from "../../../pipeline/src/contract/layout.ts";
import { contractId, resolveFeatures } from "../../../pipeline/src/contract/inventory/features.ts";
import { launchCommand } from "../commands/launch.ts";
import { runStop } from "../commands/stop.ts";
import { nothingToResumeNoConfLine } from "../run-control/refusals.ts";
import { controlRootOfWorkspace } from "./workspace-control-root.ts";
import {
  entriesOfTheSupervisionRegistry,
  newestRunTokenHashOf,
} from "../run-control/supervision-registry-entries.ts";
import { ownerRecordOfTheLock } from "../run-control/lock-owner-entry.ts";
// Feature 154, T032 — the ONE renderer of the parallel plan (F154-SC-002),
// and the observation the parallel doctor probes `parallel.plan` with.
import { printThePlan, UNITS_FORCED_ON } from "../../../layer-parallel/src/plan.ts";
import { planObservation } from "../../../layer-parallel/src/doctor.ts";
import type { UnitsConfiguration, ParallelPlan } from "../../../layer-parallel/src/index.ts";
import { theLiveRunOfTheEngineRecords } from "../run-control/live-run-evidence.ts";
import { runWait, digestLineOfThePipeline, type WaitOptions } from "../status/wait.ts";
// The read model of `wait` is a PARAMETER and not a package import (R-129-04):
// the CLI holds no dependency on `@specstride/view`, so the sources are
// reached by relative path — the pattern of `commands/supervise.ts` (LR-1).
import { project, renderLine, renderView } from "../../../view/src/index.ts";
import { runStatus, type StatusOptions } from "../status/status.ts";
import { probeLock } from "../../../runtime/src/lock/probe.ts";
import { pipelineSectionLines } from "../status/pipeline-section.ts";
import { featureOfTheLastRun } from "../router/inspect-args.ts";
import type { RouteIo, RoutedCall } from "../router/route.ts";

/** The exit of a verb this build refuses (annex G: a usage error). */
export const NOT_IN_THIS_BUILD_EXIT = 3 as const;

/**
 * The verbs this build does not have, and what to do instead. Empty since
 * feature 156 mounted `reverse` (T001): every verb the table of `verbs.ts`
 * holds now reaches a handler here or through its owner. The truthful refusal
 * stays in place for a verb whose owner has not mounted one.
 */
export const NOT_IN_THIS_BUILD: Readonly<Record<string, string>> = Object.freeze({});

/**
 * `specstride reverse`: the composition of feature 156 over
 * `@specstride/reverse` (`commands/reverse.ts`) — the four verbs of F108-FR-012
 * and the wrapper form, over the control the router resolved. The module
 * loads here, lazily, so no other command pays for the reverse package.
 */
export async function reverseHandler(call: RoutedCall): Promise<number> {
  const { reverseCommand } = await import("../commands/reverse.ts");
  return reverseCommand(call.extras, {
    io: call.io,
    workdir: call.workdir,
    ...(call.mode === undefined ? {} : { mode: call.mode }),
  });
}

/**
 * `specstride orchestrate` (feature 158, F158-FR-001, F158-FR-018): the
 * composed verb over `commands/orchestrate.ts`. The module loads here,
 * lazily, so no other command pays for the composition; the control root is
 * the control plane the router resolved.
 */
export async function orchestrateHandler(call: RoutedCall): Promise<number> {
  const { orchestrateCommand } = await import("../commands/orchestrate.ts");
  return orchestrateCommand(call.extras, {
    io: call.io,
    workdir: call.workdir,
    controlRoot: call.controlPlane.stateDir,
    ...(call.mode === undefined ? {} : { mode: call.mode }),
  });
}

/**
 * `specstride supervise hold|release` (feature 158, T034, F158-FR-016):
 * the hold and release verbs of feature 123, mounted through
 * `commands/supervise.ts`. The module loads here, lazily, so no other
 * command pays for it; the working directory names the workspace whose
 * control root the live-run evidence and the inbox request are read at.
 */
export async function superviseHandler(call: RoutedCall): Promise<number> {
  const { superviseCommand } = await import("../commands/supervise.ts");
  const result = await superviseCommand(call.extras, {
    workdir: call.workdir,
  });
  for (const line of result.lines) call.io.out(`${line}\n`);
  return result.exit;
}

/** Writes what an owner returned and gives its exit code. */
function written(
  io: RouteIo,
  result: { readonly stdout: string; readonly stderr: string },
  exit: number,
): number {
  if (result.stdout !== "") io.out(result.stdout);
  if (result.stderr !== "") io.err(result.stderr);
  return exit;
}

/** `specstride spec`, by the owner of the grammar. */
export function specHandler(extras: readonly string[], workdir: string, io: RouteIo): number {
  const result = runArgv(extras, { launchDirectory: workdir } as never);
  return written(io, result, result.exit);
}

/** `specstride verify`, by the owner of the verification plan. */
export async function verifyHandler(extras: readonly string[], io: RouteIo): Promise<number> {
  const result = await runVerify({ argv: extras });
  return written(io, result, result.exitCode);
}

/**
 * `specstride launch`: the verb wiring of feature 107 over the control plane
 * the router resolved. The wiring owns the launcher resolution, the launch
 * checks of §R.5 and the handshake of feature 122; this handler only writes
 * the lines it prints and passes its exit through.
 */
export async function launchHandler(call: RoutedCall): Promise<number> {
  const result = await launchCommand([...call.extras], {
    print: (line: string): void => {
      call.io.out(`${line}\n`);
    },
    controlRoot: call.controlPlane.stateDir,
    workspaceRealPath: call.workdir,
  });
  return result.exit;
}

/**
 * `specstride state export | import | adopt` (F122-FR-033 to F122-FR-035) —
 * the remedy the ticked-phases refusal (F101-FR-032) names. The command
 * surface of `commands/state.ts` is complete (the arguments, the lines, the
 * exits); the implementations are reached by relative path here, the same
 * reach `runtime-root/engine-main.ts` is allowed for `@specstride/runtime`
 * (rule LR-1 keeps the runtime out of the CLI's import graph; the
 * composition root of the CLI reaches it by files, as the engine does).
 *
 * The place: the control plane of the workspace is the command's control
 * root; the workspaces root — where `adopt` finds the plane of the old
 * workspace identity — is its parent directory.
 */
export async function stateHandler(call: RoutedCall): Promise<number> {
  const { runStateCommand } = await import("../commands/state.ts");
  const { stateExport, stateImport, stateAdopt } =
    await import("../../../runtime/src/state/commands.ts");
  const { dirname } = await import("node:path");
  const controlRoot = call.controlPlane.stateDir;
  const place = {
    controlRoot,
    workspaceRealPath: call.workdir,
    workspacesRoot: dirname(controlRoot),
  };
  const print = (line: string): void => {
    call.io.out(`${line}\n`);
  };
  const result = await runStateCommand([...call.extras], {
    place,
    commands: {
      export: (input) =>
        stateExport({ ...input, ...place } as unknown as Parameters<typeof stateExport>[0]),
      import: (input) =>
        stateImport({ ...input, ...place } as unknown as Parameters<typeof stateImport>[0]),
      adopt: (input) =>
        stateAdopt({ ...input, ...place } as unknown as Parameters<typeof stateAdopt>[0]),
    },
    print,
  });
  return result.exit;
}

export async function unlockHandler(call: RoutedCall): Promise<number> {
  const { unlockCommand } = await import("../commands/unlock.ts");
  const result = await unlockCommand([...call.extras], {
    print: (line: string): void => {
      call.io.out(`${line}\n`);
    },
    controlRoot: call.controlPlane.stateDir,
    workspaceRealPath: call.workdir,
  });
  return result.exit;
}

/**
 * `specstride stop`: the request into the inbox of the workspace (F102-FR-001,
 * F102-FR-002), `--now` ending the owned processes under the identity check
 * (F102-FR-006, F102-FR-007). The control root here is the one the ENGINE
 * resolves (`workspace-control-root.ts`) — the request has to land in the
 * inbox THIS engine polls, or a live group never honours it (F143-FR-026);
 * the entries `--now` checks are read from the supervision registry the
 * engine itself writes (`<controlRoot>/procs.json`), with the owner record
 * of the workspace lock (`<controlRoot>/lock/owner.json`) read alongside:
 * a resumed run's registry can hold a pass pid of an earlier launch, and
 * the lock is the record of the LIVE holder of the workspace (B-1550).
 */
export function stopHandler(call: RoutedCall): number {
  const now = call.extras.includes("--now");
  const jobs = call.extras.includes("--jobs");
  const controlRoot = controlRootOfWorkspace(call.workdir);
  const processes = entriesOfTheSupervisionRegistry(join(controlRoot, "procs.json"));
  const lockOwnerRecord = ownerRecordOfTheLock(join(controlRoot, "lock", "owner.json"));
  const liveRun = theLiveRunOfTheEngineRecords(controlRoot);
  // THE REQUEST IS BOUND TO THE RUN IT NAMES: the hash comes from
  // the engine's own records — the newest registry entry's run token, or the
  // live run's id hashed exactly the way the engine hashes its own — so a
  // request written for a run that has ended (the engine died before it
  // could read its inbox) is discarded by the run that follows instead of
  // stopping it. No record names a run: the request carries no hash, and
  // every consumer treats it exactly as an unbound request has always been
  // treated (F102-FR-001).
  const runTokenHash =
    newestRunTokenHashOf(processes) ??
    (liveRun.live && liveRun.runId !== ""
      ? createHash("sha256").update(liveRun.runId).digest("hex")
      : undefined);
  const result = runStop({
    controlRoot,
    workspaceRealPath: call.workdir,
    workdir: call.workdir,
    now,
    jobs,
    profile: process.env.SPECSTRIDE_PROFILE,
    processes,
    lockOwnerRecord,
    ...(runTokenHash !== undefined ? { runTokenHash } : {}),
  });
  for (const line of result.lines) {
    (line.stream === "stdout" ? call.io.out : call.io.err)(`${line.text}\n`);
  }
  return result.exitCode;
}

/**
 * `specstride resume` (F102-FR-011 to F102-FR-014): the state check ran in the
 * router (`resumeStateCheckFirst`); this handler replays the resolved values
 * the last run wrote to `last-run.conf` and starts the engine again in the
 * FOREGROUND — the resumed run is the resumed run of the as-is engine: its
 * output is this command's output and its exit is this command's exit. Before
 * the engine starts, the as-is compatibility line of F102-FR-031 is printed
 * (`resuming: ` + the engine executable and the replayed settings), the one
 * line the command itself writes in default output. The engine resumes on its
 * own: a fresh engine start finds the run that stood unapproved and continues
 * at the first phase without a valid approval record. With no `last-run.conf`
 * there is nothing to resume (F102-FR-012, exit 3).
 */
export function resumeHandler(call: RoutedCall): number {
  const base = join(call.workdir, ".specstride");
  const confPath = join(base, "last-run.conf");
  if (!existsSync(confPath)) {
    call.io.err(`${nothingToResumeNoConfLine("last-run.conf")}\n`);
    return 3;
  }
  // The conf is `KEY=VALUE` lines; the comment lines name the run that wrote it.
  const conf: Record<string, string> = {};
  for (const line of readFileSync(confPath, "utf8").split("\n")) {
    if (line.startsWith("#")) continue;
    const at = line.indexOf("=");
    if (at <= 0) continue;
    conf[line.slice(0, at)!] = line.slice(at + 1);
  }
  const workdir = conf["WORKDIR"] ?? call.workdir;
  const specs = conf["SPECS"] ?? join(workdir, "SPECS.md");
  const proposer = conf["PROPOSER_BACKEND"] ?? "dsh";
  const critic = conf["CRITIC_BACKEND"] ?? "dsh";
  const maxRejects = conf["MAX_REJECTS"] ?? "";
  const maxIter = conf["MAX_ITER"] ?? "";
  // B-1502 — the conf is the recorded resolution of the run that wrote it, so
  // the replay starts the engine with THAT run's feature binding, spec format,
  // verification mode, verification commands and proposer timeout — not the
  // shim's defaults. A resume with no feature binding and the hard-coded
  // native format made the engine parse a foreign tasks file (or none) and
  // pick another feature's run context, and the unexported verification
  // default (`off`) resumed the engine with every gate silent. A value the
  // resume's own environment carries explicitly still wins (the conf header:
  // "flags passed to resume override these").
  const replay = resumeReplayOf(conf, process.env);
  const { feature, specFormat, verification, verificationCommands, proposerTimeout } = replay;
  // The engine executable is the product's own entry (F102-FR-030, the product
  // case — the port pins no recorded executable of the as-is engine).
  const cli = join(dirname(dirname(dirname(fileURLToPath(import.meta.url)))), "bin", "specstride");
  // F102-FR-031 — the as-is compatibility line, before the engine starts. The
  // line names the recorded values now; `--verification` and
  // `--proposer-timeout` are resolved as environment (the run verb takes no
  // such flags), the rest are the child's argument list.
  call.io.out(
    `resuming: ${cli} -w ${workdir} -s ${specs} --proposer ${proposer} --critic ${critic}` +
      ` --max-rejects ${maxRejects} --max-iter ${maxIter} --feature ${feature}` +
      ` --spec-format ${specFormat} --verification ${verification} --proposer-timeout ${proposerTimeout}` +
      (verificationCommands !== "" ? ` --verification-commands ${verificationCommands}` : "") +
      "\n",
  );
  const child = spawnSync(
    process.execPath,
    [
      cli,
      "run",
      "--workdir",
      workdir,
      "--specs",
      specs,
      "--proposer",
      proposer,
      "--critic",
      critic,
      ...(maxRejects !== "" ? ["--max-rejects", maxRejects] : []),
      ...(maxIter !== "" ? ["--max-iter", maxIter] : []),
      ...replay.childArgvTail,
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        ...replay.childEnv,
        // B-1473 — GIT_COMMITS is the one setting `resume` exports env-only.
        ...(conf["GIT_COMMITS"] ? { SPECSTRIDE_GIT_COMMITS: conf["GIT_COMMITS"] } : {}),
        ...(conf["TELEMETRY"] ? { SPECSTRIDE_TELEMETRY: conf["TELEMETRY"] } : {}),
        ...(conf["LOKI_URL"] ? { SPECSTRIDE_LOKI_URL: conf["LOKI_URL"] } : {}),
        ...(conf["OTEL"] ? { SPECSTRIDE_OTEL_ENABLED: conf["OTEL"] } : {}),
      },
    },
  );
  return child.status ?? 70;
}

/**
 * B-1502 — the replay `resume` derives from `last-run.conf`: the feature
 * binding, spec format, verification mode, verification commands, test plan
 * and generate-tests directory the recorded run started with, as the child's
 * argument tail and its setting environment. An explicit `SPECSTRIDE_*`
 * value in the resume's own environment wins over the conf (the conf header:
 * "flags passed to resume override these"); a key the conf lacks contributes
 * nothing — no flag, no environment entry — so the engine resolves its own
 * default, exactly as a launch that never named the key would.
 */
export function resumeReplayOf(
  conf: Readonly<Record<string, string>>,
  ambient: Readonly<NodeJS.ProcessEnv>,
): {
  readonly feature: string;
  readonly specFormat: string;
  readonly verification: string;
  readonly verificationCommands: string;
  readonly testPlan: string;
  readonly generateTests: string;
  readonly proposerTimeout: string;
  readonly childArgvTail: readonly string[];
  readonly childEnv: Readonly<Record<string, string>>;
} {
  const feature = conf["FEATURE"] ?? "";
  const specFormat = conf["SPEC_FORMAT"] ?? "native";
  const verification = ambient["SPECSTRIDE_VERIFICATION"] ?? conf["VERIFICATION"] ?? "off";
  const verificationCommands = conf["VERIFICATION_COMMANDS"] ?? "";
  const testPlan = conf["TEST_PLAN"] ?? "";
  const generateTests = conf["GENERATE_TESTS"] ?? "";
  const proposerTimeout = (conf["PROPOSER_TIMEOUT"] ?? "").replaceAll("'", "");
  return Object.freeze({
    feature,
    specFormat,
    verification,
    verificationCommands,
    testPlan,
    generateTests,
    proposerTimeout,
    childArgvTail: Object.freeze([
      ...(feature !== "" ? ["--feature", feature] : []),
      "--spec-format",
      specFormat,
      ...(verificationCommands !== "" ? ["--verification-commands", verificationCommands] : []),
      ...(testPlan !== "" ? ["--test-plan", testPlan] : []),
      ...(generateTests !== "" ? ["--generate-tests", generateTests] : []),
    ]),
    childEnv: Object.freeze({
      SPECSTRIDE_VERIFICATION: verification,
      ...(proposerTimeout !== "" ? { SPECSTRIDE_PROPOSER_TIMEOUT_SEC: proposerTimeout } : {}),
    }),
  });
}

/**
 * `specstride wait --until-change`: the read model of feature 129 over the
 * control plane the router resolved. The clock is the host's and the wait
 * between polls is the blocking one — the command holds no state between
 * calls and writes nothing.
 */
export function waitHandler(call: RoutedCall): number {
  const run = runWait([...call.extras], {
    project: project as WaitOptions["project"],
    renderLine: renderLine as unknown as WaitOptions["renderLine"],
    place: { controlRoot: call.controlPlane.stateDir, workspaceRealPath: call.workdir },
    now: (): string => new Date().toISOString(),
    clock: (): number => Date.now(),
    write: (text: string): void => {
      call.io.out(text);
    },
    writeError: (text: string): void => {
      call.io.err(text);
    },
  });
  // The skill of the host ends its supervision with the `DIGEST` line the
  // runtime printed (F100-FR-180: a host skill prints it verbatim). The line
  // the run wrote is in the pipeline log of the run the supervision record
  // names; a run that is not over yet, or none at all, prints nothing beyond
  // the status line.
  if (run.exit === 0) {
    const digest = digestLineOfThePipeline({
      controlRoot: call.controlPlane.stateDir,
      workspaceRealPath: call.workdir,
    });
    if (digest !== null) call.io.out(`${digest}\n`);
  }
  return run.exit;
}

/**
 * `specstride status` in default output — the read model of feature 129 over
 * the control plane the router resolved. Before this was mounted, the default
 * output of `status` threw `VerbNotMountedError`, which the front door turned
 * into `reason="internal"` exit 70 on EVERY workspace, run or no run.
 */
export async function statusDefaultHandler(call: RoutedCall): Promise<number> {
  const place = { controlRoot: call.controlPlane.stateDir, workspaceRealPath: call.workdir };
  // EP-13: the REAL lock provider of feature 122. Without it the read model
  // sees no lease and calls a live run `none`. A probe that fails is no
  // observation (the view reads that as unknown), never an uncaught error.
  let outcome: Awaited<ReturnType<typeof probeLock>> | null = null;
  try {
    outcome = existsSync(place.controlRoot) ? await probeLock(place) : null;
  } catch {
    outcome = null;
  }
  const lock: StatusOptions["lock"] = {
    probe: (runId: string) => {
      if (outcome === null) return null;
      const owner = outcome.reading.owner as Readonly<Record<string, unknown>> | null;
      const ownerRun = owner?.["runId"];
      // The workspace lock belongs to ONE run; another run's view sees it free.
      if (typeof ownerRun === "string" && ownerRun !== runId)
        return { result: "free", lease: null };
      return { result: outcome.result, lease: owner };
    },
  };
  // The feature the router resolved when none was passed (newest launch, or
  // the only feature): hand it on, so the view and the pipeline section read
  // the same feature the guard checked.
  const argv = [...call.extras];
  if (!argv.some((a) => a === "--feature" || a.startsWith("--feature="))) {
    const slug = featureOfTheLastRun(call.controlPlane.stateDir);
    if (slug !== undefined) argv.push("--feature", slug);
  }
  // Collect the view's text so a pipeline launch can replace the bare
  // `st=none` line the view gives when the pipeline wrote no run record.
  const viewOut: string[] = [];
  const run = runStatus(argv, {
    lock,
    project: project as StatusOptions["project"],
    renderLine: renderLine as unknown as StatusOptions["renderLine"],
    renderView: renderView as unknown as StatusOptions["renderView"],
    place,
    now: (): string => new Date().toISOString(),
    write: (text: string): void => {
      viewOut.push(text);
    },
    writeError: (text: string): void => {
      call.io.err(text);
    },
  });
  // Default TEXT output only: `--json` and `--line` keep their schemas.
  const extras = argv;
  const isText = !extras.includes("--json") && !extras.includes("--line");
  let section: readonly string[] = [];
  if (run.exit === 0 && isText) {
    const at = extras.indexOf("--feature");
    const eq = extras.find((a) => a.startsWith("--feature="));
    const feature = at >= 0 ? (extras[at + 1] ?? null) : eq !== undefined ? eq.slice(10) : null;
    let home: string | null = null;
    try {
      home = controlRootOfWorkspace(call.workdir);
    } catch {
      home = null;
    }
    const owner = outcome?.reading.owner as Readonly<Record<string, unknown>> | null | undefined;
    const pid = typeof owner?.["pid"] === "number" ? (owner["pid"] as number) : null;
    section = pipelineSectionLines(
      { controlRoot: place.controlRoot, homeControlRoot: home },
      feature,
      outcome === null ? null : { result: outcome.result, pid },
    );
  }
  // `--line` on a pipeline launch: the view's `st=none` would hide a live
  // run from the host hook shim; print the pipeline's own state instead.
  if (run.exit === 0 && extras.includes("--line")) {
    const full = pipelineSectionLines(
      { controlRoot: place.controlRoot, homeControlRoot: null },
      null,
      outcome === null ? null : { result: outcome.result, pid: null },
    );
    const head = full[0];
    const text = viewOut.join("");
    if (head !== undefined && /^st=none\b/.test(text)) {
      const state = /state (\S+)/.exec(head)?.[1] ?? "unknown";
      const phase = full.find((l) => l.startsWith("phase: "))?.match(/^phase: (\d+)/)?.[1];
      call.io.out(`st=${state}${phase !== undefined ? ` ph=${phase}` : ""} pipeline\n`);
      return run.exit;
    }
  }
  const viewText = viewOut.join("");
  const viewSaysNothing = /^st=none\b/.test(viewText) || /no run is recorded yet/.test(viewText);
  if (!(section.length > 0 && viewSaysNothing)) call.io.out(viewText);
  for (const line of section) call.io.out(`${line}\n`);
  return run.exit;
}

/** `specstride contract validate|promote|render`. `derive` keeps its own path. */
export function contractHandler(argv: readonly string[], io: RouteIo): number {
  const [verb, ...rest] = argv;
  const flag = (name: string): boolean => rest.includes(name);
  const valueOf = (name: string): string | undefined => {
    const at = rest.indexOf(name);
    return at < 0 ? undefined : rest[at + 1];
  };
  const taken = new Set([valueOf("--output"), valueOf("--root")]);
  const name = rest.find((arg) => !arg.startsWith("--") && !taken.has(arg));
  if (name === undefined || (verb !== "validate" && verb !== "promote" && verb !== "render")) {
    io.err(
      "usage: specstride contract validate|promote|render <contract> [--output <file>] [--json]\n",
    );
    return 2;
  }
  const root = valueOf("--root") ?? process.cwd();
  // F107-FR-039 — the state argument: a path to the file, or the logical name
  // of the contract (`pipeline:<id>:contract`). A host that derived through
  // the CLI knows the logical name; the layout names the same file.
  const file = CONTRACT_NAME_PATTERN.test(name)
    ? physicalPathOfLogicalName(workingRepositoryRoot(), name)
    : name;
  const common = {
    file,
    json: flag("--json"),
    ...(valueOf("--root") === undefined ? {} : { root }),
  };
  if (verb === "render") {
    const output = valueOf("--output") ?? defaultLauncherOutput(file);
    const result = renderContract({ ...common, output, replaceEdited: flag("--replace-edited") });
    return written(io, result, result.exitCode);
  }
  const result = validateContract({
    ...common,
    promote: verb === "promote",
    allowDraft: flag("--allow-draft"),
  });
  return written(io, result, result.exitCode);
}

/** The logical name of a launch contract, as the state layout writes it. */
const CONTRACT_NAME_PATTERN = /^pipeline:[^:/\\]+:contract$/u;

/**
 * The repository root a `contract` verb works on when the caller names none:
 * the root of the git work tree of the working directory, else the working
 * directory itself. The state-layout walk (`repoRootOfContract`) finds the
 * nearest ancestor that already holds `.specstride` — the right root once
 * the state exists, but `contract derive` is the FIRST command of a
 * repository and must not be captured by a state directory an ancestor
 * happens to carry; the work tree is the boundary the sources live in.
 */
function workingRepositoryRoot(): string {
  const found = spawnSync("git", ["rev-parse", "--show-toplevel"], {
    cwd: process.cwd(),
    encoding: "utf8",
    timeout: 10_000,
  });
  const top = found.status === 0 ? found.stdout.trim() : "";
  return top === "" ? process.cwd() : top;
}

/**
 * The launcher `contract render` writes when `--output` names none: the
 * launcher of the state layout (F107-FR-026), under the pipeline's own state
 * directory — the place `launch` looks first, so a host that renders through
 * the CLI needs no path of its own.
 */
function defaultLauncherOutput(contractFile: string): string {
  try {
    const id = (JSON.parse(readFileSync(contractFile, "utf8")) as { id?: string }).id;
    if (typeof id === "string" && id !== "")
      return launcherPathUnderState(workingRepositoryRoot(), id);
  } catch {
    // A contract that cannot be read falls through to the renderer's refusal.
  }
  return join(workingRepositoryRoot(), "launcher");
}

/**
 * `specstride contract derive`: the pipeline's own derive command over the
 * repository of the call (F107-FR-005a). The flags map one to one — `--repo`
 * (the repository root of the working directory by default), `--feature`
 * (repeatable), `--output` (the contract's place under the state of the
 * pipeline by default, addressed by its logical name), `--comment`,
 * `--next-batch`, `--answer <draft> <batchId> <item>=<choice>…`.
 */
export function contractDeriveHandler(argv: readonly string[], io: RouteIo): number {
  const features: string[] = [];
  let repo: string | undefined;
  let output: string | undefined;
  let comment: string | undefined;
  let nextBatch = false;
  let answer:
    | { readonly draft: string; readonly batch: string; readonly choices: readonly string[] }
    | undefined;
  // F159-FR-022 — the three flags the routed derive reads: the options the
  // comment selected (repeatable, refused without `--comment`, F107-FR-035),
  // the learning mode, and the decisions log the block binds.
  const commentSelects: string[] = [];
  let learningMode: string | undefined;
  let appliedFile: string | undefined;
  for (let at = 0; at < argv.length; at++) {
    const arg = argv[at];
    if (arg === "--next-batch") {
      nextBatch = true;
      continue;
    }
    const valueOf = (name: string): string | undefined => {
      const value = argv[at + 1];
      if (value === undefined || value.startsWith("--")) {
        io.err(`usage: specstride contract derive: ${name} needs a value\n`);
        return undefined;
      }
      at += 1;
      return value;
    };
    if (arg === "--repo") {
      repo = valueOf(arg);
      if (repo === undefined) return 2;
      continue;
    }
    if (arg === "--feature") {
      const feature = valueOf(arg);
      if (feature === undefined) return 2;
      features.push(feature);
      continue;
    }
    if (arg === "--output") {
      output = valueOf(arg);
      if (output === undefined) return 2;
      continue;
    }
    if (arg === "--comment") {
      comment = valueOf(arg);
      if (comment === undefined) return 2;
      continue;
    }
    if (arg === "--comment-selects") {
      const option = valueOf(arg);
      if (option === undefined) return 2;
      commentSelects.push(option);
      continue;
    }
    if (arg === "--learning-mode") {
      const mode = valueOf(arg);
      if (mode === undefined) return 2;
      if (!["off", "suggest", "apply"].includes(mode)) {
        io.err(`contract-derive: error: --learning-mode is one of off, suggest, apply: ${mode}\n`);
        return 2;
      }
      learningMode = mode;
      continue;
    }
    if (arg === "--applied-file") {
      appliedFile = valueOf(arg);
      if (appliedFile === undefined) return 2;
      continue;
    }
    if (arg === "--answer") {
      // `--answer <draft> <batchId> <item>=<choice>…`: the draft file, the
      // batch it answers, and one `item=choice` per unsettled item.
      const draft = argv[at + 1];
      const batch = argv[at + 2];
      if (draft === undefined || draft.startsWith("--") || batch === undefined) {
        io.err("usage: specstride contract derive: --answer <draft> <batchId> <item>=<choice>…\n");
        return 2;
      }
      at += 2;
      const choices: string[] = [];
      while (argv[at + 1] !== undefined && !argv[at + 1].startsWith("--")) {
        at += 1;
        choices.push(argv[at] as string);
      }
      answer = { draft, batch, choices };
      continue;
    }
    io.err(`usage: specstride contract derive: unknown argument ${arg}\n`);
    return 2;
  }
  // F107-FR-035 — `--comment-selects` without `--comment` is refused: the
  // host names an option it set because of the comment, so the comment must
  // be on the same call. Nothing is written.
  if (commentSelects.length > 0 && comment === undefined) {
    io.err("contract-derive: error: --comment-selects requires --comment\n");
    return 2;
  }

  const root = repo ?? workingRepositoryRoot();
  const resolution = resolveFeatures(root, features);
  if (!resolution.ok) {
    io.err(`contract-derive: error: ${resolution.message}\n`);
    return 2;
  }
  const pipelineId = contractId(root, resolution.featureDirs);
  // The draft the exchange loads is the file `--output` names (F107-FR-009):
  // `--answer <draft> …` names the same file positionally, so it takes the
  // place of `--output` for that call.
  // Either names the file by path or by its logical name
  // (`pipeline:<id>:contract`, F107-FR-039), as `contract validate|promote|
  // render` accept it; a logical name resolves under the state of `--repo`.
  const named = answer === undefined ? output : answer.draft;
  const draftFile =
    named !== undefined && CONTRACT_NAME_PATTERN.test(named)
      ? physicalPathOfLogicalName(root, named)
      : named;
  const picks: { readonly item: string; readonly choice: string }[] = [];
  if (answer !== undefined) {
    for (const one of answer.choices) {
      const split = one.indexOf("=");
      if (split <= 0) {
        io.err(`usage: specstride contract derive: --answer wants <item>=<choice>, got ${one}\n`);
        return 2;
      }
      picks.push({ item: one.slice(0, split), choice: one.slice(split + 1) });
    }
  }
  // F159-FR-022 — the learning rules port of feature 106, so the file and
  // learning flags the call carried actually reach the pipeline command: the
  // block `configuration.learning` binds the decisions log of
  // `--applied-file`, with the mode of `--learning-mode`.
  const learningPort: LearningBindingRulesPort = {
    derive: (input) =>
      input.appliedFile === undefined
        ? null
        : (deriveLearningBlock({
            ...(input.mode === "off" || input.mode === "suggest" || input.mode === "apply"
              ? { mode: input.mode as LearningMode }
              : {}),
            decisionsFile: input.appliedFile,
            slug:
              input.slug
                .split("/")
                .filter((part) => part !== "")
                .pop() ?? input.slug,
          }) as unknown as Readonly<Record<string, unknown>>),
    validate: (contract) =>
      validateLearningBinding({
        contract: { configuration: contract.configuration },
        decisionsFile: "",
        slug: "",
      }) as unknown as ReturnType<LearningBindingRulesPort["validate"]>,
  };
  const result = derive(
    {
      repo: root,
      feature: features,
      output: draftFile ?? physicalPathOfLogicalName(root, contractStateName(pipelineId)),
      // F153-FR-054 (feature 153, phase 27, T375) — the derivation slices and
      // freezes the task groups only with the switch `loop.taskGroups` ON, as
      // the loop configuration resolves it (already OFF under the `parity`
      // profile, rule TG-1); OFF by default, so a plain derive writes nothing.
      loopTaskGroups: loopConfigurationOf({
        home: homedir(),
        workdir: root,
        environment: process.env,
      }).taskGroupsAreSliced,
      // T156 (feature 155, F155-FR-055) — the oracles the plan declares are
      // pinned into the contract only with the switch `loop.feedback.oracle`
      // ON, as the loop configuration resolves it (off under `parity`).
      feedbackOracle: rejections155OracleSwitchOf(root),
      // T163 (feature 155, F155-FR-056) — the slice check runs at the
      // completion only with the switch `launch.sliceCheck` ON, as the loop
      // configuration resolves it (off by default, off under `parity`, and
      // off while the ruling CQ-155-07 is `null`).
      launchSliceCheck: rejections155SwitchOf(root, "launch.sliceCheck"),
      ...(comment === undefined ? {} : { comment }),
      ...(commentSelects.length === 0 ? {} : { commentSelects: Object.freeze(commentSelects) }),
      ...(learningMode === undefined ? {} : { learningMode }),
      ...(appliedFile === undefined ? {} : { appliedFile }),
      ...(nextBatch ? { nextBatch } : {}),
      ...(answer === undefined ? {} : { answer: { batch: answer.batch, picks } }),
    },
    learningPort,
  );
  return written(io, result, result.exitCode);
}

/** One finding of the doctor: what was looked at, whether it holds, and the fix. */
type Finding = {
  readonly severity: "ok" | "warn" | "fail";
  readonly check: string;
  readonly fix: string;
};

/**
 * What the doctor is given about the parallel-units option (feature 154,
 * T032): the units configuration in force, the plan record the layer derives
 * at launch, and whether the verbose flag is on. Absent means the option is
 * off and no plan was observed.
 */
export type DoctorParallelPlan = {
  readonly configuration?: UnitsConfiguration;
  readonly plan?: ParallelPlan;
  readonly verbose?: boolean;
};

/**
 * `specstride doctor`: the facts a first run depends on. It writes nothing and
 * reads no secret. 0 no `fail` finding; 2 at least one.
 *
 * Feature 154, T032 (F154-FR-009, -010; CQ-154-19 A): the plan the parallel
 * doctor observes is printed through `printThePlan` — the ONE renderer
 * `launch --dry-run` uses, so the bytes are the same (F154-SC-002). The flag
 * rule is the dry run's: with the option on the plan is printed (terse unless
 * verbose); with the option off nothing is printed unless the verbose flag is
 * on, and then the plan the option WOULD produce is printed behind the
 * one-line label. Under `parity` nothing is printed at all.
 */
export function doctorHandler(workdir: string, io: RouteIo, parallel?: DoctorParallelPlan): number {
  const has = (command: string, argv: readonly string[]): boolean =>
    spawnSync(command, [...argv], { encoding: "utf8", timeout: 10_000 }).status === 0;
  const major = Number(process.versions.node.split(".")[0]);
  const reviewer =
    [process.env.SPECSTRIDE_CRITIC, process.env.SPECSTRIDE_PROPOSER].find((role) =>
      role?.startsWith("dsh:"),
    ) ?? "claude";
  const findings: readonly Finding[] = [
    {
      severity: major >= 22 ? "ok" : "fail",
      check: `node ${process.versions.node}`,
      fix: major >= 22 ? "none" : "install Node 22 or later",
    },
    {
      severity: has("git", ["--version"]) ? "ok" : "fail",
      check: "git on the search path",
      fix: "install git",
    },
    {
      severity: has("git", ["-C", workdir, "rev-parse", "--is-inside-work-tree"]) ? "ok" : "warn",
      check: "the workspace is a git repository",
      fix: "run `git init`: without it the critic sees no change and nothing is committed",
    },
    {
      severity: has("claude", ["--version"]) ? "ok" : "fail",
      check: "claude on the search path",
      fix: "install Claude Code and sign in",
    },
    {
      severity: existsSync(join(workdir, "specs")) ? "ok" : "warn",
      check: "a specs/ directory",
      fix: "write a feature with Spec Kit: a directory under specs/ that holds tasks.md",
    },
    ...(reviewer.startsWith("dsh:")
      ? [
          {
            severity: has("dsh", ["--version"]) ? ("ok" as const) : ("fail" as const),
            check: `dsh on the search path, for ${reviewer}`,
            fix: "install the DeepSeek Harness, or unset SPECSTRIDE_CRITIC and SPECSTRIDE_PROPOSER",
          },
        ]
      : []),
  ];
  for (const { severity, check, fix } of findings) {
    io.out(`${severity} ${check}${severity === "ok" ? "" : ` — ${fix}`}\n`);
  }
  // The parallel plan (feature 154, T032): the plan the probe of
  // `parallel.plan` observes (`planObservation` decides presence and the
  // option gate), rendered by `printThePlan` with the same flag rule as the
  // dry run. No slot, record or worker is created here: this only prints.
  if (parallel?.plan !== undefined) {
    const configuration = parallel.configuration ?? {};
    const observation = planObservation({ configuration, plan: parallel.plan });
    const verbose = parallel.verbose === true;
    const parity = (configuration.profile ?? "") === "parity";
    let planLines: readonly string[] = [];
    if (observation.optionOn && !parity) {
      planLines = printThePlan(parallel.plan, configuration, undefined, { verbose });
    } else if (verbose && !parity) {
      planLines = [
        "plan the option would produce",
        ...printThePlan(parallel.plan, UNITS_FORCED_ON, undefined, { verbose: true }),
      ];
    }
    for (const line of planLines) io.out(`${line}\n`);
  }
  return findings.some((finding) => finding.severity === "fail") ? 2 : 0;
}

/**
 * T156 (feature 155, F155-FR-055) — whether the switch `loop.feedback.oracle`
 * reads on for a repository: off by default, off under the `parity` profile.
 */
function rejections155OracleSwitchOf(root: string): boolean {
  return rejections155SwitchOf(root, "loop.feedback.oracle");
}

/** Whether one switch of spec 155 reads on for a repository (off by default, off under `parity`). */
function rejections155SwitchOf(root: string, key: Switch155Key): boolean {
  return rejectionsConfigurationOf({
    home: homedir(),
    workdir: root,
    environment: process.env,
  }).switches[key].on;
}
