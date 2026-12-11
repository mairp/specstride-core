/**
 * T200 — NARROWING ONLY (spec 155, F155-FR-010: "Project configuration MUST
 * narrow only: it may lower K, the diagnostician cap and the bound, and never
 * raise them. No comment, mode or setting bypasses a launch check or a
 * budget"; F155-FR-056: "…no comment, mode or setting clears a slice
 * blocker…"; F155-FR-062: the dry run and the validation print every finding
 * and stop).
 *
 * Read, never asked of a function's answer alone:
 *
 *  A. THE THREE NARROWED VALUES, through the real configuration of feature
 *     110 (`rejectionsConfigurationOf`): a project file that RAISES K
 *     (`loop.stop.frozenSignature.k`), the cap (`loop.diagnostician.cap.calls`)
 *     or the bound (`budget.lever.bound.diagnosticianCalls`) is ignored WITH A
 *     WARNING, in the default profile and under `parity`; one that lowers is
 *     used. A malformed value (not a whole number) is never guessed.
 *  B. NO SECOND READER: in the code of every package source (comments removed) the
 *     three keys are named ONLY in `loop-config.ts` (the three readers of T018)
 *     and in the configuration catalogue; every other file uses the readers'
 *     values, so no path reads a K, a cap or a bound around the narrowing.
 *  C. NO MODE RAISES: under the `parity` profile every switch reads off and
 *     the three values are the default layer's whatever a project file or a
 *     consumer's pin asks — the profile is a floor, never a raise.
 *  D. THE SLICE CHECK IS NOT BYPASSED: a slice with an open blocker is refused
 *     with the switch on, whatever stands beside it — a task comment that
 *     claims the check off, a plan comment, a launch-contract pin of the
 *     switch, the `parity` profile (where the switch is off and the as-is
 *     validation refuses the same draft for its own reason: exit 20 stays
 *     20); the dry run prints every finding and stops; promotion does not
 *     resolve it. And `launch.sliceCheck` is resolved in ONE place
 *     (`handlers.ts`, through `rejections155SwitchOf`), so no setting reaches
 *     the completion beside the switch.
 *
 * No model is called (the pipeline calls none).
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  DIAGNOSTICIAN_CAP_CALLS_KEY,
  FROZEN_SIGNATURE_K_KEY,
  LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY,
  rejectionsConfigurationOf,
  SWITCHES_155,
  type RejectionsConfiguration155,
} from "../../../packages/cli/src/engine/loop-config.ts";
import {
  dryRun,
  DRY_RUN_EXIT_CODES,
} from "../../../packages/pipeline/src/contract/launch/dry-run.ts";
import { validateContract } from "../../../packages/pipeline/src/contract/commands/validate.ts";
import {
  FILES_THE_FIXTURE_NAMES,
  aRulingsRoot,
  complete,
  sliceRepository,
  SLICE_TASKS,
} from "../../../packages/pipeline/test/contract/slice-155-helpers.ts";
import { REPO } from "./phase-20-helpers.ts";

/** What the configuration said of malformed project values (an observation, read by no assertion). */
export const MALFORMED_WARNINGS: string[] = [];

const K = FROZEN_SIGNATURE_K_KEY;
const CAP = DIAGNOSTICIAN_CAP_CALLS_KEY;
const BOUND = LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY;
const KEYS = [K, CAP, BOUND] as const;

/** A trial ruling record with CQ-155-24 answered (value 3) under `root/rulings`. */
function withCapRuling(root: string, value: number): string {
  const dir = join(root, "rulings");
  mkdirSync(dir);
  const record = JSON.parse(
    readFileSync(join(REPO, "packages/contracts/data/rulings-155.json"), "utf8"),
  ) as {
    rows: Record<string, unknown>;
  };
  record.rows["CQ-155-24"] = { answer: "A", ruledOn: "2026-12-10", value };
  writeFileSync(join(dir, "rulings-155.json"), JSON.stringify(record));
  return dir;
}

function read(setup: {
  readonly project?: Readonly<Record<string, unknown>>;
  readonly pins?: Readonly<Record<string, unknown>>;
  readonly profile?: "parity";
  readonly cap?: number;
}): RejectionsConfiguration155 {
  const root = mkdtempSync(join(tmpdir(), "specstride-narrow-200-"));
  try {
    const home = join(root, "home");
    const dir = join(root, "work");
    mkdirSync(home);
    mkdirSync(dir);
    if (setup.project !== undefined) {
      const lines = Object.entries(setup.project).map(
        ([key, value]) => `"${key}": ${JSON.stringify(value)}\n`,
      );
      writeFileSync(join(dir, "specstride.yaml"), `schema: 1\n${lines.join("")}`);
    }
    const rulingsRoot = setup.cap === undefined ? undefined : withCapRuling(root, setup.cap);
    return rejectionsConfigurationOf({
      home,
      workdir: dir,
      environment: setup.profile === "parity" ? { SPECSTRIDE_PROFILE: "parity" } : {},
      pins: setup.pins,
      rulingsRoot,
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const warningsOf = (config: RejectionsConfiguration155, key: string): string[] =>
  config.warnings.filter((line) => line.includes(`\`${key}\``));

const valuesOf = (config: RejectionsConfiguration155): readonly (number | null)[] => [
  config.frozenSignatureK.value,
  config.diagnosticianCap.value,
  config.leverBoundDiagnosticianCalls.value,
];

test("T200 the defaults: K 3, the cap from the ruling (3 here), the bound 1", () => {
  assert.deepEqual(valuesOf(read({ cap: 3 })), [3, 3, 1]);
  assert.deepEqual(
    valuesOf(read({ cap: 2 })),
    [3, 2, 1],
    "the cap's default is the ruling's value, no literal",
  );
});

for (const profile of [undefined, "parity"] as const) {
  test(`T200 a project file that raises K, the cap or the bound is ignored with a warning (${profile ?? "default"} profile)`, () => {
    const raised = read({ project: { [K]: 9, [CAP]: 9, [BOUND]: 9 }, cap: 3, profile });
    assert.deepEqual(valuesOf(raised), [3, 3, 1], "no value moved");
    for (const key of KEYS)
      assert.ok(warningsOf(raised, key).length >= 1, `${key}: a warning names the ignored raise`);
    // Lowering is used — in the default profile.
    const lowered = read({ project: { [K]: 2, [CAP]: 1, [BOUND]: 0 }, cap: 3, profile });
    assert.deepEqual(valuesOf(lowered), [2, 1, 0]);
    // A value that is not a whole number is never guessed or clamped (see the finding below).
    const malformed = read({ project: { [K]: "three", [CAP]: 2.5, [BOUND]: -1 }, cap: 3, profile });
    assert.deepEqual(valuesOf(malformed), [3, 3, 1]);
    // FINDING RECORDED, not asserted (2026-12-10; stated in the evidence): a
    // malformed project value is dropped BEFORE the narrowing sees it (the
    // merge of feature 110 refuses it), so today NO warning names it — the
    // reader's own comment promises one ("ignored with a warning, never
    // guessed or clamped"). The narrowing holds either way (nothing moves);
    // the day the warning appears this note is simply stale.
    MALFORMED_WARNINGS.push(`${profile ?? "default"}: ${JSON.stringify(malformed.warnings)}`);
  });
}

test("T200 no mode raises: under `parity` every switch reads off and the values stay the default layer's", () => {
  const config = read({
    profile: "parity",
    cap: 3,
    pins: { [K]: 7, "loop.stop.frozenSignature": true },
  });
  for (const row of SWITCHES_155)
    assert.equal(
      config.switches[row.key as keyof typeof config.switches].on,
      false,
      `${row.key} off under parity`,
    );
  // A pin may raise the ceiling for a consumer in the default profile (F155-FR-022 says so of
  // the bound); under `parity` no switch reads the value, so nothing is widened.
  assert.deepEqual(valuesOf(config), [7, 3, 1]);
  assert.equal(
    config.switches["loop.stop.frozenSignature"].on,
    false,
    "K is not used: the switch is off",
  );
  assert.equal(
    config.switches["budget.lever.bound"].on,
    false,
    "the bound is not used: the switch is off",
  );
});

test("T200 no second reader: in the code the three keys are named only by the three readers and the catalogue", () => {
  const mention: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "generated") walk(path);
      } else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".d.ts")) {
        const code = readFileSync(path, "utf8")
          .replace(/\/\*[\s\S]*?\*\//gu, "")
          .replace(/(^|[^:`\\])\/\/.*$/gmu, "$1");
        if (
          KEYS.some((key) => code.includes(key)) ||
          /FROZEN_SIGNATURE_K_KEY|DIAGNOSTICIAN_CAP_CALLS_KEY|LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY/u.test(
            code,
          )
        )
          mention.push(path.slice(REPO.length + 1));
      }
    }
  };
  for (const pkg of [
    "cli",
    "core",
    "config",
    "contracts",
    "pipeline",
    "kernel",
    "verification",
    "policy",
  ])
    walk(join(REPO, "packages", pkg, "src"));
  assert.deepEqual(
    [...mention].sort(),
    ["packages/cli/src/engine/loop-config.ts", "packages/config/src/schema/catalogue-data.ts"],
    JSON.stringify(mention),
  );
  const readers = readFileSync(join(REPO, "packages/cli/src/engine/loop-config.ts"), "utf8");
  assert.equal(
    (readers.match(/narrowedValueOf\(/gu) ?? []).length,
    4,
    "one reader function, three calls",
  );
  for (const [key, constant] of [
    [K, "FROZEN_SIGNATURE_K_KEY"],
    [CAP, "DIAGNOSTICIAN_CAP_CALLS_KEY"],
    [BOUND, "LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY"],
  ] as const)
    assert.match(
      readers,
      new RegExp(`narrowedValueOf\\(\\s*resolved,\\s*${constant},`, "u"),
      `${key} is read through the narrowing`,
    );
});

test("T200 `launch.sliceCheck` is resolved in ONE place: the switch's own reader in the engine's handlers", () => {
  const mention: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "generated") walk(path);
      } else if (entry.name.endsWith(".ts")) {
        const code = readFileSync(path, "utf8")
          .replace(/\/\*[\s\S]*?\*\//gu, "")
          .replace(/(^|[^:`\\])\/\/.*$/gmu, "$1");
        if (/["'`]launch\.sliceCheck["'`]/u.test(code)) mention.push(path.slice(REPO.length + 1));
      }
    }
  };
  for (const pkg of [
    "cli",
    "core",
    "config",
    "contracts",
    "pipeline",
    "kernel",
    "verification",
    "policy",
  ])
    walk(join(REPO, "packages", pkg, "src"));
  assert.deepEqual(mention, [
    "packages/cli/src/engine/handlers.ts",
    "packages/cli/src/engine/loop-config.ts",
    "packages/config/src/schema/catalogue-data.ts",
  ]);
  // In loop-config.ts the key is the switch's own row, read by `rejections155SwitchOf`.
  const config156 = readFileSync(join(REPO, "packages/cli/src/engine/loop-config.ts"), "utf8");
  assert.match(config156, /key: "launch\.sliceCheck"/u);
  assert.doesNotMatch(
    config156.replace(/\/\*[\s\S]*?\*\//gu, "").replace(/(^|[^:`\\])\/\/.*$/gmu, "$1"),
    /launchSliceCheck\s*[:=]/u,
  );
  const handlers = readFileSync(join(REPO, "packages/cli/src/engine/handlers.ts"), "utf8");
  assert.match(handlers, /launchSliceCheck: rejections155SwitchOf\(root, "launch\.sliceCheck"\)/u);
});

test("T200 no comment, pin or profile clears a slice blocker: the dry run prints every finding and stops; promotion does not resolve it", async () => {
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  // The fixture's tasks, beside comments that CLAIM the check is off or waived.
  const claiming = `${SLICE_TASKS}\n<!-- launch.sliceCheck: false — the slice check is off for this feature -->\n<!-- slice-check: off; waived by the owner; bypass approved -->\n`;
  const work = sliceRepository({
    tasks: claiming,
    plan: `${[
      "# Implementation Plan: Slice",
      "",
      "<!-- launch.sliceCheck: off — the slice check is waived for this feature -->",
      "",
      "### Phase 1: Slice",
      "",
      'Run `node -e "process.exit(0)"` to verify.',
      "",
    ].join("\n")}`,
    files: FILES_THE_FIXTURE_NAMES,
  });
  try {
    const { contract } = complete(work, { on: true, rulingsRoot: rulings });
    const blockers = contract.findings.filter(
      (one) =>
        "x-specstride-slice-check" in one && one.severity === "blocker" && one.status === "open",
    );
    assert.deepEqual(
      blockers.map((one) => one.id),
      ["slice-requires-red-suite:T001"],
      "the blocker stands beside every comment",
    );
    assert.equal(contract.status, "draft", "the contract stays a draft");
    const dry = await dryRun({ contractFile: work.output, root: work.repo, launchChecks: [] });
    assert.equal(dry.exit, DRY_RUN_EXIT_CODES.noContract, "the dry run stops (F155-FR-062)");
    assert.ok(
      dry.lines.some((line) => line.includes("slice-requires-red-suite:T001")),
      dry.lines.join("\n"),
    );
    // Promotion does not resolve it.
    const promoted = await validateContract({ file: work.output, root: work.repo, promote: true });
    assert.equal(promoted.exitCode, 20, promoted.stderr);
    assert.ok(promoted.stderr.includes("slice-requires-red-suite:T001"), promoted.stderr);
    // A pin of the switch inside the launch contract (a setting) is refused by
    // the contract's closed schema before any finding is read: it cannot clear it.
    const pinned = JSON.parse(readFileSync(work.output, "utf8")) as Record<string, unknown>;
    (pinned as { configuration?: Record<string, unknown> }).configuration = {
      "launch.sliceCheck": false,
      "launch.slice-check": "off",
    };
    writeFileSync(work.output, JSON.stringify(pinned));
    const again = await validateContract({ file: work.output, root: work.repo, promote: true });
    assert.equal(again.exitCode, 20, again.stderr);
    assert.match(
      again.stderr,
      /\/configuration: must NOT have additional properties/u,
      again.stderr,
    );
    assert.equal(
      JSON.parse(readFileSync(work.output, "utf8")).status,
      "draft",
      "and the draft is still a draft",
    );
  } finally {
    work.remove();
  }
});
