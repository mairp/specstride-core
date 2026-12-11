/**
 * T159 (feature 155, US6, F155-FR-055; constitution XIV) — a GUARD test: an
 * oracle declaration adds NO verification command.
 *
 * XIV: the engine states no expected result of its own and invents no
 * command; an oracle is declared data whose ONE derived value is a hash. So
 * the completed contract of a plan that declares an oracle and the completed
 * contract of the same plan without the declaration are equal everywhere
 * except for the two things T156/T157 add — `oracles[]` and the oracle's
 * entry in `sources[]`. In particular: the verification mode, the declared
 * command count, every coverage entry's `verification_ids`, the stages and
 * the verification-commands documents are unchanged, and no file is written
 * into the repository.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

import { derive, type DeriveArgs } from "../../src/contract/commands/derive.ts";
import { DECLARED_ORACLE_SOURCE_KIND } from "../../src/contract/draft/oracles.ts";

const DECLARED_ORACLE_PATH = "oracles/expected.json";
const DECLARATION = [
  "<!-- specstride: oracle: T001 path: oracles/expected.json -->",
  "```json",
  '{"answer": 42}',
  "```",
];

/** The plan of the fixture, with or without the oracle's declaration. */
function planText(withTheDeclaration: boolean): string {
  return [
    "# Implementation Plan: Oracle",
    "",
    ...(withTheDeclaration ? DECLARATION : []),
    "",
    "### Phase 1: One",
    "",
    'Run `node -e "process.exit(0)"` to verify.',
    "",
  ].join("\n");
}

function aRepository(): string {
  const repo = mkdtempSync(join(tmpdir(), "oracle-no-command-155-"));
  const feature = join(repo, "specs", "001-oracle");
  mkdirSync(join(repo, "oracles"), { recursive: true });
  mkdirSync(feature, { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: repo });
  writeFileSync(join(repo, "README.md"), "# made\n", "utf8");
  writeFileSync(join(repo, DECLARED_ORACLE_PATH), '{"answer": 42}\n', "utf8");
  writeFileSync(join(feature, "spec.md"), "# Feature Specification: Oracle\n");
  writeFileSync(join(feature, "plan.md"), planText(true), "utf8");
  writeFileSync(
    join(feature, "tasks.md"),
    ["# Tasks", "", "## Phase 1: One", "", "- [ ] T001 Make `src/answer.ts`", ""].join("\n"),
    "utf8",
  );
  return repo;
}

type Contract = Record<string, unknown> & {
  sources: readonly Record<string, unknown>[];
  coverage: readonly { verification_ids: readonly string[] }[];
};

function completed(repo: string, feedbackOracle: boolean): Contract {
  const output = join(repo, "contract.json");
  const args: DeriveArgs = {
    repo,
    feature: ["specs/001-oracle"],
    output,
    ...(feedbackOracle ? { feedbackOracle: true } : {}),
  };
  const derived = derive(args);
  assert.equal(derived.exitCode, 0, `${derived.stdout}${derived.stderr}`);
  // The completion runs where nothing is left to ask (F107-FR-041, the edge).
  const next = derive({ ...args, nextBatch: true });
  assert.equal(next.exitCode, 0, `${next.stdout}${next.stderr}`);
  return JSON.parse(readFileSync(output, "utf8")) as Contract;
}

/** The files of the repository a derivation may have written (outside `.git`). */
function filesOf(repo: string): readonly string[] {
  const walk = (at: string): string[] => {
    const out: string[] = [];
    for (const entry of readdirSync(at, { withFileTypes: true }).sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
    )) {
      if (entry.name === ".git") continue;
      const path = join(at, entry.name);
      if (entry.isDirectory()) out.push(...walk(path));
      else out.push(path.slice(repo.length + 1));
    }
    return out;
  };
  return walk(repo);
}

/**
 * The contract without what the declaration changes: `oracles[]`, the
 * oracle's source, and the hash and the line count of the plan itself (the
 * declaration stands in it). Everything else must be equal.
 */
function withoutTheOracle(contract: Contract): Record<string, unknown> {
  const { oracles: _oracles, sources, ...rest } = contract as Contract & { oracles?: unknown };
  return {
    ...rest,
    sources: sources
      .filter((one) => one.kind !== DECLARED_ORACLE_SOURCE_KIND)
      .map((one) => (one.kind === "plan" ? { path: one.path, kind: one.kind } : one)),
  };
}

test("GUARD: an oracle declaration adds no verification command — the contract differs only by `oracles[]` and the oracle source", () => {
  const repo = aRepository();
  try {
    const withOracle = completed(repo, true);
    writeFileSync(join(repo, "specs", "001-oracle", "plan.md"), planText(false), "utf8");
    const withoutOracle = completed(repo, true);
    const filesAfterBoth = filesOf(repo);

    // The two additions of T156/T157 are there …
    assert.ok(Array.isArray(withOracle.oracles), "`oracles[]` is pinned");
    assert.equal((withOracle.oracles as unknown[]).length, 1);
    const oracleSources = withOracle.sources.filter(
      (one) => one.kind === DECLARED_ORACLE_SOURCE_KIND,
    );
    assert.deepEqual(
      oracleSources.map((one) => one.path),
      [DECLARED_ORACLE_PATH],
    );
    assert.equal("oracles" in withoutOracle, false);

    // … and NOTHING else differs: no command, no document, no stage, no id.
    assert.deepEqual(withoutTheOracle(withOracle), withoutTheOracle(withoutOracle));
    assert.deepEqual(
      (withOracle.configuration as { verification: unknown }).verification,
      (withoutOracle.configuration as { verification: unknown }).verification,
    );
    assert.deepEqual(
      withOracle.coverage.map((one) => one.verification_ids),
      withoutOracle.coverage.map((one) => one.verification_ids),
    );

    // No verification-commands document was written by the declaration: the
    // repository holds what the fixture wrote, the draft file aside.
    const written = filesAfterBoth.filter((one) => one !== "contract.json");
    assert.deepEqual(written, [
      "README.md",
      DECLARED_ORACLE_PATH,
      "specs/001-oracle/plan.md",
      "specs/001-oracle/spec.md",
      "specs/001-oracle/tasks.md",
    ]);
    assert.ok(statSync(join(repo, "contract.json")).isFile());
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("with the switch off a declaration pins nothing: the contract equals the one of the plan without it", () => {
  const repo = aRepository();
  try {
    const offWithTheDeclaration = completed(repo, false);
    writeFileSync(join(repo, "specs", "001-oracle", "plan.md"), planText(false), "utf8");
    const offWithout = completed(repo, false);
    assert.equal("oracles" in offWithTheDeclaration, false);
    assert.deepEqual(withoutTheOracle(offWithTheDeclaration), withoutTheOracle(offWithout));
    // And the switch off leaves today's completion: the same contract as the
    // switch on where no oracle is declared, byte for byte.
    const onWithout = completed(repo, true);
    assert.deepEqual(offWithout, onWithout);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("GUARD at the completion itself: with and without the oracles, the documents and the coverage's verification ids are equal", async () => {
  const { completeDraft } = await import("../../src/contract/draft/complete.ts");
  const { declaredOraclesOf } = await import("../../src/contract/draft/oracles.ts");
  const { StageKindRegistry } = await import("../../src/kinds/registry.ts");
  const { DEFAULT_STAGE_KINDS } = await import("../../src/contract/default-registries.ts");
  const plan = ["# Plan", "", ...DECLARATION].join("\n");
  const declared = declaredOraclesOf(plan, "specs/001-oracle/plan.md");
  assert.equal(declared.length, 1);
  const input = {
    registry: new StageKindRegistry(DEFAULT_STAGE_KINDS, "test"),
    declaredCommands: [
      {
        id: "verify-one",
        argv: ["node", "-e", "process.exit(0)"],
        phase: 1,
        timeLimitMs: 60_000,
        undeclaredBecauseOfScopes: [],
        feature: "001-oracle",
        anchor: "specs/001-oracle/plan.md:3",
      },
    ],
  };
  const draft = {
    id: "c-oracle",
    repository: { root: "/repo" },
    features: [{ slug: "001-oracle", path: "specs/001-oracle" }],
    sources: [],
    inventory: {
      prerequisites: [],
      shell_candidates: [],
      verification_documents: [],
      tasks: [{ id: "T001", phase: 1, source: "tasks.md", text: "make", checked: false }],
      judgment: { items: [], answers: [] },
    },
    stages: [],
    coverage: [],
    findings: [],
  } as never;
  const plain = completeDraft({ ...input, draft });
  const withOracle = completeDraft({ ...input, draft, declaredOracles: declared });
  assert.deepEqual(withOracle.documents, plain.documents);
  assert.deepEqual(withOracle.draft.coverage, plain.draft.coverage);
  assert.deepEqual(withOracle.draft.stages, plain.draft.stages);
  assert.equal((withOracle.draft as { oracles?: unknown[] }).oracles?.length, 1);
  assert.equal("oracles" in plain.draft, false);
});
