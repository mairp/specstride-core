/**
 * T175 — THE RULE DATA'S HASH IS THE PINNED HASH (spec 155, US8; F155-FR-063;
 * F152-FR-017).
 *
 * The fixture exemption is engine rule data: one rule in
 * `packages/kernel/data/commit-gate/engine-v1.json`. F152-FR-017 pins the rule
 * data by hash in two places, and the rule of feature 155 is inside both:
 *
 *  - the run record of a launch (`commitGateRulesHash`, the canonical record
 *    hash `hashOfCommitGateRules` answers over the engine document);
 *  - the launch contract's source inventory, which enters the engine file as a
 *    source of kind `commit-gate-rules` on the content hash of its bytes.
 *
 * The witness is independent of the reader: the hashes are recomputed here
 * from the FILE (SHA-256 over its bytes; the canonical record hash over the
 * document the file holds), and the same document with the rule
 * `cg-fixture-exempt` taken out is hashed the same way. The rule's presence
 * moves the pinned hash: a run launched on this data is pinned to it, and a
 * change of the rule is a changed source (F152-FR-017, CQ-152-06 A) whether
 * the switch `commitGate.fixtureExemption` is on or off.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { contentHash } from "../src/hasher/index.ts";
import {
  FIXTURE_EXEMPT_RULE,
  ENGINE_COMMIT_GATE_RULES_FILE,
  hashOfCommitGateRules,
  loadEngineCommitGateRules,
  parseCommitGateRules,
  type CommitGateRules,
} from "../src/redactor/commit-gate-rules.ts";
import { inventorySources } from "../../pipeline/src/contract/inventory/sources.ts";

/** The repository root: three levels up from this file. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..", "..", "..");

/** The engine file as the launch contract names it, repository-relative. */
const ENGINE_FILE_RELATIVE = "packages/kernel/data/commit-gate/engine-v1.json";

/** The document the shipped file holds. */
const TEXT = readFileSync(ENGINE_COMMIT_GATE_RULES_FILE, "utf8");
const DOCUMENT = JSON.parse(TEXT) as { rules: unknown[]; version: string };

/** The same document without the rule of feature 155. */
const WITHOUT_THE_RULE: CommitGateRules = parseCommitGateRules(
  JSON.stringify({
    ...DOCUMENT,
    rules: DOCUMENT.rules.filter((rule) => (rule as { rule: string }).rule !== FIXTURE_EXEMPT_RULE),
  }),
  "engine",
);

test("T175 the engine document holds exactly one cg-fixture-exempt rule, and its version moved", () => {
  const rules = DOCUMENT.rules.filter(
    (rule) => (rule as { rule: string }).rule === FIXTURE_EXEMPT_RULE,
  );
  assert.equal(rules.length, 1);
  assert.equal(DOCUMENT.version, "1.1.0", "a rule added is a minor version of the data");
});

test("T175 the run record's pinned hash is the canonical hash of the document, recomputed from the file", () => {
  const engine = loadEngineCommitGateRules();
  const pinned = hashOfCommitGateRules(engine, null);
  // An independent recomputation: the canonical record hash the kernel names,
  // over the document read from the file — not the loader's object.
  const again = hashOfCommitGateRules(parseCommitGateRules(TEXT, "engine"), null);
  assert.equal(pinned, again);
  assert.match(pinned, /^[0-9a-f]{64}$/u);
  // The same hash, recomputed by hand from the canonical text.
  assert.equal(
    pinned,
    contentHash(canonicalTextOf({ engine: parseCommitGateRules(TEXT, "engine"), project: null })),
    "the pinned hash is SHA-256 over the canonical record text of {engine, project:null}",
  );
});

test("T175 the rule's presence changes the run record's pinned hash", () => {
  const withTheRule = hashOfCommitGateRules(loadEngineCommitGateRules(), null);
  const withoutTheRule = hashOfCommitGateRules(WITHOUT_THE_RULE, null);
  assert.notEqual(withTheRule, withoutTheRule, "taking the rule out moves the pinned hash");
  // The negative control: the rest of the document is the same, rule for rule.
  const shipped = loadEngineCommitGateRules().rules;
  assert.deepEqual(
    shipped.filter((rule) => rule.rule !== FIXTURE_EXEMPT_RULE).map((rule) => rule.rule),
    WITHOUT_THE_RULE.rules.map((rule) => rule.rule),
  );
  assert.equal(shipped.length, WITHOUT_THE_RULE.rules.length + 1);
});

test("T175 the launch contract's inventory pins the engine file's content hash, and the rule moves it", () => {
  // The independent read path: the launch contract's source inventory over
  // the repository, as the derive builds it (F107-FR-001; T144 of 152).
  const inventory = inventorySources({
    root: REPOSITORY_ROOT,
    featureDirs: [],
  });
  const entry = inventory.find((source) => source.path === ENGINE_FILE_RELATIVE);
  assert.ok(entry, `the inventory holds ${ENGINE_FILE_RELATIVE}`);
  assert.equal(entry.kind, "commit-gate-rules");
  // Its hash is the content hash of the file's bytes, recomputed here.
  assert.equal(entry.sha256, createHash("sha256").update(TEXT, "utf8").digest("hex"));
  assert.equal(entry.sha256, contentHash(TEXT));
  // The same file without the rule hashes differently: the rule of 155 is
  // inside what the launch contract pins.
  const withoutText =
    JSON.stringify(
      {
        ...DOCUMENT,
        rules: DOCUMENT.rules.filter(
          (rule) => (rule as { rule: string }).rule !== FIXTURE_EXEMPT_RULE,
        ),
      },
      null,
      2,
    ) + "\n";
  assert.notEqual(entry.sha256, contentHash(withoutText));
});

/**
 * The canonical record text of the kernel's hasher (`canonicalRecordHash`
 * adds one line end before hashing): `{engine, project}` with keys sorted.
 */
function canonicalTextOf(record: unknown): string {
  const canonical = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(canonical)
      : value !== null && typeof value === "object"
        ? Object.fromEntries(
            Object.keys(value as object)
              .sort()
              .map((key) => [key, canonical((value as Record<string, unknown>)[key])]),
          )
        : value;
  return JSON.stringify(canonical(record)) + "\n";
}
