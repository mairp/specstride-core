/**
 * T172 — THE FIXTURE EXEMPTION OF THE COMMIT GATE, FE-1 TO FE-3 (spec 155,
 * US8; F155-FR-063; CQ-155-08, form A).
 *
 * The exemption is ENGINE RULE DATA (D12 of data-model.md): one rule of
 * `packages/kernel/data/commit-gate/engine-v1.json`, `cg-fixture-exempt`,
 * with effect `exempt`, the `cg-*` rules it exempts in `shapes`, the test and
 * fixture paths in `paths`, and `registered-secret` in `never`. It is read
 * ONLY where `commitGate.fixtureExemption` is on; with the switch off every
 * hit is decided as today.
 *
 * The three shapes are the fixture's (FX-155-CGATE), assembled at run time
 * from parts, so this file never holds a secret-shaped literal:
 *
 *   FE-1  a hit matched as a registered secret, under a test path → BLOCKED;
 *   FE-2  a `cg-*` shape under a test or fixture path → EXEMPT (`null`);
 *   FE-3  the same shape outside those paths (`src/`), or the switch off
 *         → BLOCKED by the shape's own rule, as today.
 *
 * The hits are the kernel scan's own (`scanCommitFiles`, the same unit the
 * engine's gate reads): files on disk, read, never written.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  blockingRuleOf,
  loadEngineCommitGateRules,
  type CommitGateHit,
  type CommitGateRules,
} from "../src/redactor/commit-gate-rules.ts";
import { createRedactor } from "../src/redactor/redactor.ts";
import { registerAtUse } from "../src/redactor/register.ts";
import { scanCommitFiles } from "../src/redactor/scan.ts";

/** The shape of FX-155-CGATE, from its parts (never a literal in this file). */
const SHAPE = ["sk", "fixture", "0".repeat(32)].join("-");
/** A value that matches no pattern of the set, registered by the test. */
const REGISTERED = ["zq", "registered", "by", "the", "test"].join("-");

const TEST_PATHS = [
  "test/fixtures/token.txt",
  "tests/fixtures/token.spec.ts",
  "src/cgate/token.test.ts",
];
const SRC_PATH = "src/cgate/token.ts";
const REGISTERED_PATH = "test/fixtures/registered.txt";

/** The files of the fixture on disk, under a private root. */
function treeOf(): string {
  const root = mkdtempSync(join(tmpdir(), "commit-gate-exempt-155-"));
  const put = (file: string, text: string): void => {
    mkdirSync(join(root, file, ".."), { recursive: true });
    writeFileSync(join(root, file), `${text}\n`);
  };
  for (const file of TEST_PATHS) put(file, `value = "${SHAPE}"`);
  put(SRC_PATH, `export const TOKEN = "${SHAPE}";`);
  put(REGISTERED_PATH, REGISTERED);
  return root;
}

/** The hits of the kernel's scan over files of the tree, with one secret registered. */
function hitsOf(root: string, files: readonly string[]): readonly CommitGateHit[] {
  const redactor = createRedactor();
  registerAtUse(redactor, REGISTERED);
  return scanCommitFiles(files, { root, redactor }).hits;
}

/** The reading of the switch the gate is handed. */
const EXEMPTION_ON = { fixtureExemption: true } as const;
const EXEMPTION_OFF = { fixtureExemption: false } as const;

const rules: CommitGateRules = loadEngineCommitGateRules();

test("T172 FE-2: a cg-* shape under a test or fixture path is exempt, and the rule data names it", () => {
  const root = treeOf();
  try {
    const hits = hitsOf(root, TEST_PATHS);
    assert.equal(hits.length, TEST_PATHS.length, "one hit per file of the fixture");
    for (const hit of hits) {
      assert.equal(hit.matched, "pattern");
      assert.equal(hit.pattern, "sk-prefix");
      // The negative control: without the switch the same hit is blocked.
      assert.equal(blockingRuleOf(hit, rules, EXEMPTION_OFF), "cg-sk-prefix");
      // FE-2 — exempt.
      assert.equal(blockingRuleOf(hit, rules, EXEMPTION_ON), null);
    }
    const data = JSON.parse(
      readFileSync(new URL("../data/commit-gate/engine-v1.json", import.meta.url), "utf8"),
    ) as { rules: Array<Record<string, unknown>> };
    const rule = data.rules.find((one) => one.rule === "cg-fixture-exempt");
    assert.ok(rule, "the engine data holds the rule cg-fixture-exempt");
    assert.equal(rule.effect, "exempt");
    assert.equal(rule.owner, "155");
    assert.equal(rule.requirement, "F155-FR-063");
    assert.deepEqual(rule.never, "registered-secret");
    assert.ok(Array.isArray(rule.shapes) && (rule.shapes as string[]).includes("cg-sk-prefix"));
    assert.ok(Array.isArray(rule.paths) && (rule.paths as string[]).length > 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("T172 FE-3: the same shape under src/ is blocked with the switch on", () => {
  const root = treeOf();
  try {
    // The fixture's line has two hits: the shape, and today's carve-out of
    // ordinary code (`key-name-then-value`), which exempts on its own.
    const hits = hitsOf(root, [SRC_PATH]);
    assert.deepEqual(hits.map((one) => one.pattern).sort(), ["key-name-then-value", "sk-prefix"]);
    const hit = hits.find((one) => one.pattern === "sk-prefix");
    assert.ok(hit);
    assert.equal(blockingRuleOf(hit, rules, EXEMPTION_OFF), "cg-sk-prefix");
    assert.equal(blockingRuleOf(hit, rules, EXEMPTION_ON), "cg-sk-prefix");
    // The file is still on disk, unchanged: the decision is the gate's to act on.
    assert.ok(readFileSync(join(root, SRC_PATH), "utf8").includes(SHAPE));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("T172 FE-1: a registered secret under a test path is blocked with the switch on", () => {
  const root = treeOf();
  try {
    const [hit, ...more] = hitsOf(root, [REGISTERED_PATH]);
    assert.equal(more.length, 0);
    assert.ok(hit);
    assert.equal(hit.matched, "registered-secret");
    assert.equal(blockingRuleOf(hit, rules, EXEMPTION_OFF), "cg-registered-secret");
    assert.equal(blockingRuleOf(hit, rules, EXEMPTION_ON), "cg-registered-secret");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("T172 the whole fixture: blocked off, exempt on, and the blocks that stay name their rules", () => {
  const root = treeOf();
  try {
    const files = [...TEST_PATHS, SRC_PATH, REGISTERED_PATH];
    const hits = hitsOf(root, files);
    const decisions = (exemption: typeof EXEMPTION_ON | typeof EXEMPTION_OFF): string[] =>
      hits.flatMap((hit) => {
        const rule = blockingRuleOf(hit, rules, exemption);
        return rule === null ? [] : [`${rule} ${hit.file}`];
      });
    assert.deepEqual(decisions(EXEMPTION_OFF).sort(), [
      "cg-registered-secret test/fixtures/registered.txt",
      "cg-sk-prefix src/cgate/token.test.ts",
      "cg-sk-prefix src/cgate/token.ts",
      "cg-sk-prefix test/fixtures/token.txt",
      "cg-sk-prefix tests/fixtures/token.spec.ts",
    ]);
    assert.deepEqual(decisions(EXEMPTION_ON).sort(), [
      "cg-registered-secret test/fixtures/registered.txt",
      "cg-sk-prefix src/cgate/token.ts",
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
