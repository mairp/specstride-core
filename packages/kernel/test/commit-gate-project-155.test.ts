/**
 * T177 — A GUARD TEST: A PROJECT RULE MAY STILL ONLY ADD A BLOCK (spec 155,
 * US8; F155-FR-063, F155-FR-010).
 *
 * The fixture exemption widened the ENGINE's rule data with a scoped exempt
 * rule (F155-FR-063, data-model.md D12). The guard pins what that did not
 * change (F152-FR-018, T137 of feature 152): a project's
 * `specstride.commit-gate.json` may add a BLOCK and nothing else.
 *
 *  - an `exempt` rule of the project is refused — the plain one, and the new
 *    scoped one (`shapes`, `paths`, `never`) in particular: a project file
 *    must not switch the exemption on for paths of its own, nor widen it;
 *  - an id of the `cg-` namespace, a fail-closed match and a rule that repeats
 *    an engine id are refused, as today;
 *  - the one thing a project may do still works: a block rule of its own is
 *    in force after the engine's rules (the positive control);
 *  - at a launch each refusal is the refusal of the launch: exit 3, naming
 *    the project FILE (`commitGateRulesForTheLaunch`, core).
 *
 * With the switch `commitGate.fixtureExemption` on or off, the refusals are
 * the same: the exemption is read from the ENGINE's data only.
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  CommitGateRulesError,
  FIXTURE_EXEMPT_RULE,
  blockingRuleOf,
  isScopedExemptRule,
  loadEngineCommitGateRules,
  loadProjectCommitGateRules,
  mergeCommitGateRules,
  parseCommitGateRules,
} from "../src/redactor/commit-gate-rules.ts";
import { commitGateRulesForTheLaunch } from "../../core/src/post-approval/commit-gate-launch.ts";

const EXEMPTION_ON = { fixtureExemption: true } as const;
const EXEMPTION_OFF = { fixtureExemption: false } as const;

/** A block rule of the project's own: the one thing a project may add. */
const PROJECT_BLOCK = {
  rule: "proj-bearer",
  owner: "314",
  requirement: "F314-FR-001",
  reason: "a value of the shape of the credential pattern bearer must not be committed",
  effect: "block",
  match: { pattern: "bearer" },
} as const;

/** The scoped exempt rule of the engine data, as the shipped file holds it. */
const ENGINE_SCOPED = loadEngineCommitGateRules().rules.find(
  (rule) => rule.rule === FIXTURE_EXEMPT_RULE,
);
assert.ok(
  ENGINE_SCOPED && isScopedExemptRule(ENGINE_SCOPED),
  "the engine data holds the scoped rule",
);

/** A project document of the given rules. */
function projectTextOf(rules: readonly unknown[]): string {
  return JSON.stringify({
    schema: "specstride.commit-gate-rules/1",
    version: "1.0.0",
    rules,
  });
}

/** The refusal of a project document, or `null` where it is accepted. */
function refusalOf(rules: readonly unknown[]): CommitGateRulesError | null {
  try {
    parseCommitGateRules(projectTextOf(rules), "project");
    return null;
  } catch (error) {
    return error instanceof CommitGateRulesError ? error : null;
  }
}

test("T177 a project rule with effect `exempt` is refused: the plain one", () => {
  const refusal = refusalOf([{ ...PROJECT_BLOCK, effect: "exempt" }]);
  assert.ok(refusal, "an exempt rule of the project is refused");
  assert.equal(refusal.origin, "project");
  assert.equal(refusal.path, "rules[0].effect");
  assert.match(refusal.message, /may only add a block/u);
});

test("T177 a project rule with the scoped exempt form (`shapes`, `paths`, `never`) is refused", () => {
  // The engine's own scoped rule, copied verbatim into a project file under
  // the project's own id: the carve-out is the engine's alone.
  const { rule: _engineId, ...scoped } = ENGINE_SCOPED;
  void _engineId;
  const refusal = refusalOf([{ ...scoped, rule: "proj-fixture-exempt" }, PROJECT_BLOCK]);
  assert.ok(refusal, "a scoped exempt rule of the project is refused");
  assert.equal(refusal.origin, "project");
  assert.equal(
    refusal.path,
    "rules[0].effect",
    "refused as an exempt rule, before its fields are read",
  );
  // Under the engine's id it is refused too, and as the engine's namespace.
  const shadow = refusalOf([ENGINE_SCOPED]);
  assert.ok(shadow);
  assert.equal(shadow.path, "rules[0].effect");
  // Read as a project FILE the refusal names the file, as today.
  const root = projectRootOf([{ ...scoped, rule: "proj-fixture-exempt" }]);
  try {
    assert.throws(
      () => loadProjectCommitGateRules(root, readTextOf),
      (error: unknown) =>
        error instanceof CommitGateRulesError &&
        error.path === join(root, "specstride.commit-gate.json") &&
        /may only add a block/u.test(error.message),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("T177 the refusals of today stand: a `cg-` id, a fail-closed match, a repeated engine id", () => {
  const engineId = refusalOf([{ ...PROJECT_BLOCK, rule: "cg-bearer" }]);
  assert.ok(engineId);
  assert.equal(engineId.path, "rules[0].rule");
  assert.match(engineId.message, /cg-.*namespace/u);

  const unreadable = refusalOf([
    { ...PROJECT_BLOCK, match: { unreadable: true }, effect: "block" },
  ]);
  assert.ok(unreadable);
  assert.equal(unreadable.path, "rules[0].match");

  const unmatched = refusalOf([{ ...PROJECT_BLOCK, match: { unmatched: true }, effect: "block" }]);
  assert.ok(unmatched);

  // A project rule that repeats an engine id is refused at the merge: it
  // would shadow the engine's rule. (One under an engine's `cg-` name is
  // already refused at the parse, above; this is the merge's own defence.)
  const engine = loadEngineCommitGateRules();
  const repeat = parseCommitGateRules(
    projectTextOf([{ ...PROJECT_BLOCK, rule: "cg-sk-prefix" }]),
    "engine",
  );
  assert.throws(
    () => mergeCommitGateRules(engine, repeat),
    (error: unknown) =>
      error instanceof CommitGateRulesError && /repeats an id of the engine/u.test(error.message),
  );
  // The scoped rule copied under the engine's id cannot even enter a document
  // of its own: its `shapes` name rules the document does not hold.
  assert.throws(
    () => parseCommitGateRules(projectTextOf([ENGINE_SCOPED]), "engine"),
    (error: unknown) =>
      error instanceof CommitGateRulesError &&
      error.path === "rules[0].shapes" &&
      /is no block rule of this document/u.test(error.message),
  );
});

test("T177 the positive control: a block rule of the project is in force after the engine's", () => {
  const project = parseCommitGateRules(projectTextOf([PROJECT_BLOCK]), "project");
  const merged = mergeCommitGateRules(loadEngineCommitGateRules(), project);
  assert.equal(merged.rules.length, loadEngineCommitGateRules().rules.length + 1);
  assert.equal(merged.rules[merged.rules.length - 1]?.rule, "proj-bearer");
  // …and the project's rule blocks as a block does, with the exemption on or
  // off: outside the fixture paths.
  for (const exemption of [EXEMPTION_OFF, EXEMPTION_ON]) {
    assert.equal(
      blockingRuleOf(
        { matched: "pattern", pattern: "bearer", file: "src/cgate/token.ts" },
        merged,
        exemption,
      ),
      "cg-bearer",
    );
  }
  // A project rule never exempts. Under a test path the bearer shape is
  // blocked with the exemption off, and exempt with it on — through the
  // ENGINE's scoped rule, the only one in force, never through the project's.
  assert.equal(
    blockingRuleOf(
      { matched: "pattern", pattern: "bearer", file: "test/fixtures/token.txt" },
      merged,
      EXEMPTION_OFF,
    ),
    "cg-bearer",
  );
  assert.equal(
    blockingRuleOf(
      { matched: "pattern", pattern: "bearer", file: "test/fixtures/token.txt" },
      merged,
      EXEMPTION_ON,
    ),
    null,
  );
  const scopedInForce = merged.rules.filter(isScopedExemptRule).map((rule) => rule.rule);
  assert.deepEqual(scopedInForce, [FIXTURE_EXEMPT_RULE]);
});

test("T177 at a launch each refusal refuses the launch (exit 3) and names the project file", () => {
  for (const rules of [
    [{ ...PROJECT_BLOCK, effect: "exempt" }],
    [ENGINE_SCOPED],
    [{ ...PROJECT_BLOCK, rule: "cg-bearer" }],
  ]) {
    const root = projectRootOf(rules);
    try {
      const atLaunch = commitGateRulesForTheLaunch(root, (path) => readTextOf(path));
      assert.equal(atLaunch.ok, false, `the launch is refused for ${JSON.stringify(rules[0])}`);
      assert.ok(!atLaunch.ok);
      assert.equal(atLaunch.exitCode, 3);
      assert.ok(
        atLaunch.file.endsWith("specstride.commit-gate.json"),
        `the refusal names the project file: ${atLaunch.file}`,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }
  // The positive control at the launch: the block rule alone launches.
  const root = projectRootOf([PROJECT_BLOCK]);
  try {
    const atLaunch = commitGateRulesForTheLaunch(root, (path) => readTextOf(path));
    assert.ok(atLaunch.ok);
    assert.equal(atLaunch.project?.rules.length, 1);
    const inForce = atLaunch.rules.rules;
    assert.equal(inForce[inForce.length - 1]?.rule, "proj-bearer");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/** A project root holding the given rules in `specstride.commit-gate.json`. */
function projectRootOf(rules: readonly unknown[]): string {
  const root = mkdtempSync(join(tmpdir(), "commit-gate-project-155-"));
  writeFileSync(join(root, "specstride.commit-gate.json"), projectTextOf(rules));
  return root;
}

/** The text of a file, or undefined where it cannot be read. */
function readTextOf(path: string): string | undefined {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
}
