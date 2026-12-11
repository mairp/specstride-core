/**
 * Test helpers for the gate-death tests of spec 155, phase 6 (T069, T075):
 * a workspace of the loop-speed fixture whose phase 1 gate runs DECLARED
 * commands, on the pattern of `loop-speed-declared-gate.test.ts` (which this
 * file does not edit): a `bin` directory beside the workspace holds the
 * command scripts, and the declared-commands document sits in the control
 * plane with toolchain discovery off.
 *
 * Three gate-death paths of the engine are reached with it:
 *  - a command FAILS (code 10): the notice carries the digest of the command;
 *  - the gate COULD NOT RUN (code 3): the notice carries F153-FR-016's
 *    placeholder, `SABOTAGE_PLAN` making the persisted plan unreadable;
 *  - the gate of an ACCELERATED attempt: a failing command whose TAP output
 *    names a task, so the diagnosis runs after attempt 1 and attempt 2 runs
 *    accelerated (F101-FR-024), and its gate dies too.
 *
 * No paid or external model API is called: the proposer and the critic are
 * the stub `claude` of the loop-speed helpers.
 */
import {
  chmodSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  existsSync,
} from "node:fs";
import { join } from "node:path";

import { workspaceIdOfWorkspace } from "../../src/engine/workspace-control-root.ts";
import { fixture, type Fixture, type Verdicts } from "./loop-speed-helpers.ts";

/** The control root the engine of this fixture's workspace writes. */
export function controlRootOf(work: string): string {
  return join(process.env.HOME ?? "", ".specstride", "workspaces", workspaceIdOfWorkspace(work));
}

/** The `bin` directory beside the workspace, where the command scripts live. */
export const binOf = (work: string): string => join(work, "..", "bin");

/**
 * A command that fails with exit 1 and prints a TAP stream whose `not ok`
 * lines name tests; `TITLE` is the id the diagnostician of the stub names
 * (`Name the missing test of T001.`), so the diagnosis of the stub matches
 * the failing line the notice carries.
 */
export const TAP_FAILER = `console.log("TAP version 13");
console.log("not ok 1 - T001 adds");
console.log("# fail 1");
process.exit(1);
`;

/** Writes its second argument, as-is, into the file its first argument names. */
export const ECHO_ARG = `const fs = require("node:fs");
const [out, text] = process.argv.slice(2);
fs.writeFileSync(out, text);
`;

/** The T225 sabotage, copied from the declared-gate test: the persisted plan is made unreadable, so the gate could not run. */
export const SABOTAGE_PLAN = `if (process.env.SPECSTRIDE_TEST_SABOTAGE_PLAN === "1") {
    const root = path.join(process.cwd(), "..");
    const wsDir = path.join(root, ".specstride", "workspaces");
    for (const ws of fs.readdirSync(wsDir)) {
      const runsDir = path.join(wsDir, ws, "features", "001-one", "runs");
      if (!fs.existsSync(runsDir)) continue;
      for (const run of fs.readdirSync(runsDir)) {
        const plan = path.join(runsDir, run, "verification", "verification-plan.json");
        if (fs.existsSync(plan)) fs.writeFileSync(plan, "{ this is not a plan");
      }
    }
  }`;

/** One declared command of the document, absolute and shell-free. */
export function declared(
  id: string,
  script: string,
  args: readonly string[],
  work: string,
): Record<string, unknown> {
  return {
    id,
    phase: 1,
    executable: "node",
    args: [join(binOf(work), script), ...args],
    cwd: work,
    timeoutSec: 30,
  };
}

export type GateDeathOptions = {
  readonly verdicts: Verdicts;
  /** The declared commands, built with the workspace path. */
  readonly commands: (work: string) => readonly Record<string, unknown>[];
  /** Extra environment set for the run, restored with the fixture. */
  readonly env?: Readonly<Record<string, string>>;
  /** Extra statements in the proposer branch of the stub `claude`. */
  readonly proposerExtra?: string;
  /** The profile of the run (`parity` for the as-is notices and prompts). */
  readonly profile?: "parity";
};

export type GateDeathFixture = {
  readonly work: string;
  readonly control: string;
  readonly inner: Fixture;
  /** Every event of the run's control plane, in write order. */
  readonly events: () => readonly { type: string; data: Record<string, unknown> }[];
  /** The notice of one attempt of phase 1, as written under `feedback/`. */
  readonly notice: (attempt: number) => string;
  /** The prompts the stub answered, in call order. */
  readonly prompts: () => readonly { role: string; prompt: string }[];
  /** The as-is gates file of the feedback, under `parity` ("" where absent). */
  readonly gatesFeedback: () => string;
  readonly restore: () => void;
};

/** The fixture: a workspace, the declared-commands document, the command scripts. */
export function gateDeathFixture(options: GateDeathOptions): GateDeathFixture {
  const inner = fixture({ verdicts: options.verdicts, proposerExtra: options.proposerExtra });
  const work = inner.dir;
  mkdirSync(binOf(work), { recursive: true });
  for (const [name, text] of [
    ["tap-fail.cjs", TAP_FAILER],
    ["echo-arg.cjs", ECHO_ARG],
  ] as const) {
    const path = join(binOf(work), name);
    writeFileSync(path, text);
    chmodSync(path, 0o755);
  }
  const control = controlRootOf(work);
  mkdirSync(join(control, "features", "001-one", "verification"), { recursive: true });
  writeFileSync(
    join(control, "features", "001-one", "verification", "verification-commands.json"),
    JSON.stringify({
      schema_version: "specstride.verification-commands/1",
      discovery: "none",
      commands: options.commands(work),
    }),
  );
  const heldEnv: Record<string, string | undefined> = {};
  const setEnv = (key: string, value: string | undefined): void => {
    heldEnv[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  };
  for (const [key, value] of Object.entries(options.env ?? {})) setEnv(key, value);
  setEnv("SPECSTRIDE_PROFILE", options.profile);
  return {
    work,
    control,
    inner,
    events: () => {
      const runs = join(control, "runs");
      const all: { type: string; data: Record<string, unknown> }[] = [];
      for (const name of existsSync(runs) ? readdirSync(runs).sort() : []) {
        for (const line of readFileSync(join(runs, name, "events.jsonl"), "utf8").split("\n")) {
          if (line.trim() === "") continue;
          all.push(JSON.parse(line) as { type: string; data: Record<string, unknown> });
        }
      }
      return all;
    },
    notice: (attempt: number) =>
      readFileSync(
        join(control, "features", "001-one", "feedback", `phase1.${String(attempt)}.md`),
        "utf8",
      ),
    prompts: () => {
      const file = join(work, "prompts.jsonl");
      return existsSync(file)
        ? readFileSync(file, "utf8")
            .split("\n")
            .filter((line) => line.trim() !== "")
            .map((line) => JSON.parse(line) as { role: string; prompt: string })
        : [];
    },
    gatesFeedback: () => {
      const file = join(work, ".specstride", "features", "001-one", "gates", "GATE1-FEEDBACK.md");
      return existsSync(file) ? readFileSync(file, "utf8") : "";
    },
    restore: () => {
      for (const [key, value] of Object.entries(heldEnv)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
      inner.restore();
    },
  };
}
