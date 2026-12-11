/**
 * T155 (feature 155, US6, F155-FR-055, F155-FR-008) — a plan's oracle
 * declaration gives an `oracles[]` entry of the completed draft
 * (`specstride.oracle-declaration/1`): the hash of the expected content the
 * plan DECLARES, taken through the canonical hasher, and the line of the plan
 * the declaration stands on. T156/T157 are the code this test was red for.
 *
 * The expected content is declared data of the plan: the hash is computed
 * from it, never copied from the plan, and the oracle's path joins the
 * contract's `sources[]` (T157), so that a change of the file is a change of
 * a declared source.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

import Ajv2020 from "ajv/dist/2020.js";
import { completeDraft, type DeclaredOracle } from "../../src/contract/draft/complete.ts";
import {
  declaredOraclesOf,
  DECLARED_ORACLE_DECLARATION_SCHEMA,
  DECLARED_ORACLE_SOURCE_KIND,
} from "../../src/contract/draft/oracles.ts";
import { hashContent } from "../../src/contract/kernel.ts";
import { StageKindRegistry } from "../../src/kinds/registry.ts";
import { DEFAULT_STAGE_KINDS } from "../../src/contract/default-registries.ts";
import oracleSchema from "@specstride/contracts/schemas/155/oracle-declaration.schema.json" with { type: "json" };

const PLAN_PATH = "specs/001-oracle/plan.md";
const EXPECTED = '{"answer": 42}\n';
const PLAN = [
  "# Implementation Plan: Oracle",
  "",
  "### The oracle of T001",
  "<!-- specstride: oracle: T001 path: oracles/expected.json -->",
  "```json",
  '{"answer": 42}',
  "```",
  "",
].join("\n");

function aDraft(
  declaredOracles: readonly DeclaredOracle[],
  sources: readonly Record<string, unknown>[] = [],
) {
  return {
    draft: {
      id: "c-oracle",
      repository: { root: "/repo" },
      features: [{ slug: "001-oracle", path: "specs/001-oracle" }],
      sources,
      inventory: {
        prerequisites: [],
        shell_candidates: [],
        verification_documents: [],
        tasks: [
          {
            id: "T001",
            phase: 1,
            source: `${PLAN_PATH}#L8`,
            text: "match the oracle",
            checked: false,
          },
        ],
        judgment: { items: [], answers: [] },
      },
      stages: [],
      coverage: [
        {
          id: "cov-T001",
          kind: "implementation",
          timing: "specstride-phase:1",
          producer: "unassigned",
          disposition: "unresolved",
          rationale: "",
          source: { anchor: "T001", line: 8, path: "tasks.md" },
          stage_ids: [],
          verification_ids: [],
          evidence: [],
        },
      ],
      findings: [],
    } as never,
    registry: new StageKindRegistry(DEFAULT_STAGE_KINDS, "test"),
    declaredCommands: [],
    declaredOracles,
  };
}

test("a plan's declaration is one oracle: the declared content, its line, the pinned record's shape", () => {
  const declared = declaredOraclesOf(PLAN, PLAN_PATH);
  assert.equal(declared.length, 1);
  assert.deepEqual(declared[0], {
    taskId: "T001",
    path: "oracles/expected.json",
    expectedContent: EXPECTED,
    declaredAt: { path: PLAN_PATH, line: 4 },
  });
  // The hash is the kernel's, over the declared content.
  assert.equal(hashContent(EXPECTED).length, 64);
});

test("the completed draft holds `oracles[]`: the record validates against the 155 schema and pins the declared hash", () => {
  const declared = declaredOraclesOf(PLAN, PLAN_PATH);
  const completed = completeDraft(
    aDraft(declared.map((one) => ({ ...one, file: { sha256: hashContent(EXPECTED), lines: 1 } }))),
  ).draft as { oracles?: readonly Record<string, unknown>[] };
  assert.ok(Array.isArray(completed.oracles), "the completed draft carries `oracles[]`");
  assert.equal(completed.oracles?.length, 1);
  const [oracle] = completed.oracles ?? [];
  assert.deepEqual(oracle, {
    schema: DECLARED_ORACLE_DECLARATION_SCHEMA,
    taskId: "T001",
    path: "oracles/expected.json",
    expectedSha256: hashContent(EXPECTED),
    declaredAt: { path: PLAN_PATH, line: 4 },
  });
  const validate = new Ajv2020({ strict: true }).compile(oracleSchema);
  assert.ok(validate(oracle), JSON.stringify(validate.errors));
});

test("the pinned hash is the DECLARED content's: a file that differs is pinned by what the plan says, never by the file", () => {
  const declared = declaredOraclesOf(PLAN, PLAN_PATH);
  const completed = completeDraft(
    aDraft(
      declared.map((one) => ({
        ...one,
        file: { sha256: hashContent('{"answer": 41}\n'), lines: 1 },
      })),
    ),
  ).draft as { oracles?: readonly { expectedSha256: string }[] };
  assert.equal(completed.oracles?.[0]?.expectedSha256, hashContent(EXPECTED));
  assert.notEqual(completed.oracles?.[0]?.expectedSha256, hashContent('{"answer": 41}\n'));
});

test("no declaration, no `oracles[]`: the draft is the completion of today, key absent", () => {
  const completed = completeDraft(aDraft([])).draft as Record<string, unknown>;
  assert.equal("oracles" in completed, false);
});

test("T157: each oracle path is a declared source of the contract, with its content hash and line count", () => {
  const declared = declaredOraclesOf(PLAN, PLAN_PATH);
  const base = [{ path: PLAN_PATH, kind: "plan", sha256: "a".repeat(64), lines: 9 }];
  const completed = completeDraft(
    aDraft(
      declared.map((one) => ({ ...one, file: { sha256: "b".repeat(64), lines: 1 } })),
      base,
    ),
  ).draft as { sources: readonly Record<string, unknown>[] };
  assert.deepEqual(completed.sources, [
    ...base,
    {
      path: "oracles/expected.json",
      kind: DECLARED_ORACLE_SOURCE_KIND,
      sha256: "b".repeat(64),
      lines: 1,
    },
  ]);
  // A path already among the sources (a file the inventory reads) is not repeated.
  const twice = completeDraft(
    aDraft(
      declared.map((one) => ({ ...one, file: { sha256: "b".repeat(64), lines: 1 } })),
      [
        ...base,
        { path: "oracles/expected.json", kind: "contract", sha256: "c".repeat(64), lines: 1 },
      ],
    ),
  ).draft as { sources: readonly Record<string, unknown>[] };
  assert.equal(twice.sources.length, 2);
});

test("a declaration whose task is not in the inventory is a WARNING naming its line, and is pinned nowhere", () => {
  const declared = declaredOraclesOf(
    PLAN.replace("oracle: T001 path", "oracle: T999 path"),
    PLAN_PATH,
  );
  const completed = completeDraft(
    aDraft(declared.map((one) => ({ ...one, file: { sha256: "b".repeat(64), lines: 1 } }))),
  ).draft as {
    oracles?: unknown[];
    sources: readonly unknown[];
    findings: readonly Record<string, unknown>[];
  };
  assert.equal(completed.oracles, undefined);
  assert.equal(completed.sources.length, 0);
  const warning = completed.findings.find((one) => one.id === "oracle-task-unknown");
  assert.ok(warning, "the warning is written");
  assert.equal(warning?.severity, "warning");
  assert.equal(warning?.status, "open");
  assert.deepEqual(warning?.source, { anchor: "T999", line: 4, path: PLAN_PATH });
});

test("the declaration a plan cannot state declares nothing: no fence under the comment, a fence never closed, a path outside the repository", () => {
  const noFence = "<!-- specstride: oracle: T001 path: oracles/expected.json -->\nnot a fence\n";
  assert.deepEqual(declaredOraclesOf(noFence, PLAN_PATH), []);
  const unclosed = "<!-- specstride: oracle: T001 path: oracles/expected.json -->\n```json\n{}\n";
  assert.deepEqual(declaredOraclesOf(unclosed, PLAN_PATH), []);
  const outside =
    "<!-- specstride: oracle: T001 path: ../elsewhere/expected.json -->\n```json\n{}\n```\n";
  assert.deepEqual(declaredOraclesOf(outside, PLAN_PATH), []);
  assert.deepEqual(declaredOraclesOf("", PLAN_PATH), []);
});

test("the pinned hash is the hash of the file on disk when the file is what the plan declares (the fixture's situation)", () => {
  const repo = mkdtempSync(join(tmpdir(), "oracle-155-"));
  try {
    execFileSync("git", ["init", "-q"], { cwd: repo });
    const feature = join(repo, "specs", "001-oracle");
    mkdirSync(join(repo, "oracles"), { recursive: true });
    mkdirSync(feature, { recursive: true });
    writeFileSync(join(repo, "oracles", "expected.json"), EXPECTED, "utf8");
    writeFileSync(join(feature, "plan.md"), PLAN, "utf8");
    // The witness reads the file back from disk: the pinned hash could only
    // exist because the plan declares THIS content.
    const [declared] = declaredOraclesOf(readFileSync(join(feature, "plan.md"), "utf8"), PLAN_PATH);
    assert.ok(declared);
    const completed = completeDraft(
      aDraft([
        {
          ...declared,
          file: {
            sha256: hashContent(readFileSync(join(repo, "oracles", "expected.json"))),
            lines: 1,
          },
        },
      ]),
    ).draft as {
      oracles: readonly { expectedSha256: string }[];
      sources: readonly { sha256: string }[];
    };
    assert.equal(
      completed.oracles[0]?.expectedSha256,
      hashContent(readFileSync(join(repo, "oracles", "expected.json"))),
    );
    assert.equal(completed.sources[0]?.sha256, completed.oracles[0]?.expectedSha256);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});
