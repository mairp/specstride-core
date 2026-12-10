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
import { dirname, join, relative } from "node:path";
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
  if (process.env.STUB_DIAGNOSTICIAN_FAILS) {
    // Phase 13 of spec 155 (T143): the call of the diagnostician is MADE and
    // fails (the harness exits non-zero, no reply): the engine only warns.
    console.error("stub diagnostician: the call failed");
    process.exit(1);
  }
  console.log(JSON.stringify({ type: "result", result: "CASE: GROUNDING\\nName the failing test of the phase." }));
} else if (critic) {
  const nonce = /VERDICT ([0-9a-f]+): APPROVED/.exec(prompt)[1];
  if (process.env.STUB_CRITIC_VARIANT) {
    // Phase 18 of spec 155 (FX-155-QUOTA): the critic answers the first line
    // of its variant (the fixture's critic.variants): once answers a
    // quota line on its FIRST call of the run and the verdict after; always
    // answers the quota line on every call; unrecognised answers a line
    // that is neither on every call. Every call is logged with its session.
    const lines = JSON.parse(process.env.STUB_CRITIC_LINES);
    const count = path.join(process.env.HOME, "critic-calls.txt");
    const n = fs.existsSync(count) ? Number(fs.readFileSync(count, "utf8")) : 0;
    fs.writeFileSync(count, String(n + 1));
    const verdict = process.env.STUB_CRITIC_VARIANT === "once" && n > 0;
    console.log(JSON.stringify({ type: "result", result: verdict ? "Judged.\\nVERDICT " + nonce + ": APPROVED" : lines[0] }));
  } else if (process.env.STUB_CRITIC_REJECTS === "alternate-unmet") {
    // Phase 5 of spec 155 (T067): the critic REJECTS, and each call names
    // another task UNMET in the status-line form, so the signature of unmet
    // criteria changes from call to call and the diagnostician is due again.
    const ids = [...fs.readFileSync("specs/001-one/tasks.md", "utf8").matchAll(/^- \\[[ x]\\] (T\\d+)/gm)].map((m) => m[1]);
    const count = path.join(process.env.HOME, "critic-calls.txt");
    const n = fs.existsSync(count) ? Number(fs.readFileSync(count, "utf8")) : 0;
    fs.writeFileSync(count, String(n + 1));
    // The task named UNMET is one the phase has NOT diagnosed yet (the
    // markers of the control plane), so the signature of unmet criteria
    // differs from the diagnosed one and the diagnostician is due; where every
    // task was diagnosed, the calls alternate.
    let unmet = ids[n % ids.length];
    try {
      const cp = path.join(process.env.HOME, ".specstride", "workspaces");
      for (const ws of fs.readdirSync(cp)) {
        const file = path.join(cp, ws, "features", "001-one", "recovery", "phase1", "markers.json");
        if (!fs.existsSync(file)) continue;
        const diagnosed = String(JSON.parse(fs.readFileSync(file, "utf8")).diagnosed ?? "").split(",");
        unmet = ids.find((id) => !diagnosed.includes(id)) ?? unmet;
      }
    } catch {}
    const status = ids.map((id) => id + ": " + (id === unmet ? "UNMET" : "MET")).join("\\n");
    console.log(JSON.stringify({ type: "result", result: "Judged.\\n" + status + "\\nVERDICT " + nonce + ": REJECTED" }));
  } else {
    console.log(JSON.stringify({ type: "result", result: "Judged.\\nVERDICT " + nonce + ": APPROVED" }));
  }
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
  // Phase 13 of spec 155 (T136): the first pass PLANTS a registered secret
  // in the tree and every later pass removes it, so the approval commit of
  // attempt 1 is blocked and the retry commits (the scenario of the
  // commit-gate fixtures; the secret itself lives in the environment).
  if (process.env.STUB_PLANTS_SECRET) {
    if (pass === 1) fs.writeFileSync("creds.txt", process.env.STUB_PLANTS_SECRET + "\\n");
    else if (fs.existsSync("creds.txt")) fs.rmSync("creds.txt");
  }
  // Phase 15 of spec 155 (T158): the stub proposer EDITS each declared oracle
  // on its first pass (a line appended to the file) and delivers no evidence
  // on that pass, so a second pass of the same attempt starts — where the
  // pass-start source check reads the oracle file again.
  if (process.env.STUB_EDITS_ORACLE && pass === 1) {
    for (const file of process.env.STUB_EDITS_ORACLE.split(",")) {
      fs.appendFileSync(file, JSON.stringify({ edited: true }) + "\\n");
    }
    console.log(JSON.stringify({ type: "result", result: "ok" }));
    process.exit(0);
  }
  // Phase 19 of spec 155 (T188, V-21): the stub proposer WRITES the files the
  // test names (a test whose title and path the proposer chose), so the gate
  // prints them back and the notice has to frame them.
  if (process.env.STUB_PROPOSER_WRITES) {
    for (const file of JSON.parse(process.env.STUB_PROPOSER_WRITES)) {
      fs.mkdirSync(path.dirname(file.path), { recursive: true });
      fs.writeFileSync(file.path, file.text);
    }
  }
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
  /** The declared oracle files the stub proposer edits (FX-155-ORACLE, T158). */
  readonly edits?: readonly string[];
  /** The critic's scripted answers by variant (FX-155-QUOTA, T178 to T182). */
  readonly critic?: { readonly variants: Record<string, readonly string[]> };
};

/** One event of a run's `events.jsonl`. */
export type RunEvent = { type: string; at?: string; data: Record<string, unknown> };

export type Fixture155 = {
  readonly root: string;
  readonly work: string;
  readonly home: string;
  readonly control: string;
  /**
   * Run the engine once; `seams` is the second argument of `runFeature`, where
   * given; `argv` is the engine call's argv (`["--reset-counts"]` of a resume).
   */
  readonly run: (
    seams?: Parameters<typeof runFeature>[1],
    argv?: readonly string[],
  ) => Promise<number>;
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
  /**
   * Everything the run wrote on standard output, when `captureOutput` was
   * asked; the empty string otherwise (phase 5 of spec 155, T065 to T068).
   */
  readonly output: () => string;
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
function userConfigurationOf(
  config: Record<string, unknown>,
  extra: Record<string, unknown>,
): string {
  const lines = ["schema: 1"];
  for (const [key, value] of Object.entries({ ...config, ...extra })) {
    if (key === "schema") continue;
    lines.push(
      key === "profile" ? `profile: ${String(value)}` : `"${key}": ${JSON.stringify(value)}`,
    );
  }
  return `${lines.join("\n")}\n`;
}

/**
 * One fixture of spec 155 in a working directory of its own. `everySwitchOn`
 * asks every switch of spec 155 on in the user configuration; `profile` sets
 * `SPECSTRIDE_PROFILE` for the run; `extraConfig` adds keys to the user
 * configuration (phase 5: the bound and the `calls` ceilings);
 * `captureOutput` keeps the run's standard output (the launch lines).
 */
export function fixture155(
  name: string,
  options: {
    readonly everySwitchOn?: boolean;
    readonly profile?: "parity";
    readonly extraConfig?: Readonly<Record<string, unknown>>;
    readonly captureOutput?: boolean;
    /**
     * The stub critic rejects, each call naming another task of the phase
     * UNMET (the status-line form), so the diagnostician is due again on the
     * next rejection (phase 5, T067).
     */
    readonly criticRejectsAlternately?: boolean;
    /** Text written over the fixture's `tasks.md` before the run (more tasks). */
    readonly tasks?: string;
    /** The fake gate passes every phase (the critic is then the one that judges). */
    readonly gatePasses?: boolean;
    /** The stub diagnostician FAILS every call (exit 1, no reply; phase 13, T143). */
    readonly diagnosticianFails?: boolean;
    /**
     * The first proposer pass plants this secret in `creds.txt` and later
     * passes remove it, so the approval commit of attempt 1 is blocked
     * (phase 13, T136; read `SPECSTRIDE_COMMIT_GATE_BEFORE_CRITIC` for the
     * block to be the one AT the approval commit).
     */
    readonly plantsSecret?: string;
    /** Text written as the feature's `plan.md` (FX-155-ORACLE declares its oracle there). */
    readonly plan?: string;
    /**
     * The stub proposer edits each file the fixture's `stub.json` `edits[]`
     * names on its first pass (phase 15, T158); the files are copied in from
     * the fixture first.
     */
    readonly editsTheOracle?: boolean;
    /** The files `stub.json` `edits[]` names are copied in and left as they are. */
    readonly copiesTheOracles?: boolean;
    /**
     * The stub critic answers the first line of the fixture's
     * `stub.json` `critic.variants[<variant>]`: `once` a quota line on its
     * first call then the verdict; `always` the quota line on every call;
     * `unrecognised` a line that is neither (phase 18, FX-155-QUOTA).
     */
    readonly criticVariant?: "once" | "always" | "unrecognised";
    /**
     * Files the stub proposer writes on each of its passes, in the working
     * tree: `{ path, text }[]` (phase 19, T188 — the proposer's channel).
     */
    readonly proposerWrites?: readonly { readonly path: string; readonly text: string }[];
  } = {},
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
  if (options.tasks !== undefined) {
    writeFileSync(join(work, "specs", "001-one", "tasks.md"), options.tasks);
  }
  for (const file of stub.gate.files) copyFileSync(join(source, file), join(work, file));
  if (options.plan !== undefined) {
    writeFileSync(join(work, "specs", "001-one", "plan.md"), options.plan);
  }
  if (options.editsTheOracle === true || options.copiesTheOracles === true) {
    for (const file of stub.edits ?? []) {
      mkdirSync(dirname(join(work, file)), { recursive: true });
      copyFileSync(join(source, file), join(work, file));
    }
  }
  writeFileSync(
    join(work, "package.json"),
    JSON.stringify({
      name: "fixture-155",
      private: true,
      scripts: {
        test:
          options.gatePasses === true
            ? stub.gate.test.replace(/--fail-phases \d+/, "--fail-phases 99")
            : stub.gate.test,
      },
    }),
  );
  // The stub's own bookkeeping (`.stub/phase`, `.stub/pass`) is read by the
  // fake gates and is no change of the phase: it is ignored, so it never
  // reaches the critic's view of the change.
  writeFileSync(join(work, ".gitignore"), ".stub/\n");
  mkdirSync(join(home, ".config", "specstride"), { recursive: true });
  writeFileSync(
    join(home, ".config", "specstride", "config.yaml"),
    userConfigurationOf(config, {
      ...(options.everySwitchOn === true
        ? Object.fromEntries(SWITCH_KEYS_155.map((key) => [key, true]))
        : {}),
      ...(options.extraConfig ?? {}),
    }),
  );
  let output = "";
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
    CRITIC_REJECTS: process.env.STUB_CRITIC_REJECTS,
    DIAGNOSTICIAN_FAILS: process.env.STUB_DIAGNOSTICIAN_FAILS,
    PLANTS_SECRET: process.env.STUB_PLANTS_SECRET,
    EDITS_ORACLE: process.env.STUB_EDITS_ORACLE,
    CRITIC_VARIANT: process.env.STUB_CRITIC_VARIANT,
    CRITIC_LINES: process.env.STUB_CRITIC_LINES,
    PROPOSER_WRITES: process.env.STUB_PROPOSER_WRITES,
  };
  process.env.HOME = home;
  process.env.PATH = `${bin}:${before.PATH ?? ""}`;
  if (options.profile === undefined) delete process.env.SPECSTRIDE_PROFILE;
  else process.env.SPECSTRIDE_PROFILE = options.profile;
  delete process.env.SPECSTRIDE_FEATURE;
  delete process.env.SPECSTRIDE_LAUNCH_ID;
  delete process.env.SPECSTRIDE_DIAGNOSTICIAN;
  delete process.env.STUB_CRITIC_REJECTS;
  delete process.env.STUB_DIAGNOSTICIAN_FAILS;
  if (options.diagnosticianFails === true) process.env.STUB_DIAGNOSTICIAN_FAILS = "1";
  delete process.env.STUB_PLANTS_SECRET;
  delete process.env.STUB_EDITS_ORACLE;
  delete process.env.STUB_CRITIC_VARIANT;
  delete process.env.STUB_CRITIC_LINES;
  delete process.env.STUB_PROPOSER_WRITES;
  if (options.proposerWrites !== undefined)
    process.env.STUB_PROPOSER_WRITES = JSON.stringify(options.proposerWrites);
  if (options.criticVariant !== undefined) {
    const lines = stub.critic?.variants[options.criticVariant];
    if (lines === undefined)
      throw new Error(`the fixture names no critic variant ${options.criticVariant}`);
    process.env.STUB_CRITIC_VARIANT = options.criticVariant;
    process.env.STUB_CRITIC_LINES = JSON.stringify(lines);
  }
  if (options.editsTheOracle === true && (stub.edits ?? []).length > 0) {
    process.env.STUB_EDITS_ORACLE = (stub.edits ?? []).join(",");
  }
  if (options.plantsSecret !== undefined) process.env.STUB_PLANTS_SECRET = options.plantsSecret;
  if (options.criticRejectsAlternately === true)
    process.env.STUB_CRITIC_REJECTS = "alternate-unmet";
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
    put("STUB_CRITIC_REJECTS", before.CRITIC_REJECTS);
    put("STUB_DIAGNOSTICIAN_FAILS", before.DIAGNOSTICIAN_FAILS);
    put("STUB_PLANTS_SECRET", before.PLANTS_SECRET);
    put("STUB_EDITS_ORACLE", before.EDITS_ORACLE);
    put("STUB_CRITIC_VARIANT", before.CRITIC_VARIANT);
    put("STUB_CRITIC_LINES", before.CRITIC_LINES);
    put("STUB_PROPOSER_WRITES", before.PROPOSER_WRITES);
    rmSync(root, { recursive: true, force: true });
  };

  return {
    root,
    work,
    home,
    control,
    run: async (seams, argv = []) => {
      if (options.captureOutput !== true) {
        return seams === undefined
          ? runFeature({ argv: [...argv], workdir: work })
          : runFeature({ argv: [...argv], workdir: work }, seams);
      }
      // The engine writes its lines through `process.stdout.write`; the
      // run's lines are kept and shown nowhere.
      const write = process.stdout.write.bind(process.stdout);
      const kept: string[] = [];
      (process.stdout as { write: unknown }).write = (chunk: unknown): boolean => {
        const text = typeof chunk === "string" ? chunk : String(chunk);
        // The engine's lines are text; a write that holds control characters
        // is the test runner's own traffic on the stream and goes through.
        if (
          typeof chunk !== "string" ||
          [...chunk].some((c) => c.charCodeAt(0) < 32 && c !== "\n" && c !== "\t")
        ) {
          return write(chunk);
        }
        kept.push(text);
        return true;
      };
      try {
        return await (seams === undefined
          ? runFeature({ argv: [...argv], workdir: work })
          : runFeature({ argv: [...argv], workdir: work }, seams));
      } finally {
        (process.stdout as { write: unknown }).write = write;
        // One write, one line: the engine writes each of its lines as one
        // call that ends in a line end, and the test runner's own writes to
        // the stream (its reporter traffic) are kept apart from them.
        output += kept.map((chunk) => chunk.replace(/\n$/, "")).join("\n");
      }
    },
    output: () => output,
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
