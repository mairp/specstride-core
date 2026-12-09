/**
 * Helpers of the slice check tests of spec 155 (T165…T170; US7, F155-FR-056…-062).
 *
 * A repository built from FX-155-SLICE (`tests/fixtures/155/slice/tasks.md`,
 * the four shapes of a slice that cannot pass), a trial ruling record the
 * harness writes into a TEMPORARY root (the repository's
 * `packages/contracts/data/rulings-155.json` is never written: CQ-155-07
 * answered, else the switch `launch.sliceCheck` reads off, F155-FR-011), the
 * derivation and the completion of the draft (the pipeline, no model), and
 * the ONE validation order of `validate/order.ts` over the completed draft.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { derive, type DeriveArgs } from "../../src/contract/commands/derive.ts";
import {
  validateInOrder,
  type ValidationOptions,
  type ValidationOutcome,
} from "../../src/contract/validate/order.ts";
import { PreconditionCheckRegistry, StageKindRegistry } from "../../src/kinds/registry.ts";
import { DEFAULT_CHECKS, DEFAULT_STAGE_KINDS } from "../../src/contract/default-registries.ts";

/** The fixture of the slice check (FX-155-SLICE). */
export const SLICE_FIXTURE = new URL("../../../../tests/fixtures/155/slice/", import.meta.url);

/** The task list of the fixture, verbatim. */
export const SLICE_TASKS = readFileSync(new URL("tasks.md", SLICE_FIXTURE), "utf8");

/** The feature the repository holds. */
export const FEATURE = "specs/001-slice";

/** The lines of the fixture's tasks in its task list (1-based). */
export const TASK_LINES: Readonly<Record<string, number>> = Object.freeze(
  Object.fromEntries(
    SLICE_TASKS.split("\n").flatMap((line, index) => {
      const found = /^- \[[ x]\] (T\d{3}) /u.exec(line);
      return found === null ? [] : [[found[1]!, index + 1]];
    }),
  ),
);

/** The shipped ruling record, as data (read only). */
export const SHIPPED_RULINGS = JSON.parse(
  readFileSync(new URL("../../../contracts/data/rulings-155.json", import.meta.url), "utf8"),
) as { readonly schema: string; readonly rows: Record<string, Record<string, unknown>> };

export type Rulings = {
  /** The answer of CQ-155-07 (`A`: the check at launch through the blocker findings). */
  readonly idsAnswer?: string | null;
  /** The value of CQ-155-07: three ids the ruling names, or null (the table's data). */
  readonly idsValue?: string | null;
  /** The answer of CQ-155-27 (`A`: the field is `expectedExit`). */
  readonly fieldAnswer?: string | null;
  /** The field CQ-155-27 names, when its answer names one. */
  readonly fieldValue?: string | null;
};

/** A trial ruling record in a temporary root: `<dir>/rulings-155.json`. */
export function aRulingsRoot(rulings: Rulings = {}): string {
  const dir = mkdtempSync(join(tmpdir(), "slice-155-rulings-"));
  const rows = structuredClone(SHIPPED_RULINGS.rows) as Record<string, Record<string, unknown>>;
  const date = "2026-12-09";
  if (rulings.idsAnswer !== undefined) {
    rows["CQ-155-07"] = {
      answer: rulings.idsAnswer,
      ruledOn: rulings.idsAnswer === null ? null : date,
    };
    if (rulings.idsValue !== undefined && rulings.idsValue !== null)
      rows["CQ-155-07"]!.value = rulings.idsValue;
  }
  if (rulings.fieldAnswer !== undefined) {
    rows["CQ-155-27"] = {
      answer: rulings.fieldAnswer,
      ruledOn: rulings.fieldAnswer === null ? null : date,
    };
    if (rulings.fieldValue !== undefined && rulings.fieldValue !== null)
      rows["CQ-155-27"]!.value = rulings.fieldValue;
  }
  writeFileSync(
    join(dir, "rulings-155.json"),
    `${JSON.stringify({ schema: SHIPPED_RULINGS.schema, rows }, null, 2)}\n`,
    "utf8",
  );
  return dir;
}

export type SliceRepository = {
  readonly repo: string;
  readonly output: string;
  /** The files of the repository outside `.git`, before any derivation ran. */
  readonly filesBefore: readonly string[];
  /** Remove the repository. */
  remove(): void;
};

export type RepositoryOptions = {
  /** The task list (the fixture's by default). */
  readonly tasks?: string;
  /** The plan; by default one declared command that exits 0 and no oracle. */
  readonly plan?: string;
  /** Files created under the repository before the derivation. */
  readonly files?: Readonly<Record<string, string>>;
};

/** A plan with one declared command of phase 1 (exit 0) and no oracle. */
export function aPlan(withTheOracle = false): string {
  return [
    "# Implementation Plan: Slice",
    "",
    ...(withTheOracle
      ? [
          "<!-- specstride: oracle: T004 path: tests/slice/oracle.json -->",
          "```json",
          '{"answer": 42}',
          "```",
          "",
        ]
      : []),
    "### Phase 1: Slice",
    "",
    'Run `node -e "process.exit(0)"` to verify.',
    "",
  ].join("\n");
}

/** The files a slice that CAN pass names: every path of the fixture exists. */
export const FILES_THE_FIXTURE_NAMES: Readonly<Record<string, string>> = Object.freeze({
  "tests/slice/red.mjs": "process.exit(1);\n",
  "src/slice/absent-module.ts": "export const x = 1;\n",
  "src/slice/sum.ts": "export const sum = (a: number, b: number): number => a + b;\n",
  "tests/slice/oracle.json": '{"answer": 42}\n',
});

/** The files of a directory, relative to it, outside `.git`. */
export function filesOf(root: string): readonly string[] {
  const walk = (at: string): string[] => {
    const out: string[] = [];
    for (const entry of readdirSync(at, { withFileTypes: true })) {
      if (entry.name === ".git") continue;
      const path = join(at, entry.name);
      if (entry.isDirectory()) out.push(...walk(path));
      else out.push(path.slice(root.length + 1));
    }
    return out.sort();
  };
  return walk(root);
}

/** A repository holding the feature, built from the fixture. */
export function sliceRepository(options: RepositoryOptions = {}): SliceRepository {
  const repo = mkdtempSync(join(tmpdir(), "slice-155-"));
  const feature = join(repo, FEATURE);
  mkdirSync(feature, { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: repo });
  execFileSync("git", ["config", "user.email", "t@t"], { cwd: repo });
  execFileSync("git", ["config", "user.name", "t"], { cwd: repo });
  writeFileSync(join(repo, "README.md"), "# made\n", "utf8");
  writeFileSync(join(feature, "spec.md"), "# Feature Specification: Slice\n", "utf8");
  writeFileSync(join(feature, "plan.md"), options.plan ?? aPlan(false), "utf8");
  writeFileSync(join(feature, "tasks.md"), options.tasks ?? SLICE_TASKS, "utf8");
  for (const [path, text] of Object.entries(options.files ?? {})) {
    mkdirSync(join(repo, path, ".."), { recursive: true });
    writeFileSync(join(repo, path), text, "utf8");
  }
  return {
    repo,
    output: join(repo, "contract.json"),
    filesBefore: filesOf(repo),
    remove: () => rmSync(repo, { recursive: true, force: true }),
  };
}

export type Completion = {
  readonly contract: Record<string, unknown> & {
    readonly findings: readonly Record<string, unknown>[];
    readonly sliceCheck?: unknown;
  };
  readonly deriveExit: number;
  /** The slice findings of the contract (those carrying the check's `x-` member). */
  sliceFindings(): readonly Record<string, unknown>[];
  /** The open blockers among them. */
  sliceBlockers(): readonly Record<string, unknown>[];
};

/**
 * Derive, then run the completion (the exchange's edge where nothing is left
 * to ask, F107-FR-041), with the switch as given: the draft on disk is the
 * completed draft. The shipped ruling record is compared before and after:
 * a trial ruling lives only in the harness's root.
 */
export function complete(
  work: SliceRepository,
  options: {
    readonly on: boolean;
    readonly rulingsRoot?: string;
    readonly allowDraft?: boolean;
  },
): Completion {
  const shippedBefore = readFileSync(
    new URL("../../../contracts/data/rulings-155.json", import.meta.url),
    "utf8",
  );
  const args: DeriveArgs = {
    repo: work.repo,
    feature: [FEATURE],
    output: work.output,
    ...(options.on ? { launchSliceCheck: true } : {}),
    ...(options.rulingsRoot === undefined ? {} : { rulingsRoot155: options.rulingsRoot }),
  };
  const derived = derive(args);
  assert.equal(derived.exitCode, 0, `${derived.stdout}${derived.stderr}`);
  const next = derive({ ...args, nextBatch: true });
  assert.equal(next.exitCode, 0, `${next.stdout}${next.stderr}`);
  assert.equal(
    readFileSync(new URL("../../../contracts/data/rulings-155.json", import.meta.url), "utf8"),
    shippedBefore,
    "the repository's ruling record is never written",
  );
  const contract = JSON.parse(readFileSync(work.output, "utf8")) as Completion["contract"];
  return {
    contract,
    deriveExit: derived.exitCode,
    sliceFindings: () => contract.findings.filter((one) => "x-specstride-slice-check" in one),
    sliceBlockers: () =>
      contract.findings.filter(
        (one) =>
          "x-specstride-slice-check" in one && one.severity === "blocker" && one.status === "open",
      ),
  };
}

/** The ONE validation order over the completed draft, strict as a promotion is. */
export function validate(
  work: SliceRepository,
  options: { readonly allowDraft?: boolean; readonly noSourceCheck?: boolean } = {},
): ValidationOutcome & { readonly contractAfter: Record<string, unknown> } {
  const validationOptions: ValidationOptions = {
    root: work.repo,
    stageKinds: new StageKindRegistry(DEFAULT_STAGE_KINDS, "slice-155-test"),
    checks: new PreconditionCheckRegistry(DEFAULT_CHECKS),
    allowDraft: options.allowDraft === true,
    noSourceCheck: options.noSourceCheck === true,
  };
  const record = JSON.parse(readFileSync(work.output, "utf8")) as Record<string, unknown>;
  const outcome = validateInOrder(record, validationOptions);
  return {
    ...outcome,
    contractAfter: JSON.parse(readFileSync(work.output, "utf8")) as Record<string, unknown>,
  };
}

/** Only the prose task of the fixture, in a task list of phase 1 (no declared expected result). */
export function proseOnlyTasks(): string {
  return [
    "# Tasks",
    "",
    "## Phase 1: Slice",
    "<!-- specstride: depends-on: [] scope: src/slice/ tests/slice/ -->",
    "",
    "- [ ] T003 Write the failing tests of `src/slice/sum.ts` first; they must fail before T004",
    "",
  ].join("\n");
}

/** A task list whose one task names the absent path of the fixture. */
export function absentPathTasks(): string {
  return [
    "# Tasks",
    "",
    "## Phase 1: Slice",
    "<!-- specstride: depends-on: [] scope: src/slice/ tests/slice/ -->",
    "",
    "- [ ] T002 Extend `src/slice/absent-module.ts`, which this task names and the tree does not hold",
    "",
  ].join("\n");
}

/** A task list whose one task is the oracle's (T004), which the plan's declaration is for. */
export function oracleTasks(): string {
  return [
    "# Tasks",
    "",
    "## Phase 1: Slice",
    "<!-- specstride: depends-on: [] scope: src/slice/ tests/slice/ -->",
    "",
    "- [ ] T004 Make `src/slice/sum.ts` pass the oracle `tests/slice/oracle.json`",
    "",
  ].join("\n");
}

/** The `contract validate` command, as the host calls it (promotion included). */
export async function validateCommand(
  work: SliceRepository,
  args: { readonly promote?: boolean; readonly allowDraft?: boolean; readonly json?: boolean },
) {
  const { validateContract } = await import("../../src/contract/commands/validate.ts");
  return validateContract({ file: work.output, root: work.repo, ...args });
}

/** True where the repository holds no record of a model call (no control plane, no run). */
export function noModelCallWasRecorded(work: SliceRepository): boolean {
  const candidates = [
    join(work.repo, ".specstride"),
    join(work.repo, "features"),
    join(work.repo, "runs"),
    join(work.repo, "ledger"),
  ];
  return candidates.every((one) => !existsSync(one));
}

/** A copy of the shipped ruling record's text (to compare after a run). */
export function shippedRulingsText(): string {
  return readFileSync(new URL("../../../contracts/data/rulings-155.json", import.meta.url), "utf8");
}
