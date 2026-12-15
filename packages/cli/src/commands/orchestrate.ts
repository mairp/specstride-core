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
import { join } from "node:path";

import { resolveFeatures } from "../../../pipeline/src/contract/inventory/features.ts";
import { workspaceLockState } from "../../../pipeline/src/launch-checks/lock-state.ts";
import type { RouteIo } from "../router/route.ts";
import type { UsageMode } from "../router/usage.ts";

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
  /** Phase 4 — the sleep of the supervision loop; absent reads the default. */
  readonly sleep?: ((ms: number) => Promise<void>) | undefined;
  /** Phase 4 — the wait call; absent reads `runWait` directly. */
  readonly wait?: unknown;
};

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
  // The steps of phases 2 to 4 (deriveAndJudge, validatePromoteRender,
  // launchStep, superviseStep) are called from here as their tasks write
  // them; until then the verb answers after the guards.
  return 0;
}
