/**
 * T037 — the test of `attributionOf(facts)` (spec 155, F155-FR-013, -076).
 *
 * The attribution of a run file to a feature is the pure table
 * `ATTRIBUTION_TABLE` (`packages/core/data/attribution-table.json`, rows
 * RA-1…RA-4 and the default RA-0). On synthetic facts this test checks each
 * row in the spec's order: the feature's link, then the snapshot's tasks
 * path, then the `phase.started` total together with the manifest hash.
 * It also checks the invariant of F155-FR-013 / -076: **a hash match alone never
 * attributes**. Across all 16 combinations of the four facts, `attribute`
 * never comes from the manifest hash alone.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { attributionOf, type AttributionFacts } from "../src/report/attribution.ts";
import { ATTRIBUTION_TABLE } from "../src/report/tables-155.ts";

const NONE: AttributionFacts = {
  linkedOrSoleFeature: false,
  snapshotTasksPathMatches: false,
  phaseTotalMatches: false,
  manifestHashMatches: false,
};

test("RA-1 a run the feature links (or the sole feature's run) is attributed — today's rule", () => {
  const got = attributionOf({ ...NONE, linkedOrSoleFeature: true });
  assert.deepEqual(got, { choice: "attribute", ruleId: "RA-1", reason: null });
  // RA-1 wins over every other fact: the link is the first durable record.
  assert.equal(
    attributionOf({
      linkedOrSoleFeature: true,
      snapshotTasksPathMatches: true,
      phaseTotalMatches: true,
      manifestHashMatches: true,
    }).ruleId,
    "RA-1",
  );
});

test("RA-2 the run's snapshot names the feature's tasks path → attributed", () => {
  assert.deepEqual(attributionOf({ ...NONE, snapshotTasksPathMatches: true }), {
    choice: "attribute",
    ruleId: "RA-2",
    reason: null,
  });
  // The tasks path comes before the phase total and the hash.
  assert.equal(
    attributionOf({
      ...NONE,
      snapshotTasksPathMatches: true,
      phaseTotalMatches: true,
      manifestHashMatches: true,
    }).ruleId,
    "RA-2",
  );
});

test("RA-3 the phase.started total AND the manifest hash match → attributed", () => {
  assert.deepEqual(attributionOf({ ...NONE, phaseTotalMatches: true, manifestHashMatches: true }), {
    choice: "attribute",
    ruleId: "RA-3",
    reason: null,
  });
});

test("RA-4 only the manifest hash matches → skipped, reason hash-alone", () => {
  assert.deepEqual(attributionOf({ ...NONE, manifestHashMatches: true }), {
    choice: "skip-hash-alone",
    ruleId: "RA-4",
    reason: "hash-alone",
  });
});

test("RA-0 nothing matches, or the phase total alone → skipped, reason unattributable", () => {
  const skip = { choice: "skip-unattributable", ruleId: "RA-0", reason: "unattributable" };
  assert.deepEqual(attributionOf(NONE), skip);
  // The phase total alone is not a durable attribution either.
  assert.deepEqual(attributionOf({ ...NONE, phaseTotalMatches: true }), skip);
});

test("F155-FR-013, -076 a hash match alone never attributes, over every combination of the facts", () => {
  let seen = 0;
  for (let bits = 0; bits < 16; bits += 1) {
    const facts: AttributionFacts = {
      linkedOrSoleFeature: (bits & 1) !== 0,
      snapshotTasksPathMatches: (bits & 2) !== 0,
      phaseTotalMatches: (bits & 4) !== 0,
      manifestHashMatches: (bits & 8) !== 0,
    };
    const got = attributionOf(facts);
    // The choice and the rule id are always members of the table.
    assert.ok(
      ATTRIBUTION_TABLE.points["report.attribution"].choices.includes(got.choice),
      `${got.choice} is a choice of the table`,
    );
    assert.ok(
      ["RA-0", "RA-1", "RA-2", "RA-3", "RA-4"].includes(got.ruleId),
      `${got.ruleId} is a rule of the table`,
    );
    if (got.choice !== "attribute") {
      assert.notEqual(got.reason, null, "a skip always carries its reason");
      continue;
    }
    // An attribution is held by a durable record other than the hash:
    // the link, the snapshot's tasks path, or the phase total WITH the hash.
    assert.ok(
      facts.linkedOrSoleFeature ||
        facts.snapshotTasksPathMatches ||
        (facts.phaseTotalMatches && facts.manifestHashMatches),
      `bits=${bits}: attributed only by a durable record (rule ${got.ruleId})`,
    );
    if (
      facts.manifestHashMatches &&
      !facts.linkedOrSoleFeature &&
      !facts.snapshotTasksPathMatches &&
      !facts.phaseTotalMatches
    ) {
      assert.fail(`bits=${bits}: the manifest hash alone attributed a run file`);
    }
    seen += 1;
  }
  // 8 (link) + 4 (tasks path, no link) + 1 (total and hash, nothing else) = 13.
  assert.equal(seen, 13, "13 of the 16 combinations attribute");
});

test("attributionOf is pure: the same facts give the same decision, the facts are not changed", () => {
  const facts = Object.freeze({ ...NONE, manifestHashMatches: true });
  const first = attributionOf(facts);
  for (let i = 0; i < 50; i += 1) assert.deepEqual(attributionOf(facts), first);
});
