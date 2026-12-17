/**
 * `specstride orchestrate` — the composed verb of feature 158 (F158-FR-001).
 *
 * The module COMPOSES; it owns no rule. Five library calls in one process:
 * `derive` (`pipeline/src/contract/commands/derive.ts`), the delegated batch
 * exchange over it, `validateContract` twice (plain, then with `promote`),
 * `renderContract`, and `launchCommand`; then the foreground supervision to
 * the digest. Each stage prints what it already prints; the verb adds no
 * line of its own (F158-FR-009). The library keeps every write; the verb
 * keeps no copy of one.
 *
 * Phase 1 (T006 to T008): the usage line, the argument reader, the two
 * guards before any write, and the skeleton. The steps of phases 2 to 4 are
 * called from `orchestrateCommand` as they are written; until then the
 * function returns 0 after the guards.
 */
import { existsSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { homedir } from "node:os";

import { contractId, resolveFeatures } from "../../../pipeline/src/contract/inventory/features.ts";
import {
  contractStateName,
  physicalPathOfLogicalName,
} from "../../../pipeline/src/contract/layout.ts";
import {
  derive,
  delegateTheNextBatch,
  type DeriveArgs,
} from "../../../pipeline/src/contract/commands/derive.ts";
import { validateContract } from "../../../pipeline/src/contract/commands/validate.ts";
import {
  launcherPathUnderState,
  renderContract,
} from "../../../pipeline/src/contract/commands/render.ts";
import { harnessNameFrom } from "../../../pipeline/src/contract/judgment/delegate.ts";
import type { LaunchContractDraft } from "../../../pipeline/src/contract/draft/build.ts";
import { workspaceLockState } from "../../../pipeline/src/launch-checks/lock-state.ts";
import { launchCommand, type LaunchCommandDeps, type LaunchCommandResult } from "./launch.ts";
import {
  loopConfigurationOf,
  rejectionsConfigurationOf,
  settingOf,
} from "../engine/loop-config.ts";
import { buildLearningPort } from "../engine/learning-port.ts";
import { buildHarnessRegistryPort, dshOneShotCompletion } from "../engine/harness-registry-port.ts";
import type { RouteIo } from "../router/route.ts";
import type { UsageMode } from "../router/usage.ts";
import { runWait, digestLineOfThePipeline, type WaitOptions } from "../status/wait.ts";
import { project, renderLine } from "../../../view/src/index.ts";
import { EXIT_MAP } from "../../../pipeline/src/supervisor/verbs.ts";

/** The usage line of the verb (F158-FR-002; the acceptance line of T046). */
export const ORCHESTRATE_USAGE =
  "usage: specstride orchestrate <FEATURE> [--repo DIR] [--comment TEXT] [--harness ID] [--dry-run] [--detach] [--json]";

/** The exit code of a value-taking flag given no value (F119-FR-005, B-0235). */
export const VALUELESS_EXIT = 127;

/** The exit code of a usage error (an unknown flag, a second positional, none). */
export const USAGE_EXIT = 2;

/** The exit code of a workspace lock held by a live run (DV-158-02). */
export const LOCK_HELD_EXIT = 24;

/** The arguments the reader accepts, or the error it refuses. */
export type OrchestrateArgs =
  | {
      readonly feature: string;
      /** `--repo DIR`; the default is the working directory of the call. */
      readonly repo: string | undefined;
      readonly comment: string | undefined;
      readonly harness: string | undefined;
      readonly dryRun: boolean;
      readonly detach: boolean;
      readonly json: boolean;
      readonly help: boolean;
    }
  | { readonly error: "valueless"; readonly flag: string }
  | { readonly error: "usage" };

/** The seams the composition root and the tests inject (T008). */
export type OrchestrateDeps = {
  readonly io: RouteIo;
  readonly workdir: string;
  /** The control plane of the workspace, as the router resolved it. */
  readonly controlRoot: string;
  readonly mode?: UsageMode | undefined;
  /** Phase 2 — the one-shot harness pass the delegated judgment runs through. */
  readonly harnessPass?: ((request: unknown) => Promise<string>) | undefined;
  /** Phase 2 — the terms-gate decision, injected by the tests. */
  readonly termsGate?: ((provider: string, audience: string) => boolean) | undefined;
  /** Phase 3 — the launch handshake, injected by the tests. */
  readonly handshake?: unknown;
  /** Phase 3 — the launch-check context, injected by the tests. */
  readonly launchCheckContext?: unknown;
  /** The pass of the registry port (T008); unwired — the tests may inject it. */
  readonly pass?: unknown;
  /** The sleep of the supervision loop; absent reads the default. */
  readonly sleep?: ((ms: number) => Promise<void>) | undefined;
  /**
   * Phase 4 — the wait call of the supervision; absent reads `runWait`
   * directly. The seam has the shape of `runWait`: the argv of `wait` and the
   * `WaitOptions`, and the run that carries the next cursor token.
   */
  readonly wait?: OrchestrateWait | undefined;
};

/** What the supervision reads back from one `wait` call: at least the token. */
export type WaitRunLike = { readonly token?: unknown };

/** The seam of `wait` (T031): `runWait` itself, or the stub of the tests. */
export type OrchestrateWait = (argv: readonly string[], options: WaitOptions) => WaitRunLike;

/**
 * The argument reader of the verb (F158-FR-002, T006): one positional, seven
 * flags. A value-taking flag with no value is `valueless`; an unknown flag,
 * a second positional or no positional at all is `usage`; `-h`/`--help` set
 * `help`.
 */
export function parseOrchestrateArguments(extras: readonly string[]): OrchestrateArgs {
  let feature: string | undefined;
  let repo: string | undefined;
  let comment: string | undefined;
  let harness: string | undefined;
  let dryRun = false;
  let detach = false;
  let json = false;
  let help = false;
  const valueFlags = new Set(["--repo", "--comment", "--harness"]);
  for (let i = 0; i < extras.length; i += 1) {
    const arg = extras[i] as string;
    if (arg === "-h" || arg === "--help") {
      help = true;
      continue;
    }
    if (arg === "--dry-run") {
      dryRun = true;
      continue;
    }
    if (arg === "--detach") {
      detach = true;
      continue;
    }
    if (arg === "--json") {
      json = true;
      continue;
    }
    if (valueFlags.has(arg)) {
      const value = extras[i + 1];
      if (value === undefined || value === "") return { error: "valueless", flag: arg };
      if (arg === "--repo") repo = value;
      else if (arg === "--comment") comment = value;
      else harness = value;
      i += 1;
      continue;
    }
    if (arg.startsWith("-")) return { error: "usage" };
    // The one positional.
    if (feature !== undefined) return { error: "usage" };
    feature = arg;
  }
  // `--help` answers without a positional; any other call needs one.
  if (feature === undefined && !help) return { error: "usage" };
  return {
    feature: feature ?? "",
    repo,
    comment,
    harness,
    dryRun,
    detach,
    json,
    help,
  };
}

/** Whether the path names a directory that exists. */
function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

/**
 * The two guards before any write (F158-FR-003, T007): the state guard (the
 * repository and the feature path are directories; the workspace lock is not
 * held by a live run) and the missing-input guard (`spec.md`, `plan.md` and
 * `tasks.md` are present). Neither guard writes a file. `null` when all hold.
 */
export async function refusalBeforeAnyWrite(
  deps: Pick<OrchestrateDeps, "io" | "controlRoot">,
  repo: string,
  feature: string,
): Promise<{ readonly message: string; readonly exit: number } | null> {
  const err = (line: string): { readonly message: string; readonly exit: number } => {
    deps.io.err(`${line}\n`);
    return { message: line, exit: USAGE_EXIT };
  };
  if (!isDirectory(repo)) return err(`repository is not a directory: ${repo}`);
  const resolution = resolveFeatures(repo, [feature]);
  if (!resolution.ok) return err(resolution.message);
  const featureDir = resolution.featureDirs[0] as string;
  const lock = await workspaceLockState({ controlRoot: deps.controlRoot, workspaceRealPath: repo });
  if (lock.state === "held") {
    const line =
      `the workspace lock is held by a live run (${lock.owner ?? "unknown owner"}` +
      `${lock.runId === undefined ? "" : `, run ${lock.runId}`}); ` +
      "wait for it with `specstride wait`";
    deps.io.err(`${line}\n`);
    return { message: line, exit: LOCK_HELD_EXIT };
  }
  for (const name of ["spec.md", "plan.md", "tasks.md"]) {
    if (!existsSync(join(featureDir, name))) {
      return err(`the feature directory holds no ${name}: ${featureDir}`);
    }
  }
  return null;
}

/**
 * The command (T008): the usage and the guards of phase 1, then the steps of
 * phases 2 to 4 as they are written. Until those steps land, the function
 * returns 0 after the guards.
 */
export async function orchestrateCommand(
  extras: readonly string[],
  deps: OrchestrateDeps,
): Promise<number> {
  const args = parseOrchestrateArguments(extras);
  if ("error" in args) {
    if (args.error === "valueless") {
      deps.io.err(`specstride orchestrate: the flag ${args.flag} takes a value\n`);
      deps.io.err(`${ORCHESTRATE_USAGE}\n`);
      return VALUELESS_EXIT;
    }
    deps.io.err(`${ORCHESTRATE_USAGE}\n`);
    return USAGE_EXIT;
  }
  if (args.help) {
    deps.io.out(`${ORCHESTRATE_USAGE}\n`);
    return 0;
  }
  const refusal = await refusalBeforeAnyWrite(deps, args.repo ?? deps.workdir, args.feature);
  if (refusal !== null) return refusal.exit;
  // Phase 2 — the native derivation and the delegated judgment (T018); then
  // validate, promote and render (T019). The steps of phases 3 to 4 (launch,
  // supervision) are called from here as their tasks write them.
  const repo = args.repo ?? deps.workdir;
  const derived = await deriveAndJudge(deps, args, repo);
  if (derived !== 0) return derived;
  const promoted = validatePromoteRender(deps, args, repo);
  if (promoted !== 0) return promoted;
  // Phase 3 — the launch through the seam (T023). Under `--dry-run` the verb
  // stops HERE: F158-FR-010's MUST NOTs (no promote, render, launch, launch
  // record) and PT-158-020 pin exit 0, and the launch dry-run of `launch.ts`
  // refuses a draft contract (status `draft`) with exit 20
  // (`pipeline/src/contract/launch/dry-run.ts:357`), so the dry run hands
  // nothing to the launch. The supervision of phase 4 is called from here as
  // its task writes it.
  if (args.dryRun) return 0;
  const launched = await launchStep(deps, args, repo);
  if (launched.exit !== 0) return launched.exit;
  // Phase 4 — the foreground supervision (T031): only after a launch that ran
  // in the mode `run` and wrote its record, and never under `--detach` (the
  // detached run is supervised by `specstride wait`, not by this verb). A
  // launch that wrote no record has nothing the supervision can read — the
  // digest itself is keyed on the newest launch record — so the loop would
  // have no end; the verb ends with the launch's own exit there.
  if (launched.mode !== "run" || args.detach || !launched.launchRecordWritten) {
    return launched.exit;
  }
  return superviseStep({
    io: deps.io,
    controlRoot: deps.controlRoot,
    repo,
    ...(deps.sleep === undefined ? {} : { sleep: deps.sleep }),
    wait: deps.wait ?? defaultWait,
  });
}

/* ------------------------------------------------------------------ *
 * Phase 2 — the native path (US2).
 * ------------------------------------------------------------------ */

/** One line of the command's own output, through the io the tests inject. */
function written(io: RouteIo, result: { stdout: string; stderr: string }, exit: number): number {
  if (result.stdout !== "")
    io.out(result.stdout.endsWith("\n") ? result.stdout : `${result.stdout}\n`);
  if (result.stderr !== "")
    io.err(result.stderr.endsWith("\n") ? result.stderr : `${result.stderr}\n`);
  return exit;
}

/** The configuration input of every setting this verb reads. */
function configurationInput(repo: string): {
  home: string;
  workdir: string;
  environment: NodeJS.ProcessEnv;
} {
  return { home: homedir(), workdir: repo, environment: process.env };
}

/** A number a setting holds, or undefined where the setting is absent or not a number. */
function numberSetting(repo: string, key: string): number | undefined {
  const { value } = settingOf(configurationInput(repo), key, "merged");
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** The slug of the single feature in scope (the name of its directory). */
function slugOf(repo: string, feature: string): string {
  const resolution = resolveFeatures(repo, [feature]);
  if (!resolution.ok) throw new Error(resolution.message);
  const dir = resolution.featureDirs[0];
  if (dir === undefined) throw new Error("the feature in scope holds no directory");
  return basename(dir);
}

/**
 * F158-FR-004 to F158-FR-007 (T018) — derive the contract natively, then
 * delegate the judgment batches to the named harness until the draft is
 * completed. The derivation prints its own line through `written`; each
 * delegated batch prints the `[SPECSTRIDE-JUDGMENT]` line; a refusal prints
 * its message on standard error and ends the verb with exit 2. No
 * `--comment-selects` is ever passed: the comment narrows nothing.
 */
export async function deriveAndJudge(
  deps: OrchestrateDeps,
  args: Extract<OrchestrateArgs, { feature: string }>,
  repo: string,
): Promise<number> {
  const slug = slugOf(repo, args.feature);
  const pipelineId = contractId(
    repo,
    (
      resolveFeatures(repo, [args.feature]) as {
        featureDirs: readonly string[];
      }
    ).featureDirs,
  );
  const output = physicalPathOfLogicalName(repo, contractStateName(pipelineId));
  const learningMode = String(
    settingOf(configurationInput(repo), "learning.mode", "merged").value ?? "off",
  );
  const loop = loopConfigurationOf(configurationInput(repo));
  const rejections = rejectionsConfigurationOf(configurationInput(repo));

  const deriveArgs: DeriveArgs = {
    repo,
    feature: [args.feature],
    output,
    learningMode,
    loopTaskGroups: loop.taskGroupsAreSliced,
    feedbackOracle: rejections.switches["loop.feedback.oracle"].on,
    launchSliceCheck: rejections.switches["launch.sliceCheck"].on,
    ...(args.comment === undefined ? {} : { comment: args.comment }),
  };
  const learning = buildLearningPort({ root: repo, slug, learningMode });
  const derived = derive(deriveArgs, learning);
  const deriveExit = written(deps.io, derived, derived.exitCode);
  if (deriveExit !== 0) return deriveExit;
  const draft: LaunchContractDraft = derived.draft as LaunchContractDraft;

  const harnessName = harnessNameFrom({
    userConfiguration: (() => {
      const { value } = settingOf(configurationInput(repo), "derive.judgment.harness", "user");
      return typeof value === "string" && value !== "" ? value : undefined;
    })(),
    environment: process.env.SPECSTRIDE_HARNESS,
    flag: args.harness,
  });
  const port = buildHarnessRegistryPort({
    profile: loop.profile,
    pass: (request: unknown) => {
      const injected = deps.harnessPass;
      if (injected !== undefined) return injected(request);
      return dshOneShotCompletion(request as Parameters<typeof dshOneShotCompletion>[0], "");
    },
    termsGate: deps.termsGate,
  });

  let working = draft;
  for (;;) {
    const step = await delegateTheNextBatch(deriveArgs, working, port, harnessName);
    if (!step.ok) {
      deps.io.err(`${step.refusal.message}\n`);
      return step.refusal.exit;
    }
    if (step.line !== "") deps.io.out(`${step.line}\n`);
    working = step.draft;
    if (step.completed) return 0;
  }
}

/**
 * F158-FR-008 to F158-FR-010 (T019) — validate the contract strictly, then
 * (unless `--dry-run`) promote it, then render the launcher into the state
 * of the repository. Three library calls; each prints what it already
 * prints, and the verb adds no line of its own. The first non-zero exit
 * (20 invalid, 23 stale or changed prefix) ends the verb with it.
 */
export function validatePromoteRender(
  deps: OrchestrateDeps,
  args: Extract<OrchestrateArgs, { feature: string }>,
  repo: string,
): number {
  const slug = slugOf(repo, args.feature);
  const pipelineId = contractId(
    repo,
    (
      resolveFeatures(repo, [args.feature]) as {
        featureDirs: readonly string[];
      }
    ).featureDirs,
  );
  const file = physicalPathOfLogicalName(repo, contractStateName(pipelineId));
  const learningMode = String(
    settingOf(configurationInput(repo), "learning.mode", "merged").value ?? "off",
  );
  const learning = buildLearningPort({ root: repo, slug, learningMode });
  const maxRelaunches = numberSetting(repo, "supervise.maxRelaunches");
  const wallClockSec = numberSetting(repo, "supervise.wallClockSec");
  const ceilings =
    maxRelaunches === undefined && wallClockSec === undefined
      ? undefined
      : { maxRelaunches: maxRelaunches ?? 5, wallClockSec: wallClockSec ?? 86_400 };

  const validated = validateContract(
    {
      file,
      root: repo,
      json: args.json,
      allowDraft: true,
      ...(ceilings === undefined ? {} : { ceilings }),
    },
    learning,
  );
  const validatedExit = written(deps.io, validated, validated.exitCode);
  if (validatedExit !== 0) return validatedExit;
  if (args.dryRun) return 0; // `--dry-run` wins: nothing is promoted or rendered.

  const promoted = validateContract(
    {
      file,
      root: repo,
      json: args.json,
      promote: true,
      ...(ceilings === undefined ? {} : { ceilings }),
    },
    learning,
  );
  const promotedExit = written(deps.io, promoted, promoted.exitCode);
  if (promotedExit !== 0) return promotedExit;

  const rendered = renderContract(
    { file, output: launcherPathUnderState(repo, pipelineId), root: repo, json: args.json },
    learning,
  );
  return written(deps.io, rendered, rendered.exitCode);
}

/* ------------------------------------------------------------------ *
 * Phase 3 — it launches (US3).
 * ------------------------------------------------------------------ */

/**
 * F158-FR-011, F158-FR-012 (T023) — launch through the seam of
 * `launchCommand`: the pipeline this verb rendered is the pipeline named on
 * the deps seam, never the newest one under the state. The six checks of
 * §R.5 are `launchCommand`'s own; the verb restates none of them and hands
 * over the injected context and handshake of the tests unchanged. The
 * printed lines of the launch flow through the io of the verb.
 */
export async function launchStep(
  deps: OrchestrateDeps,
  args: Extract<OrchestrateArgs, { feature: string }>,
  repo: string,
): Promise<LaunchCommandResult> {
  const pipelineId = contractId(
    repo,
    (
      resolveFeatures(repo, [args.feature]) as {
        featureDirs: readonly string[];
      }
    ).featureDirs,
  );
  const argv = [
    ...(args.comment === undefined ? [] : ["--comment", args.comment]),
    ...(args.json ? ["--json"] : []),
    ...(args.dryRun ? ["--mode", "dry-run"] : []),
  ];
  const launchDeps: LaunchCommandDeps = {
    print: (line) => deps.io.out(`${line}\n`),
    controlRoot: deps.controlRoot,
    workspaceRealPath: repo,
    pipelineId,
    ...(deps.handshake === undefined
      ? {}
      : {
          handshake: deps.handshake as LaunchCommandDeps["handshake"],
        }),
    ...(deps.launchCheckContext === undefined
      ? {}
      : {
          launchCheckContext: deps.launchCheckContext as LaunchCommandDeps["launchCheckContext"],
        }),
  };
  const launched = await launchCommand(argv, launchDeps);
  // The lines the launch returns (the handshake's line among them) flow
  // through the io of the verb; `launchCommand` prints its refusals itself.
  for (const line of launched.lines) deps.io.out(`${line}\n`);
  return launched;
}

/* ------------------------------------------------------------------ *
 * Phase 4 — it supervises to the digest (US4).
 * ------------------------------------------------------------------ */

/** The wait the supervision runs when the tests inject none: `runWait`. */
const defaultWait: OrchestrateWait = (argv, options) => runWait(argv, options);

/**
 * The exit code of a digest line (F158-FR-014): the row of `EXIT_MAP` the
 * digest's `state=…` field names, and 1 where the field names nothing the
 * map holds.
 */
function exitForDigest(digest: string): number {
  const match = /(?:^|\s)state=(\S+)/.exec(digest);
  const state = match?.[1];
  return state === undefined ? 1 : (EXIT_MAP[state] ?? 1);
}

/**
 * F158-FR-013, F158-FR-014 (T031) — supervise in the foreground until the
 * digest. The loop calls the injected `wait` seam (`runWait` by default) with
 * `--until-change` and the cursor token of the run before, and prints
 * nothing itself: every status line is the wait handler's own, one per
 * change. After each return it reads
 * `digestLineOfThePipeline({ controlRoot, workspaceRealPath })`; the first
 * non-null digest is printed once, verbatim, and the step ends with
 * `EXIT_MAP[state]` of the digest. A valid `supervise.wallClockSec` bounds
 * the wall clock: past the deadline one last digest is taken (printed when
 * it exists), and with none the step ends `supervision-expired` without
 * printing anything of its own. The first SIGINT prints the refusal line of
 * annex G on standard error and ends the step with 130; the listener is
 * removed on every exit path.
 */
export async function superviseStep(step: {
  readonly io: RouteIo;
  readonly controlRoot: string;
  /** The real path of the working tree: the workspace of the control plane. */
  readonly repo: string;
  readonly wait: OrchestrateWait;
  readonly sleep?: ((ms: number) => Promise<void>) | undefined;
}): Promise<number> {
  const place = { controlRoot: step.controlRoot, workspaceRealPath: step.repo };
  // The poll interval of the wait handler: a valid positive `wait.pollSec`
  // only; anything else is omitted so the handler reads its own default.
  const pollSec = numberSetting(step.repo, "wait.pollSec");
  const config: Readonly<Record<string, unknown>> | undefined =
    pollSec !== undefined && pollSec > 0 ? { "wait.pollSec": pollSec } : undefined;
  const optionsOf = (): WaitOptions => ({
    project: project as WaitOptions["project"],
    renderLine: renderLine as unknown as WaitOptions["renderLine"],
    place,
    now: (): string => new Date().toISOString(),
    clock: (): number => Date.now(),
    write: (line): void => step.io.out(line),
    writeError: (line): void => step.io.err(line),
    ...(config === undefined ? {} : { config }),
    ...(step.sleep === undefined
      ? {}
      : { sleep: (millis: number): void => void step.sleep?.(millis) }),
  });
  // The wall clock: a valid positive `supervise.wallClockSec` bounds the
  // loop; anything else runs without a deadline.
  const wallClockSec = numberSetting(step.repo, "supervise.wallClockSec");
  const deadline =
    wallClockSec !== undefined && wallClockSec > 0 ? Date.now() + wallClockSec * 1000 : undefined;

  let interrupted = false;
  const onInterrupt = (): void => {
    if (interrupted) return;
    interrupted = true;
    step.io.err("[SPECSTRIDE-REFUSE] action=supervise reason=interrupted\n");
  };
  process.on("SIGINT", onInterrupt);
  try {
    let token = "";
    for (;;) {
      if (interrupted) return EXIT_MAP.interrupted!;
      // The first call carries no `--cursor` (the empty token is the
      // baseline: `runWait` takes the signature at the call); from then on
      // the token the last run ended on is handed back.
      const run = step.wait(
        token === "" ? ["--until-change"] : ["--until-change", "--cursor", token],
        optionsOf(),
      );
      const next = (run as WaitRunLike | undefined)?.token;
      if (typeof next === "string" && next !== "") token = next;
      if (interrupted) return EXIT_MAP.interrupted!;
      const digest = digestLineOfThePipeline(place);
      if (digest !== null) {
        step.io.out(`${digest}\n`);
        return exitForDigest(digest);
      }
      if (deadline !== undefined && Date.now() >= deadline) {
        // One last read: a digest that exists now still ends the step with
        // its own state. Without one, `supervision-expired` stands alone —
        // the absence of the digest is the message.
        const last = digestLineOfThePipeline(place);
        if (last !== null) {
          step.io.out(`${last}\n`);
          return exitForDigest(last);
        }
        return EXIT_MAP["supervision-expired"]!;
      }
      if (step.sleep !== undefined) await step.sleep(0);
    }
  } finally {
    process.removeListener("SIGINT", onInterrupt);
  }
}
