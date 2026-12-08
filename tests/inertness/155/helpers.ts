/**
 * The stub-engine harness of spec 155's inertness, seam and governance tests
 * (`tests/inertness/155/`, `packages/cli/test/engine/seams-155.test.ts`),
 * modelled on `tests/inertness/154/helpers.ts`. It copies one fixture of
 * `tests/fixtures/155/<name>/` into a working directory of its own (the
 * feature `001-one`), puts the stub `claude` on `PATH`, writes the fixture's
 * stub configuration as the user configuration file, and runs the engine.
 *
 * The stub proposer works on the phase its prompt names (the evidence path
 * `GATE<N>-EVIDENCE.md`): it records the phase in `.stub/phase` and its pass
 * of that phase in `.stub/pass` (the fake gates of the fixtures read both),
 * writes the evidence and the checkpoint, and
 * ticks the tasks of that phase only. The stub critic approves with the nonce
 * its prompt minted. No paid or external model API is called.
 */
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, relative } from "node:path";
import { tmpdir } from "node:os";
import process from "node:process";

import { workspaceIdOfWorkspace } from "../../../packages/cli/src/engine/workspace-control-root.ts";
import { runFeature } from "../../../packages/cli/src/engine/run-feature.ts";

/** The fixtures directory of spec 155. */
export const FIXTURES_155 = join(import.meta.dirname, "../../fixtures/155");

/** The 13 switch keys of spec 155 (rows 154 to 166 of the parity profile). */
export const SWITCH_KEYS_155 = Object.freeze([
  "loop.rejections.reportRows",
  "budget.lever.bound",
  "loop.digest.markerNotOk",
  "loop.digest.marks",
  "loop.stop.frozenSignature",
  "loop.diagnostician.signatureSource",
  "loop.diagnostician.idsOnly",
  "loop.diagnostician.cap",
  "loop.feedback.handoffOutput",
  "loop.feedback.groundingDocs",
  "loop.feedback.oracle",
  "launch.sliceCheck",
  "commitGate.fixtureExemption",
] as const);

/** The stub `claude` executable: the proposer works on its phase, the critic approves. */
function stubClaude(): string {
  return `#!/usr/bin/env node
const fs = require("node:fs"), path = require("node:path");
const argv = process.argv.slice(2);
const prompt = fs.readFileSync(0, "utf8");
const session = argv[argv.indexOf("--session-id") + 1];
// The role is read from the prompt's opening line first (the as-is prompts of
// the \`parity\` profile open with it: an ACCELERATOR prompt quotes the
// diagnostician's hint, and the DIAGNOSTICIAN runs with \`--max-turns\`), then
// as the stub of feature 154 reads it.
const opening = /^You are the (PROPOSER|ACCELERATOR|CRITIC|DIAGNOSTICIAN)\\b/.exec(prompt);
const role = opening !== null
  ? (opening[1] === "DIAGNOSTICIAN" ? "diagnostician" : opening[1] === "CRITIC" ? "critic" : "proposer")
  : prompt.includes("Diagnostician")
    ? "diagnostician"
    : (argv.includes("--max-turns") ? "critic" : "proposer");
const critic = role === "critic";
const log = path.join(process.env.HOME, "prompts.jsonl");
fs.appendFileSync(log, JSON.stringify({ role, prompt, session }) + "\\n");
console.log(JSON.stringify({ type: "system", subtype: "init", tools: critic ? [] : ["Read"], session_id: session }));
if (role === "diagnostician") {
  console.log(JSON.stringify({ type: "result", result: "CASE: GROUNDING\\nName the failing test of the phase." }));
} else if (critic) {
  const nonce = /VERDICT ([0-9a-f]+): APPROVED/.exec(prompt)[1];
  console.log(JSON.stringify({ type: "result", result: "Judged.\\nVERDICT " + nonce + ": APPROVED" }));
} else {
  // The evidence path: the proposer's "Write your evidence to …", the
  // accelerated prompt of feature 154's stub ("write …:"), or the as-is
  // ACCELERATOR prompt of the \`parity\` profile ("Produce the new …").
  const evidence = (
    /Write your evidence to (\\.specstride\\S+?) \\(/i.exec(prompt) ??
    /write (\\.specstride\\S+?):/i.exec(prompt) ??
    /Produce the new (\\.specstride\\S+?GATE\\d+-EVIDENCE\\.md)/.exec(prompt)
  )[1];
  const phase = Number(/GATE(\\d+)-EVIDENCE/.exec(evidence)[1]);
  fs.mkdirSync(".stub", { recursive: true });
  fs.writeFileSync(".stub/phase", String(phase) + "\\n");
  // The passes of the phase, counted OUTSIDE the tree (the engine may reset
  // the tree after a rejection) and written into it for the fake gates.
  const counter = path.join(process.env.HOME, "stub-passes-" + phase + ".txt");
  const pass = (fs.existsSync(counter) ? Number(fs.readFileSync(counter, "utf8")) : 0) + 1;
  fs.writeFileSync(counter, String(pass));
  fs.writeFileSync(".stub/pass", String(pass) + "\\n");
  fs.mkdirSync(path.dirname(evidence), { recursive: true });
  fs.writeFileSync(evidence, "Phase " + phase + " done\\n");
  const tasksPath = "specs/001-one/tasks.md";
  const lines = fs.readFileSync(tasksPath, "utf8").split("\\n");
  let inPhase = false;
  const ids = [];
  const out = lines.map((line) => {
    const heading = /^## Phase (\\d+)/.exec(line);
    if (heading) inPhase = Number(heading[1]) === phase;
    if (inPhase && /^- \\[ \\] (T\\d+)/.test(line)) {
      ids.push(/^- \\[ \\] (T\\d+)/.exec(line)[1]);
      return line.replace("- [ ]", "- [x]");
    }
    return line;
  });
  fs.mkdirSync(".specstride/features/001-one/outbox", { recursive: true });
  fs.writeFileSync(
    ".specstride/features/001-one/outbox/u1.checkpoint.json",
    JSON.stringify({ schema: "specstride.checkpoint/1", tasks: ids }),
  );
  fs.writeFileSync(tasksPath, out.join("\\n"));
  console.log(JSON.stringify({ type: "result", result: "ok" }));
}
`;
}

/** The stub configuration of a fixture (`stub.json`). */
type StubConfiguration = {
  readonly gate: { readonly files: readonly string[]; readonly test: string };
};

/** One event of a run's `events.jsonl`. */
export type RunEvent = { type: string; at?: string; data: Record<string, unknown> };

export type Fixture155 = {
  readonly root: string;
  readonly work: string;
  readonly home: string;
  readonly control: string;
  /** Run the engine once; `seams` is the second argument of `runFeature`, where given. */
  readonly run: (seams?: Parameters<typeof runFeature>[1]) => Promise<number>;
  /** The raw `events.jsonl` files of the run, by path relative to `HOME`, sorted. */
  readonly eventFiles: () => readonly { readonly path: string; readonly text: string }[];
  readonly events: () => readonly RunEvent[];
  /** The records the run wrote under the feature's control directory, by relative path, sorted. */
  readonly records: () => readonly { readonly path: string; readonly text: string }[];
  /**
   * Every file the run could have written, by path relative to the fixture's
   * root: the private `HOME` (control plane, user state) and the working
   * tree's `.specstride/` (evidence, gates, launch records).
   */
  readonly files: () => readonly { readonly path: string; readonly text: string }[];
  /** The stub's own trace of the calls it answered, in call order. */
  readonly prompts: () => readonly { role: string; prompt: string; session: string }[];
  /** The commits of the working tree, oldest first (`git log --format=%s`). */
  readonly commits: () => readonly string[];
  readonly restore: () => void;
};

/** Every file under a directory, relative to `base`, sorted. */
function filesUnder(dir: string, base: string): readonly string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  const walk = (at: string): void => {
    for (const entry of readdirSync(at, { withFileTypes: true }).sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
    )) {
      const path = join(at, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) out.push(relative(base, path));
    }
  };
  walk(dir);
  return out;
}

/** The user configuration file of a fixture, as YAML (one quoted dotted key per line). */
function userConfigurationOf(config: Record<string, unknown>, extra: Record<string, unknown>): string {
  const lines = ["schema: 1"];
  for (const [key, value] of Object.entries({ ...config, ...extra })) {
    if (key === "schema") continue;
    lines.push(key === "profile" ? `profile: ${String(value)}` : `"${key}": ${JSON.stringify(value)}`);
  }
  return `${lines.join("\n")}\n`;
}

/**
 * One fixture of spec 155 in a working directory of its own. `everySwitchOn`
 * asks every switch of spec 155 on in the user configuration; `profile` sets
 * `SPECSTRIDE_PROFILE` for the run.
 */
export function fixture155(
  name: string,
  options: { readonly everySwitchOn?: boolean; readonly profile?: "parity" } = {},
): Fixture155 {
  const source = join(FIXTURES_155, name);
  const stub = JSON.parse(readFileSync(join(source, "stub.json"), "utf8")) as StubConfiguration;
  const config = JSON.parse(readFileSync(join(source, "config.json"), "utf8")) as Record<
    string,
    unknown
  >;
  const root = mkdtempSync(join(tmpdir(), "specstride-inert-155-"));
  const bin = join(root, "bin");
  const home = join(root, "home");
  const work = join(root, "work");
  mkdirSync(bin);
  mkdirSync(home);
  mkdirSync(join(work, "specs", "001-one"), { recursive: true });
  writeFileSync(join(bin, "claude"), stubClaude());
  chmodSync(join(bin, "claude"), 0o755);
  copyFileSync(join(source, "tasks.md"), join(work, "specs", "001-one", "tasks.md"));
  for (const file of stub.gate.files) copyFileSync(join(source, file), join(work, file));
  writeFileSync(
    join(work, "package.json"),
    JSON.stringify({ name: "fixture-155", private: true, scripts: { test: stub.gate.test } }),
  );
  // The stub's own bookkeeping (`.stub/phase`, `.stub/pass`) is read by the
  // fake gates and is no change of the phase: it is ignored, so it never
  // reaches the critic's view of the change.
  writeFileSync(join(work, ".gitignore"), ".stub/\n");
  mkdirSync(join(home, ".config", "specstride"), { recursive: true });
  writeFileSync(
    join(home, ".config", "specstride", "config.yaml"),
    userConfigurationOf(
      config,
      options.everySwitchOn === true
        ? Object.fromEntries(SWITCH_KEYS_155.map((key) => [key, true]))
        : {},
    ),
  );
  for (const argv of [
    ["init", "-q"],
    ["config", "user.email", "t@t"],
    ["config", "user.name", "t"],
    ["add", "-A"],
    ["commit", "-qm", "init"],
  ]) {
    spawnSync("git", ["-C", work, ...argv]);
  }
  const before = {
    HOME: process.env.HOME,
    PATH: process.env.PATH,
    PROFILE: process.env.SPECSTRIDE_PROFILE,
    FEATURE: process.env.SPECSTRIDE_FEATURE,
    PROPOSER: process.env.SPECSTRIDE_PROPOSER,
    CRITIC: process.env.SPECSTRIDE_CRITIC,
    PAUSE: process.env.SPECSTRIDE_PROPOSER_PAUSE_SEC,
    LIMITS: process.env.SPECSTRIDE_LIMITS,
    LAUNCH: process.env.SPECSTRIDE_LAUNCH_ID,
    DIAGNOSTICIAN: process.env.SPECSTRIDE_DIAGNOSTICIAN,
  };
  process.env.HOME = home;
  process.env.PATH = `${bin}:${before.PATH ?? ""}`;
  if (options.profile === undefined) delete process.env.SPECSTRIDE_PROFILE;
  else process.env.SPECSTRIDE_PROFILE = options.profile;
  delete process.env.SPECSTRIDE_FEATURE;
  delete process.env.SPECSTRIDE_LAUNCH_ID;
  delete process.env.SPECSTRIDE_DIAGNOSTICIAN;
  process.env.SPECSTRIDE_PROPOSER = "claude";
  process.env.SPECSTRIDE_CRITIC = "claude";
  process.env.SPECSTRIDE_PROPOSER_PAUSE_SEC = "0";
  process.env.SPECSTRIDE_LIMITS = "on";
  const control = join(home, ".specstride", "workspaces", workspaceIdOfWorkspace(work));
  // The plain run keeps its control plane under `HOME/.specstride`; under the
  // `parity` profile the engine lays the state out where the as-is engine did.
  const roots = [control, join(home, ".local", "state", "specstride", "workspaces", "001-one")];

  const eventFiles = (): { path: string; text: string }[] =>
    filesUnder(home, home)
      .filter((path) => path.endsWith("/events.jsonl"))
      .map((path) => ({ path, text: readFileSync(join(home, path), "utf8") }));

  const restore = (): void => {
    const put = (key: string, value: string | undefined): void => {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    };
    put("HOME", before.HOME);
    put("PATH", before.PATH);
    put("SPECSTRIDE_PROFILE", before.PROFILE);
    put("SPECSTRIDE_FEATURE", before.FEATURE);
    put("SPECSTRIDE_LAUNCH_ID", before.LAUNCH);
    put("SPECSTRIDE_PROPOSER", before.PROPOSER);
    put("SPECSTRIDE_CRITIC", before.CRITIC);
    put("SPECSTRIDE_PROPOSER_PAUSE_SEC", before.PAUSE);
    put("SPECSTRIDE_LIMITS", before.LIMITS);
    put("SPECSTRIDE_DIAGNOSTICIAN", before.DIAGNOSTICIAN);
    rmSync(root, { recursive: true, force: true });
  };

  return {
    root,
    work,
    home,
    control,
    run: (seams) =>
      seams === undefined
        ? runFeature({ argv: [], workdir: work })
        : runFeature({ argv: [], workdir: work }, seams),
    eventFiles,
    events: () =>
      eventFiles().flatMap(({ text }) =>
        text
          .split("\n")
          .filter((line) => line.trim() !== "")
          .map((line) => JSON.parse(line) as RunEvent),
      ),
    records: () =>
      roots.flatMap((base) =>
        filesUnder(join(base, "features", "001-one"), home)
          .filter((path) => statSync(join(home, path)).isFile())
          .map((path) => ({ path, text: readFileSync(join(home, path), "utf8") })),
      ),
    files: () =>
      [...filesUnder(home, root), ...filesUnder(join(work, ".specstride"), root)].map((path) => ({
        path,
        text: readFileSync(join(root, path), "utf8"),
      })),
    prompts: () => {
      const file = join(home, "prompts.jsonl");
      if (!existsSync(file)) return [];
      return readFileSync(file, "utf8")
        .split("\n")
        .filter((line) => line.trim() !== "")
        .map((line) => JSON.parse(line) as { role: string; prompt: string; session: string });
    },
    commits: () =>
      spawnSync("git", ["-C", work, "log", "--reverse", "--format=%s"], { encoding: "utf8" })
        .stdout.split("\n")
        .filter((line) => line !== ""),
    restore,
  };
}
