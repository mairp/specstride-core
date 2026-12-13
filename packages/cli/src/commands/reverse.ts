/**
 * T001 of feature 156 — the verb `reverse`, MOUNTED (F156-FR-001 to F156-FR-008).
 *
 * `@specstride/reverse` was complete and imported by nothing: the router
 * refused the verb as "not in this build" (the truthful refusal of commit
 * 87710574). This module is the composition the library left to the CLI, and
 * it owns no rule of the reverse run:
 *
 *  - it DISPATCHES the four verbs of F108-FR-012 (`plan`, `lint`, `guard`,
 *    `inventory`) to the owner of each, and the wrapper form (`reverse <SRC>`)
 *    to `runReverse`;
 *  - it RESOLVES what the library asks its caller for: the roots of the
 *    machine through the layout table (F156-FR-003), the root of the reverse
 *    package, the product's own entry (F156-FR-004) and the directory a
 *    relative path stands against;
 *  - it PRINTS (F156-FR-005): compatibility output is the library's own lines,
 *    byte for byte (the plan JSON, the dry-run block, the launching line, the
 *    guard's lines); default output is the one line or the failing items of
 *    F108-FR-034, through the library's `default-output` module and never
 *    restated here;
 *  - it runs lint mode, which `runReverse` only signals (F108-FR-002).
 *
 * What it adds of its own: the argument reader of `reverse plan` (the
 * requirement fixes the flags, F156-FR-002, and the library takes them parsed)
 * and the order of a foreground launch — the line first, then the engine
 * (F108-FR-007, F156-FR-006).
 *
 * The reach into `@specstride/reverse` is by RELATIVE path, the pattern of
 * `engine/handlers.ts` for `@specstride/view`: the package graph gives the CLI
 * "every package above" in prose and names no import of the reverse package,
 * and a relative import is what the import boundary's rule LR-1 leaves alone.
 * Every module of the reverse package loads lazily, inside the verb, so no
 * other command of the front door pays for it (F119-FR-015).
 */
import { existsSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, resolve as resolvePath } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { rootPathsOf } from "@specstride/contracts/ids/logical-names";
import type { RootPaths } from "@specstride/contracts/ids/logical-names";
import type { RouteIo } from "../router/route.ts";
import type { UsageMode } from "../router/usage.ts";
import { controlPlaneOf } from "../router/guards.ts";
import {
  controlRootOfWorkspace,
  workspaceIdOfWorkspace,
} from "../engine/workspace-control-root.ts";
import {
  ENGINE_ROOT_CONTROL_VAR,
  ENGINE_ROOT_ENTRY_VAR,
  ENGINE_ROOT_WORKSPACE_VAR,
} from "../runtime-root/engine-main.ts";
import { runLaunchHandshake } from "./launch-handshake.ts";
import {
  createSpawnDetachedStrategy,
  RUNTIME_LOG_LOGICAL_NAME,
} from "../../../runtime/src/detach/spawn-detached.ts";
import { mintLeaseToken } from "../../../runtime/src/procs/run-token.ts";
import type {
  InventoryCallRunner,
  InventoryCallRun,
} from "../../../reverse/src/plan/inventory-call.ts";
import type {
  CommentRecord,
  ForegroundRunner,
  LaunchSubmitter,
  WrapperResult,
} from "../../../reverse/src/wrapper/wrapper.ts";

/* ------------------------------------------------------------------------- *
 * What the command is given
 * ------------------------------------------------------------------------- */

/** The product's own entry: the executable and the arguments before the verb. */
export type ProductEntry = {
  readonly executable: string;
  readonly prefixArgs: readonly string[];
};

/** The seams of the command; every one has its default. */
export type ReverseCommandDeps = {
  readonly io: RouteIo;
  /** The physical working directory of the call. */
  readonly workdir: string;
  /** The output mode in force (F119-FR-029); `undefined` reads as `default`. */
  readonly mode?: UsageMode | undefined;
  /** The environment the settings are read from; `process.env` by default. */
  readonly env?: Readonly<Record<string, string | undefined>> | undefined;
  /** The home directory the roots resolve from; the platform's by default. */
  readonly home?: string | undefined;
  /** The product's own entry (F156-FR-004); the one of this build by default. */
  readonly entry?: ProductEntry | undefined;
  /** The runner of the inventory call; the library's own process by default. */
  readonly run?: InventoryCallRunner | undefined;
  /** The foreground engine start; the real one by default. */
  readonly foreground?: ForegroundRunner | undefined;
  /** The submitter of a detached run request (F108-FR-009). */
  readonly submit?: LaunchSubmitter | undefined;
};

/** The exit of a usage error (annex G §G.4). */
const USAGE_EXIT_CODE = 2 as const;

/** The exit of a refusal the library raised without a code of its own. */
const REFUSED_EXIT_CODE = 3 as const;

/** The prefix the library puts on the message of a refusal. */
const REFUSAL_PREFIX = "reverse: ";

/**
 * F156-FR-004 — the product's own entry: `bin/specstride` of THIS build, by
 * its absolute path, three directories up from this module — the executable
 * of the packed package (`dist/cli/specstride.mjs` → the package root), or
 * the one of the source checkout. The inventory call, the engine start and
 * the verification commands all re-enter the same build through it; a
 * `specstride` found on the search path is never used, because it may be
 * another product (the reference engine answers to the same name).
 */
export function entryOfThisBuild(): ProductEntry {
  return Object.freeze({
    executable: resolvePath(
      dirname(fileURLToPath(import.meta.url)),
      "..",
      "..",
      "bin",
      "specstride",
    ),
    prefixArgs: Object.freeze([]),
  });
}

/* ------------------------------------------------------------------------- *
 * `reverse plan <SRC>` — the arguments (F156-FR-002)
 * ------------------------------------------------------------------------- */

/** A usage error of `reverse plan`: exit 2 (annex G §G.4). */
export class PlanUsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PlanUsageError";
  }
}

/** The usage line `reverse plan` prints on a usage error. */
export const PLAN_USAGE =
  "usage: specstride reverse plan <SRC> [--name SLUG] [--out DIR] [--tasks done|open] " +
  "[--comment TEXT]";

/** The flags of `reverse plan` that take a value (F108-FR-013, F108-FR-010). */
const PLAN_FLAGS_WITH_A_VALUE: readonly string[] = Object.freeze([
  "--name",
  "--out",
  "--tasks",
  "--comment",
]);

/** The arguments of `reverse plan`, as the command line gave them. */
export type PlanArguments = {
  readonly src: string;
  readonly name: string | undefined;
  readonly out: string | undefined;
  readonly tasks: string | undefined;
  readonly comment: string | undefined;
};

/**
 * F156-FR-002 — read the arguments of `reverse plan`. The requirement fixes
 * the flags (F108-FR-013: the positional source, `--name`, `--out`;
 * F108-FR-011: `--tasks`; F108-FR-010: `--comment`) and the library takes them
 * parsed. The refusals are the ones the verbs of feature 140 give: a flag with
 * no value, an unknown flag, a second positional argument and a missing source
 * are usage errors (exit 2).
 */
export function parsePlanArguments(argv: readonly string[]): PlanArguments {
  let src: string | undefined;
  let name: string | undefined;
  let out: string | undefined;
  let tasks: string | undefined;
  let comment: string | undefined;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] as string;
    if (PLAN_FLAGS_WITH_A_VALUE.includes(argument)) {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new PlanUsageError(`argument ${argument}: expected one argument`);
      }
      index += 1;
      if (argument === "--name") name = value;
      else if (argument === "--out") out = value;
      else if (argument === "--tasks") tasks = value;
      else comment = value;
      continue;
    }
    if (argument.startsWith("-")) {
      throw new PlanUsageError(`unrecognized arguments: ${argument}`);
    }
    if (src !== undefined) {
      throw new PlanUsageError(`unrecognized arguments: ${argument}`);
    }
    src = argument;
  }
  if (src === undefined) {
    throw new PlanUsageError("the following arguments are required: src");
  }
  return Object.freeze({ src, name, out, tasks, comment });
}

/* ------------------------------------------------------------------------- *
 * The roots and the source (F156-FR-003)
 * ------------------------------------------------------------------------- */

/** The environment in force. */
function envOf(deps: {
  readonly env?: Readonly<Record<string, string | undefined>> | undefined;
}): Readonly<Record<string, string | undefined>> {
  return deps.env ?? process.env;
}

/** The profile in force, read from the environment as the front door reads it. */
function profileOf(deps: {
  readonly env?: Readonly<Record<string, string | undefined>> | undefined;
}): string | undefined {
  return envOf(deps)["SPECSTRIDE_PROFILE"];
}

/**
 * F156-FR-003 — the roots of the machine for one workspace, resolved the way
 * the engine resolves its own: `<workspace>` is the real path of the source,
 * `<control>` the control root the engine of that workspace writes and the
 * commands read, and `<workspace-part>` follows from the two. A path that
 * cannot be made physical keeps its absolute form, so that the library's own
 * refusal names what was asked for.
 */
export function rootsOfTheWorkspace(
  workspace: string,
  deps: {
    readonly env?: Readonly<Record<string, string | undefined>> | undefined;
    readonly home?: string | undefined;
  },
): RootPaths {
  const env = envOf(deps);
  const configHome = env["XDG_CONFIG_HOME"];
  const stateHome = env["XDG_STATE_HOME"];
  const cacheHome = env["XDG_CACHE_HOME"];
  return rootPathsOf({
    home: deps.home ?? homedir(),
    ...(configHome === undefined ? {} : { xdgConfigHome: configHome }),
    ...(stateHome === undefined ? {} : { xdgStateHome: stateHome }),
    ...(cacheHome === undefined ? {} : { xdgCacheHome: cacheHome }),
    workspaceRealPath: workspace,
    workspaceId: workspaceIdOfWorkspace(workspace),
    controlRoot: controlRootOfWorkspace(workspace),
    workerRoot: "",
  });
}

/** The real path of a source as the caller wrote it, or its absolute form. */
function realPathOrAbsolute(source: string, workdir: string): string {
  const absolute = isAbsolute(source) ? source : resolvePath(workdir, source);
  try {
    return realpathSync(absolute);
  } catch {
    return absolute;
  }
}

/** The words that name a verb of `reverse` (F108-FR-012). */
const VERB_WORDS: readonly string[] = Object.freeze(["plan", "lint", "guard", "inventory"]);

/** The flags of the wrapper and of the verbs that take a value. */
const FLAGS_WITH_A_VALUE: readonly string[] = Object.freeze([
  "--src",
  "--upto",
  "--lint",
  "--out",
  "--name",
  "--tasks",
  "--mode",
  "--comment",
  "--baseline",
  "--claims",
  "--exclude",
  "--md",
  "--proposer",
  "--critic",
  "--max-rejects",
  "--max-iter",
  "--proposer-timeout",
  "--proposer-timeout-phase",
  "--critic-timeout",
  "--start-phase",
  "--loki-url",
  "--otel-url",
  "--long-job-phase",
  "--long-job-cmd",
]);

/**
 * The source an argument list names, read WITHOUT judging it: `--src <DIR>`
 * where it is given (the wrapper's and the lint's spelling), else the first
 * positional argument that is not the verb word. `undefined` where neither is
 * there. The library judges the source; this only finds it, for the roots.
 */
export function sourceOf(argv: readonly string[]): string | undefined {
  let positional: string | undefined;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] as string;
    if (argument === "--src") return argv[index + 1];
    if (FLAGS_WITH_A_VALUE.includes(argument)) {
      index += 1;
      continue;
    }
    if (argument.startsWith("-")) continue;
    if (index === 0 && VERB_WORDS.includes(argument)) continue;
    if (positional === undefined) positional = argument;
  }
  return positional;
}

/* ------------------------------------------------------------------------- *
 * Printing
 * ------------------------------------------------------------------------- */

/** Write two streams of a verb of feature 140 as the verb produced them. */
function writeStreams(io: RouteIo, stdout: string, stderr: string): void {
  if (stdout !== "") io.out(stdout);
  if (stderr !== "") io.err(stderr);
}

/** Write lines, each with its line end, to one stream. */
function writeLines(io: RouteIo, lines: readonly string[], error: boolean): void {
  for (const line of lines) (error ? io.err : io.out)(`${line}\n`);
}

/** Whether default output is in force for the call (F156-FR-005). */
function defaultOutputInForce(deps: Pick<ReverseCommandDeps, "mode">): boolean {
  return deps.mode !== "compat";
}

/** A refusal as the library raised it: its message and its exit code. */
type Refusal = {
  readonly message: string;
  readonly exitCode: number;
};

/**
 * Print a refusal the way the front door prints one (F156-FR-005): the
 * library's message on standard error in both modes; in default output also
 * the failing item with its fix on standard output, through the library's own
 * `default-output` module (F108-FR-034).
 */
async function refuse(
  deps: ReverseCommandDeps,
  command: string,
  refusal: Refusal,
): Promise<number> {
  const output = await import("../../../reverse/src/wrapper/default-output.ts");
  deps.io.err(`${REFUSAL_PREFIX}${refusal.message}\n`);
  if (defaultOutputInForce(deps)) {
    const printed = output.defaultOutputOf({
      command,
      failingItems: [
        output.refusalFailingItem(refusal.message, output.fixOfARefusal(refusal.message)),
      ],
      outputCompat: false,
      profile: profileOf(deps),
    });
    writeLines(deps.io, printed.lines, false);
  }
  return refusal.exitCode;
}

/** The refusal a thrown error carries, or `undefined` for an error nothing here owns. */
async function refusalOf(error: unknown): Promise<Refusal | undefined> {
  const { ReverseError } = await import("../../../reverse/src/plan/output.ts");
  const { InventoryError } = await import("../../../reverse/src/plan/inventory-call.ts");
  if (error instanceof ReverseError || error instanceof InventoryError) {
    return Object.freeze({
      message: error.message,
      exitCode: (error as { exitCode?: number }).exitCode ?? REFUSED_EXIT_CODE,
    });
  }
  return undefined;
}

/* ------------------------------------------------------------------------- *
 * The command
 * ------------------------------------------------------------------------- */

/**
 * F156-FR-001 — the verb `reverse` on the arguments after it. A verb is
 * recognised only as the first argument (F108-FR-012); anything else is the
 * wrapper form.
 */
export async function reverseCommand(
  argv: readonly string[],
  deps: ReverseCommandDeps,
): Promise<number> {
  const { verbOf } = await import("../../../reverse/src/plan/plan.ts");
  const verb = verbOf(argv);
  const rest = argv.slice(1);
  if (verb === "plan") return planVerb(rest, deps);
  if (verb === "inventory") return inventoryVerb(rest, deps);
  if (verb === "lint") return lintVerb(rest, deps);
  if (verb === "guard") return guardVerb(rest, deps);
  return wrapperForm(argv, deps);
}

/** The package root of `@specstride/reverse`, computed by the package itself. */
async function packageRootOfReverse(): Promise<string> {
  const shipped = await import("../../../reverse/src/lint/shipped.ts");
  return shipped.productRoot();
}

/** The entry in force: the one given, else the one of this build. */
function entryOf(deps: ReverseCommandDeps): ProductEntry {
  return deps.entry ?? entryOfThisBuild();
}

/* --------------------------------- plan ---------------------------------- */

/** `reverse plan <SRC>` (F108-FR-012 to F108-FR-015; F156-FR-002). */
async function planVerb(argv: readonly string[], deps: ReverseCommandDeps): Promise<number> {
  let parsed: PlanArguments;
  try {
    parsed = parsePlanArguments(argv);
  } catch (error) {
    if (!(error instanceof PlanUsageError)) throw error;
    deps.io.err(`${PLAN_USAGE}\nspecstride reverse plan: error: ${error.message}\n`);
    return USAGE_EXIT_CODE;
  }
  // F108-FR-010 — a comment selects only among the options a comment may
  // select (here: the tasks mode), and an explicit flag wins over its prose.
  const wrapper = await import("../../../reverse/src/wrapper/wrapper.ts");
  const effective = wrapper.applyComment({
    src: parsed.src,
    name: parsed.name,
    out: parsed.out,
    tasks: parsed.tasks,
    comment: parsed.comment,
    mode: undefined,
    dryRun: false,
    detach: false,
    help: false,
    lint: undefined,
    upto: undefined,
    json: false,
    passThrough: Object.freeze([]),
  });
  const output = await import("../../../reverse/src/wrapper/default-output.ts");
  try {
    const { plan } = await import("../../../reverse/src/plan/plan.ts");
    const { realSource } = await import("../../../reverse/src/plan/output.ts");
    const src = realSource(parsed.src);
    const entry = entryOf(deps);
    const result = plan({
      src,
      name: effective.name,
      out: effective.out,
      tasks: effective.tasks,
      cwd: deps.workdir,
      roots: rootsOfTheWorkspace(src, deps),
      packageRoot: await packageRootOfReverse(),
      env: envOf(deps),
      executable: entry.executable,
      prefixArgs: entry.prefixArgs,
      ...(deps.run === undefined ? {} : { run: deps.run }),
    });
    if (!defaultOutputInForce(deps)) {
      deps.io.out(`${result.json}\n`);
      return result.exitCode;
    }
    const printed = output.defaultOutputOf({
      command: "reverse plan",
      successLine: output.planSuccessLine(result.output),
      outputCompat: false,
      profile: profileOf(deps),
    });
    writeLines(deps.io, printed.lines, false);
    return result.exitCode;
  } catch (error) {
    const refusal = await refusalOf(error);
    if (refusal === undefined) throw error;
    return refuse(deps, "reverse plan", refusal);
  }
}

/* ------------------------------- inventory ------------------------------- */

/**
 * `reverse inventory <SRC> --out PATH` (F140-FR-001, F140-FR-015). The verb's
 * output is its own in both modes: the absolute path of the file it wrote, or
 * its usage line and its `reverse-inventory: <message>` refusal.
 */
async function inventoryVerb(argv: readonly string[], deps: ReverseCommandDeps): Promise<number> {
  const { runInventory } = await import("../../../reverse/src/inventory/cli.ts");
  const result = runInventory(argv, { environ: envOf(deps), cwd: deps.workdir });
  writeStreams(deps.io, result.stdout, result.stderr);
  return result.exit;
}

/* --------------------------------- lint ---------------------------------- */

/**
 * `reverse lint <FEATURE_DIR>` (F140-FR-001 to F140-FR-003). Its lines are
 * the as-is ones and are outside the cap of F108-FR-034: the verb runs as a
 * verification command inside the engine.
 */
async function lintVerb(argv: readonly string[], deps: ReverseCommandDeps): Promise<number> {
  const { runLint } = await import("../../../reverse/src/lint/lint.ts");
  const result = runLint(argv);
  writeStreams(deps.io, result.stdout, result.stderr);
  return result.exit;
}

/* --------------------------------- guard --------------------------------- */

/**
 * F156-FR-005 — the slug a guard's default output names a state by: the
 * directory of its baseline, which is the location of
 * `reverse:<slug>:inventory`; where the baseline lies elsewhere, the output
 * directory of the run (`specs/<NNN>-as-is-<slug>`).
 */
async function slugOfTheGuard(input: {
  readonly baseline: string;
  readonly out: string;
}): Promise<string> {
  const { slugify } = await import("../../../reverse/src/plan/output.ts");
  if (basename(dirname(dirname(input.baseline))) === "reverse") {
    return basename(dirname(input.baseline));
  }
  const named = /^\d+-as-is-(.+)$/.exec(basename(input.out));
  return named === null ? slugify(basename(input.out)) : (named[1] as string);
}

/** `reverse guard <SRC> --baseline PATH --out DIR` (F108-FR-027 to F108-FR-031). */
async function guardVerb(argv: readonly string[], deps: ReverseCommandDeps): Promise<number> {
  const { runGuard } = await import("../../../reverse/src/guard/guard.ts");
  const source = sourceOf(argv);
  const roots =
    source === undefined
      ? undefined
      : rootsOfTheWorkspace(realPathOrAbsolute(source, deps.workdir), deps);
  const result = runGuard({ argv, ...(roots === undefined ? {} : { roots }) });
  if (!defaultOutputInForce(deps)) {
    writeStreams(deps.io, result.stdout, result.stderr);
    return result.exitCode;
  }
  if (result.stderr !== "") {
    // A refusal of the guard: its message, as the library wrote it.
    const message = result.stderr.startsWith(REFUSAL_PREFIX)
      ? result.stderr.slice(REFUSAL_PREFIX.length).replace(/\n$/, "")
      : result.stderr.replace(/\n$/, "");
    return refuse(deps, "reverse guard", { message, exitCode: result.exitCode });
  }
  const output = await import("../../../reverse/src/wrapper/default-output.ts");
  const printed = output.defaultOutputOf({
    command: "reverse guard",
    ...(result.exitCode === 0
      ? {
          successLine: output.guardSuccessLine(
            await slugOfTheGuard({
              baseline: result.arguments.baseline,
              out: result.arguments.out,
            }),
          ),
        }
      : { failingItems: output.guardFailingItems(result.problems) }),
    outputCompat: false,
    profile: profileOf(deps),
  });
  writeLines(deps.io, printed.lines, false);
  return result.exitCode;
}

/* ------------------------------ the wrapper ------------------------------ */

/** The environment allow-list for a detached engine runtime root (F156-FR-016). */
const DETACHED_ENGINE_ENV_ALLOW_LIST: readonly string[] = Object.freeze([
  "PATH",
  "HOME",
  "TMPDIR",
  "LANG",
  "LC_ALL",
  "XDG_CONFIG_HOME",
  "XDG_STATE_HOME",
  "XDG_CACHE_HOME",
  "SPECSTRIDE_ENGINE",
  ENGINE_ROOT_ENTRY_VAR,
  ENGINE_ROOT_CONTROL_VAR,
  ENGINE_ROOT_WORKSPACE_VAR,
  "SPECSTRIDE_STATE_DIR",
  "SPECSTRIDE_PROFILE",
  "SPECSTRIDE_PROPOSER",
  "SPECSTRIDE_CRITIC",
  "SPECSTRIDE_MODEL",
  "SPECSTRIDE_CRITIC_MODEL",
  "SPECSTRIDE_GIT_COMMITS",
  "SPECSTRIDE_PROPOSER_TIMEOUT_SEC",
  "SPECSTRIDE_CRITIC_TIMEOUT_SEC",
  "SPECSTRIDE_PROPOSER_MAX_ERRORS",
  "SPECSTRIDE_LIMITS",
  "SPECSTRIDE_CONFIG",
]);

/** The one-liner the detached node process executes to enter `runEngineRoot`. */
const ENGINE_ROOT_BOOTSTRAP =
  `import(process.env.${ENGINE_ROOT_ENTRY_VAR}).then((m)=>m.runEngineRoot())` +
  `.then((c)=>{process.exitCode=c;})` +
  `.catch((e)=>{process.stderr.write(String(e&&(e.stack||e))+"\\n");process.exitCode=70;});`;

/** The module URL of the detached engine root: the bundle when packed, source otherwise. */
function engineRootEntryUrl(): string {
  const here = fileURLToPath(import.meta.url);
  if (here.endsWith(".mjs")) return pathToFileURL(here).href;
  const source = fileURLToPath(new URL("../runtime-root/engine-main.ts", import.meta.url));
  return pathToFileURL(existsSync(source) ? source : here).href;
}

/**
 * F156-FR-016 — submit a run request of kind `engine` through the handshake of
 * feature 122: launch record (with the verbatim comment + hash), real
 * `spawn-detached` strategy pointing at `engine-main.ts`, bounded lease wait,
 * and the exit code of annex F §F.3.
 */
async function submitDetachedEngineRequest(input: {
  readonly request: Parameters<LaunchSubmitter>[0];
  readonly comment: CommentRecord | undefined;
  readonly src: string;
  readonly entry: ProductEntry;
  readonly deps: ReverseCommandDeps;
}): Promise<{ readonly exit: number; readonly outcome: string; readonly line: string }> {
  const env = envOf(input.deps);
  const controlRoot = controlPlaneOf(input.src, env["SPECSTRIDE_STATE_DIR"]).stateDir;
  const place = { controlRoot, workspaceRealPath: input.src };
  const launchId = `launch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const runId = `run-${launchId}`;
  const outcome = await runLaunchHandshake({
    place,
    slug: input.request.slug,
    launchId,
    runId,
    workspaceId: workspaceIdOfWorkspace(input.src),
    requestKind: "engine",
    request: {
      slug: input.request.slug,
      argv: [...input.request.argv],
      ...(input.comment === undefined
        ? {}
        : { comment: input.comment.comment, commentHash: input.comment.commentHash }),
    },
    engineExecutable: {
      node: process.execPath,
      cli: input.entry.executable,
    },
    strategy: createSpawnDetachedStrategy({
      place,
      launchId,
      runToken: mintLeaseToken(),
      cwd: input.src,
      environment: {
        ...env,
        SPECSTRIDE_GIT_COMMITS: "off",
        SPECSTRIDE_ENGINE: input.entry.executable,
        [ENGINE_ROOT_ENTRY_VAR]: engineRootEntryUrl(),
        [ENGINE_ROOT_CONTROL_VAR]: controlRoot,
        [ENGINE_ROOT_WORKSPACE_VAR]: input.src,
      },
    }),
    runtimeEntry: [process.execPath, "--input-type=module", "-e", ENGINE_ROOT_BOOTSTRAP],
    environmentAllowList: DETACHED_ENGINE_ENV_ALLOW_LIST,
    runtimeLogLogicalName: RUNTIME_LOG_LOGICAL_NAME,
    profile: profileOf(input.deps),
    print: (line: string): void => {
      input.deps.io.out(`${line}\n`);
    },
  });
  return { exit: outcome.exit, outcome: outcome.outcome, line: outcome.line };
}

/**
 * `reverse <SRC> …`, the wrapper form (F108-FR-001 to F108-FR-010), and the
 * lint mode it signals (F156-FR-007).
 */
async function wrapperForm(argv: readonly string[], deps: ReverseCommandDeps): Promise<number> {
  const wrapper = await import("../../../reverse/src/wrapper/wrapper.ts");
  const entry = entryOf(deps);
  // F156-FR-006 — the foreground start is HELD here: the wrapper builds the
  // one engine start and hands it to this runner, which prints the line first
  // and starts the engine afterwards (F108-FR-007).
  let held:
    | {
        readonly executable: string;
        readonly argv: readonly string[];
        readonly options: Parameters<ForegroundRunner>[2];
      }
    | undefined;
  // F156-FR-016 — a detached submission is HELD here so the async feature-122
  // handshake runs right after `runReverse` returns synchronously.
  let heldDetach:
    | {
        readonly request: Parameters<LaunchSubmitter>[0];
        readonly comment: CommentRecord | undefined;
      }
    | undefined;
  let result: WrapperResult;
  try {
    // The roots stand on the source where one is named, else on the directory
    // of the call (lint mode and a refused call name no source).
    const named = wrapper.parseReverse(argv).src ?? deps.workdir;
    result = wrapper.runReverse({
      argv,
      roots: rootsOfTheWorkspace(realPathOrAbsolute(named, deps.workdir), deps),
      packageRoot: await packageRootOfReverse(),
      cwd: deps.workdir,
      env: envOf(deps),
      executable: entry.executable,
      prefixArgs: entry.prefixArgs,
      ...(deps.run === undefined ? {} : { run: deps.run }),
      foreground:
        deps.foreground ??
        ((executable, engineArgv, options) => {
          held = { executable, argv: engineArgv, options };
          return { status: 0 };
        }),
      submit:
        deps.submit ??
        ((request, context) => {
          heldDetach = { request, comment: context.comment };
          return { outcome: "started" };
        }),
    });
  } catch (error) {
    const refusal = await refusalOf(error);
    if (refusal === undefined) throw error;
    return refuse(deps, "reverse", refusal);
  }

  // The arguments parsed, as the wrapper read them (they parse: the wrapper
  // returned a lint mode or a plan, both of which come after its own parse).
  const parsed = wrapper.parseReverse(argv);
  const output = await import("../../../reverse/src/wrapper/default-output.ts");

  // F108-FR-002 — lint mode runs the lint, calls no model and starts no run;
  // `--src`, `--upto` and `--json` are the lint's (F156-FR-007).
  if (result.lintMode) {
    return lintVerb(
      [
        parsed.lint as string,
        ...(parsed.src === undefined ? [] : ["--src", parsed.src]),
        ...(parsed.upto === undefined ? [] : ["--upto", parsed.upto]),
        ...(parsed.json ? ["--json"] : []),
      ],
      deps,
    );
  }

  // F156-FR-016 — detached run through the feature-122 handshake and the
  // engine runtime root. The handshake writes its own one line and decides the
  // exit code of annex F §F.3.
  if (heldDetach !== undefined && result.plan !== undefined) {
    if (!defaultOutputInForce(deps)) {
      writeLines(deps.io, result.stderr, true);
      writeLines(deps.io, result.stdout, false);
    }
    const submitted = await submitDetachedEngineRequest({
      request: heldDetach.request,
      comment: heldDetach.comment,
      src: result.plan.output.src,
      entry,
      deps,
    });
    if (defaultOutputInForce(deps) && submitted.outcome === "started") {
      const printed = output.defaultOutputOf({
        command: "reverse",
        successLine: output.launchSuccessLine(result.plan.output, true),
        outputCompat: false,
        profile: profileOf(deps),
      });
      writeLines(deps.io, printed.lines, false);
    }
    return submitted.exit;
  }

  if (!defaultOutputInForce(deps)) {
    // Compatibility output: the library's lines, byte for byte.
    writeLines(deps.io, result.stderr, true);
    writeLines(deps.io, result.stdout, false);
  } else if (result.plan === undefined) {
    // F108-FR-034 — a refusal before any plan: the failing item with its fix
    // on standard output, the library's message on standard error.
    for (const line of result.stderr) {
      if (!line.startsWith(REFUSAL_PREFIX)) continue;
      const message = line.slice(REFUSAL_PREFIX.length);
      const printed = output.defaultOutputOf({
        command: "reverse",
        failingItems: [output.refusalFailingItem(message, output.fixOfARefusal(message))],
        outputCompat: false,
        profile: profileOf(deps),
      });
      writeLines(deps.io, printed.lines, false);
    }
    writeLines(deps.io, result.stderr, true);
    // The help text is usage, not state: it prints in both modes.
    writeLines(deps.io, result.stdout, false);
  } else {
    // F108-FR-034 — the ONE line: a dry run, or a launch.
    const successLine = wrapper.applyComment(parsed).dryRun
      ? output.dryRunSuccessLine(result.plan.output)
      : output.launchSuccessLine(result.plan.output, result.submission !== undefined);
    const printed = output.defaultOutputOf({
      command: "reverse",
      successLine,
      outputCompat: false,
      profile: profileOf(deps),
    });
    writeLines(deps.io, printed.lines, false);
  }

  // F156-FR-006 — the line is out; now the engine starts, in the foreground,
  // and the wrapper exits with its code (F108-FR-009).
  if (held === undefined) return result.exitCode;
  const run = wrapper.spawnForeground(held.executable, held.argv, held.options);
  return run.status ?? REFUSED_EXIT_CODE;
}

/* ------------------------------------------------------------------------- *
 * For a test that starts no process
 * ------------------------------------------------------------------------- */

/**
 * The inventory call run in-process: what the product's own entry does for
 * `reverse inventory`, without a process. The argument list is the one the
 * plan builds (`reverse inventory <SRC> …`, after the entry's own prefix).
 */
export async function inProcessInventoryCall(): Promise<InventoryCallRunner> {
  const { runInventory } = await import("../../../reverse/src/inventory/cli.ts");
  return (_executable, argv, options): InventoryCallRun => {
    const at = argv.indexOf("inventory");
    const rest = argv.slice(at + 1);
    const result = runInventory(rest, { environ: options.env, cwd: options.cwd });
    return { status: result.exit, stdout: result.stdout, stderr: result.stderr };
  };
}
