/**
 * T133 — the source of the signature of unmet criteria of spec 155 (US5;
 * F155-FR-046, -047, -003; CQ-155-06 A).
 *
 * `signatureSourceOf(facts)` is the decision of the pure table
 * `SIGNATURE_SOURCE_TABLE` (`packages/core/data/signature-source-table.json`,
 * point `recovery.signature-source`), row by row:
 *
 * - DS-0: the switch off → `as-is`, whatever the kind and the notice hold;
 * - DS-3: no gate death (a critic rejection, a commit-blocked approval, a
 *   malformed reply) → `as-is`: F101-FR-019 unchanged (F155-FR-047);
 * - DS-1: a gate death whose notice yields failing test ids → `test-ids`;
 * - DS-2: a gate death with none → `all-tasks` (the fallback and its event).
 *
 * Every decision names its rule id (F155-FR-003), the table is loaded through
 * the house loader of the kernel, and all eight facts of the three signals are
 * walked: no combination is left without a decision.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { SIGNATURE_SOURCE_TABLE } from "../src/gate/tables-155.ts";
import {
  SIGNATURE_SOURCE_POINT,
  type SignatureSourceFacts,
  signatureSourceOf,
} from "../src/gate/signature-source.ts";

const ALL: Facts = Object.freeze({ switchOn: true, kind: "gate-failed", noticeYieldsIds: true });
type Facts = SignatureSourceFacts;

test("T133 DS-0: with the switch off the source is as-is, whatever the kind and the notice hold", () => {
  for (const kind of ["gate-failed", "rejected", "malformed", "commit-blocked"] as const) {
    for (const noticeYieldsIds of [true, false]) {
      assert.deepEqual(signatureSourceOf({ switchOn: false, kind, noticeYieldsIds }), {
        source: "as-is",
        ruleId: "DS-0",
      });
    }
  }
});

test("T133 DS-1: a gate death whose notice yields failing test ids gives test-ids (F155-FR-046)", () => {
  assert.deepEqual(signatureSourceOf(ALL), { source: "test-ids", ruleId: "DS-1" });
});

test("T133 DS-2: a gate death whose notice yields no failing test id gives all-tasks (the fallback)", () => {
  assert.deepEqual(signatureSourceOf({ ...ALL, noticeYieldsIds: false }), {
    source: "all-tasks",
    ruleId: "DS-2",
  });
});

test("T133 DS-3: no gate death keeps F101-FR-019's form, with or without ids in the notice (F155-FR-047)", () => {
  for (const kind of ["rejected", "malformed", "commit-blocked"] as const) {
    for (const noticeYieldsIds of [true, false]) {
      assert.deepEqual(signatureSourceOf({ ...ALL, kind, noticeYieldsIds }), {
        source: "as-is",
        ruleId: "DS-3",
      });
    }
  }
});

test("T133 the decision is the table's: every row id is a row of the shipped table, in its order", () => {
  const rows = (
    SIGNATURE_SOURCE_TABLE as {
      rows: Record<string, readonly { readonly ruleId: string; readonly choice: string }[]>;
    }
  ).rows[SIGNATURE_SOURCE_POINT];
  assert.deepEqual(
    rows.map((row) => row.ruleId),
    ["DS-0", "DS-3", "DS-1", "DS-2"],
  );
  assert.deepEqual([...new Set(rows.map((row) => row.choice))].sort(), [
    "all-tasks",
    "as-is",
    "test-ids",
  ]);
  // Every decision the function gives is one of the table's rows.
  for (const switchOn of [true, false])
    for (const kind of ["gate-failed", "rejected"] as const)
      for (const noticeYieldsIds of [true, false]) {
        const decision = signatureSourceOf({ switchOn, kind, noticeYieldsIds });
        assert.ok(
          rows.some((row) => row.ruleId === decision.ruleId && row.choice === decision.source),
          `${JSON.stringify(decision)} is a row of the table`,
        );
      }
});

test("T133 the source never is a hash of the digest's text (F155-FR-046)", () => {
  for (const noticeYieldsIds of [true, false]) {
    const { source } = signatureSourceOf({ ...ALL, noticeYieldsIds });
    assert.equal(source.startsWith("text:"), false);
  }
});
