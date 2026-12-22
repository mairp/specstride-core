/**
 * F159-FR-021 — the launch-named paths resolve AT ENTRY (T011) and a named
 * document that cannot serve is REFUSED (T012).
 *
 * The directory of entry is captured once at the engine entry, before any
 * change of directory; a relative `-s SPEC` and a relative
 * `--verification-commands FILE` resolve against that capture, are made
 * absolute and are carried through `realpathSync` where they exist — exactly
 * as `-w` is resolved. An absolute value passes through. A document the
 * caller NAMED that is missing, unreadable, empty or a parse error ends the
 * launch with exit 3, its path named; the silent fall-through to the control
 * plane's document is gone for a named document and stands only where the
 * caller named none.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import {
  launchPathResolvedAgainstTheEntry,
  specsPathOfTheLaunch,
  verificationCommandsPathOfTheLaunch,
  verificationPlanOfTheRun,
} from "../../src/engine/run-feature.ts";

/** One workspace: a spec document two directories deep and a commands document. */
function workspaceOf(): { root: string; physical: string; spec: string; document: string } {
  const root = mkdtempSync(join(tmpdir(), "launch-paths-"));
  const spec = join(root, "specs", "x", "tasks.md");
  mkdirSync(dirname(spec), { recursive: true });
  writeFileSync(spec, "# Tasks\n\n## Phase 1: Setup\n\n- [ ] T001 make the file\n");
  const document = join(root, "plan.json");
  writeFileSync(
    document,
    JSON.stringify({
      schema_version: 1,
      discovery: "none",
      commands: [
        {
          id: "phase-1-check",
          phase: 1,
          executable: process.execPath,
          cwd: "/",
          args: ["-e", "0"],
          timeoutSec: 60,
        },
      ],
    }),
  );
  return { root, physical: realpathSync(root), spec, document };
}

test("a relative `-s` and a relative `--verification-commands` resolve against the launch cwd", () => {
  const { root, physical } = workspaceOf();
  try {
    const argv = ["run", "-s", "specs/x/tasks.md", "--verification-commands", "plan.json"];
    assert.equal(specsPathOfTheLaunch(argv, root), join(physical, "specs/x/tasks.md"));
    assert.equal(verificationCommandsPathOfTheLaunch(argv, root), join(physical, "plan.json"));
    assert.ok(isAbsolute(specsPathOfTheLaunch(argv, root) as string));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("an absolute value passes through; a missing relative path stays the resolved path", () => {
  const { root, physical, spec } = workspaceOf();
  try {
    assert.equal(specsPathOfTheLaunch(["run", "-s", spec], root), spec);
    // A path that names nothing is not rewritten into something else: it
    // stands, resolved against the capture, without a `realpath`.
    const named = join(root, "no-such", "document.md");
    assert.equal(
      verificationCommandsPathOfTheLaunch(["run", "--verification-commands", named], root),
      named,
    );
    assert.equal(
      verificationCommandsPathOfTheLaunch(["run", "--verification-commands", "absent.json"], root),
      join(physical, "absent.json"),
    );
    assert.equal(
      specsPathOfTheLaunch(["run", "--specs=plan.json"], root),
      join(physical, "plan.json"),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a symlinked document resolves through its physical path, as `-w` does", () => {
  const outer = mkdtempSync(join(tmpdir(), "launch-paths-link-"));
  const real = join(outer, "real");
  mkdirSync(real);
  writeFileSync(join(real, "tasks.md"), "# Tasks\n");
  const link = join(outer, "link");
  symlinkSync(real, link);
  try {
    assert.equal(
      specsPathOfTheLaunch(["run", "-s", "link/tasks.md"], outer),
      join(realpathSync(real), "tasks.md"),
    );
  } finally {
    rmSync(outer, { recursive: true, force: true });
  }
});

test("the resolution helper holds the three cases directly", () => {
  const { root, physical, spec } = workspaceOf();
  try {
    assert.equal(
      launchPathResolvedAgainstTheEntry("specs/x/tasks.md", root),
      join(physical, "specs/x/tasks.md"),
    );
    assert.equal(launchPathResolvedAgainstTheEntry(spec, root), spec);
    assert.equal(
      launchPathResolvedAgainstTheEntry(join(root, "gone.md"), root),
      join(root, "gone.md"),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------------ *
 * T012 — the named document that cannot serve is refused (exit 3 at the
 * engine, `blocked` with the refusal line here); the control-plane
 * document stands where the caller named none.
 * ------------------------------------------------------------------ */

/** The plan input of one fixture workspace: discovery off, one phase. */
function planInputOf(root: string, physical: string, document: string | undefined, runId: string) {
  mkdirSync(join(root, "control"), { recursive: true });
  const spec = join(physical, "specs/x/tasks.md");
  return {
    workdir: physical,
    workspaceId: "test-ws",
    controlRoot: join(root, "control"),
    slug: "x",
    runId,
    specPath: spec,
    tasksFile: "specs/x/tasks.md",
    phases: [{ number: 1, section: "## Phase 1: Setup" }],
    searchPath: "",
    ...(document === undefined ? {} : { commandsDocumentFromArgv: document }),
  } as unknown as Parameters<typeof verificationPlanOfTheRun>[0];
}

test("a named document that is missing is refused, its path named", async () => {
  const { root, physical } = workspaceOf();
  try {
    const missing = join(root, "absent.json");
    const plan = await verificationPlanOfTheRun(
      planInputOf(root, physical, missing, "run-missing"),
    );
    assert.ok(plan.blocked);
    if (!plan.blocked) return;
    assert.match(plan.refusal ?? "", /not found/);
    assert.ok((plan.refusal ?? "").includes(missing));
    assert.equal(plan.refusal?.includes("\n"), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a named document that is empty is refused", async () => {
  const { root, physical } = workspaceOf();
  try {
    const empty = join(root, "empty.json");
    writeFileSync(empty, "   \n");
    const plan = await verificationPlanOfTheRun(planInputOf(root, physical, empty, "run-empty"));
    assert.ok(plan.blocked);
    if (!plan.blocked) return;
    assert.match(plan.refusal ?? "", /empty/);
    assert.ok((plan.refusal ?? "").includes(empty));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a named document that does not parse is refused with the parse error", async () => {
  const { root, physical } = workspaceOf();
  try {
    const broken = join(root, "broken.json");
    writeFileSync(broken, "{ not json");
    const plan = await verificationPlanOfTheRun(planInputOf(root, physical, broken, "run-broken"));
    assert.ok(plan.blocked);
    if (!plan.blocked) return;
    assert.match(plan.refusal ?? "", /parse error/);
    assert.ok((plan.refusal ?? "").includes(broken));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("where no document was named the control plane's document stands, and a servable named one is used", async () => {
  const { root, physical, document } = workspaceOf();
  try {
    // No document named: no refusal, the plan is built (the control plane's
    // document of this fixture does not exist, so the plan carries none).
    const fallback = await verificationPlanOfTheRun(
      planInputOf(root, physical, undefined, "run-fallback"),
    );
    assert.equal(fallback.blocked, false);
    // A named document that CAN serve is the declared source.
    const served = await verificationPlanOfTheRun(
      planInputOf(root, physical, document, "run-served"),
    );
    assert.equal(served.blocked, false);
    assert.ok(isAbsolute(served.plan?.source?.specPath ?? ""));
    assert.ok(existsSync(join(root, "control")));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the document `contract derive` wrote to the workspace state reaches the run's plan", async () => {
  // `contract derive` writes the declared commands to
  // `<repo>/.specstride/state/feature/<slug>/verification/commands`; the run
  // read only the control root, so a contract-launched run's gates fell back
  // to toolchain discovery. The derived document must be the declared source
  // where no document was named and the control root holds none.
  const { root, physical } = workspaceOf();
  try {
    const derived = join(
      physical,
      ".specstride",
      "state",
      "feature",
      "x",
      "verification",
      "commands",
    );
    mkdirSync(dirname(derived), { recursive: true });
    writeFileSync(
      derived,
      JSON.stringify({
        schema_version: "1.0",
        feature: "x",
        commands: [
          {
            id: "derived-phase-1-check",
            phase: 1,
            executable: process.execPath,
            cwd: "/",
            args: ["-e", "0"],
            timeoutSec: 60,
          },
        ],
      }),
    );
    const plan = await verificationPlanOfTheRun(
      planInputOf(root, physical, undefined, "run-derived"),
    );
    assert.equal(plan.blocked, false);
    if (plan.blocked) return;
    const ids = JSON.stringify(plan.plan);
    assert.ok(ids.includes("derived-phase-1-check"), "the derived command is in the plan");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
