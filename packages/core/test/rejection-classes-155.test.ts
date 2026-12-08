/**
 * T046 — the test of `rejectionClassOf(attempt)` (spec 155, F155-FR-014, -005).
 *
 * The source class of one attempt is the pure table `REJECTION_CLASS_TABLE`
 * (`packages/core/data/rejection-class-table.json`, rows RC-1…RC-5 and the
 * default RC-0). This test checks each row on synthetic facts, in the table's
 * order. It checks the order itself: a gate death wins over any verdict, and an
 * approval is `commit-blocked` before it is `approved`. It checks that every
 * combination of the facts gives exactly one class of the closed set, with its
 * rule id, and that no model is consulted (F155-FR-005: the class is a function
 * of the four durable facts alone). It also checks `classCountsOf` per run and
 * per phase with `unclassified`, and `attemptFactsOf`, which reads the facts from
 * the notices and the events.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  REJECTION_CLASSES,
  attemptFactsOf,
  classCountsOf,
  noticeKindOf,
  rejectionClassOf,
  type RejectionClassFacts,
} from "../src/report/rejection-classes.ts";
import { REJECTION_CLASS_TABLE } from "../src/report/tables-155.ts";

const NONE: RejectionClassFacts = {
  endedGateFailed: false,
  verdict: "none",
  commitBlocked: false,
  committed: false,
};

test("RC-1 an attempt that died at the verification gate is a gate death", () => {
  assert.deepEqual(rejectionClassOf({ ...NONE, endedGateFailed: true }), {
    choice: "gate-death",
    ruleId: "RC-1",
  });
  // RC-1 comes first: a recorded verdict never overrides a gate death.
  for (const verdict of ["REJECTED", "MALFORMED", "APPROVED"] as const) {
    assert.equal(
      rejectionClassOf({ endedGateFailed: true, verdict, commitBlocked: true, committed: true })
        .ruleId,
      "RC-1",
    );
  }
});

test("RC-2 a REJECTED verdict is a critic rejection", () => {
  assert.deepEqual(rejectionClassOf({ ...NONE, verdict: "REJECTED" }), {
    choice: "critic-rejected",
    ruleId: "RC-2",
  });
});

test("RC-3 a MALFORMED verdict is malformed", () => {
  assert.deepEqual(rejectionClassOf({ ...NONE, verdict: "MALFORMED" }), {
    choice: "malformed",
    ruleId: "RC-3",
  });
});

test("RC-4 an approval whose commit the commit gate blocked is commit-blocked", () => {
  assert.deepEqual(rejectionClassOf({ ...NONE, verdict: "APPROVED", commitBlocked: true }), {
    choice: "commit-blocked",
    ruleId: "RC-4",
  });
  // RC-4 comes before RC-5.
  assert.equal(
    rejectionClassOf({ ...NONE, verdict: "APPROVED", commitBlocked: true, committed: true }).ruleId,
    "RC-4",
  );
});

test("RC-5 an approval that was committed is approved", () => {
  assert.deepEqual(rejectionClassOf({ ...NONE, verdict: "APPROVED", committed: true }), {
    choice: "approved",
    ruleId: "RC-5",
  });
});

test("RC-0 an attempt the table cannot assign is unclassified", () => {
  const unclassified = { choice: "unclassified", ruleId: "RC-0" };
  assert.deepEqual(rejectionClassOf(NONE), unclassified);
  // An approval neither committed nor blocked (a run that stopped in between).
  assert.deepEqual(rejectionClassOf({ ...NONE, verdict: "APPROVED" }), unclassified);
  // A commit with no verdict on record is not guessed to be an approval.
  assert.deepEqual(rejectionClassOf({ ...NONE, committed: true }), unclassified);
});

test("F155-FR-014, -005 every combination gives one class of the closed set, with its rule id", () => {
  const choices = REJECTION_CLASS_TABLE.points["report.rejection-class"].choices;
  assert.deepEqual([...REJECTION_CLASSES], choices);
  for (const endedGateFailed of [false, true])
    for (const verdict of ["none", "REJECTED", "MALFORMED", "APPROVED"] as const)
      for (const commitBlocked of [false, true])
        for (const committed of [false, true]) {
          const got = rejectionClassOf({ endedGateFailed, verdict, commitBlocked, committed });
          assert.ok(choices.includes(got.choice), `${got.choice} is a class of the table`);
          assert.match(got.ruleId, /^RC-[0-5]$/);
          // The same facts give the same class: a pure table, no model, no clock.
          assert.deepEqual(
            rejectionClassOf({ endedGateFailed, verdict, commitBlocked, committed }),
            got,
          );
        }
});

test("noticeKindOf reads the feedback kind from the notice's heading", () => {
  assert.equal(
    noticeKindOf(
      "# Phase 4 — critic feedback (REJECTED)\n\n> The verification gate failed in mode `required`, so the critic was not called.\n",
    ),
    "gate-failed",
  );
  assert.equal(
    noticeKindOf("# Phase 23 deterministic verification gate rejected\n\nThe fixed-argv gate…\n"),
    "gate-failed",
  );
  assert.equal(
    noticeKindOf("# Phase 12 — critic feedback (REJECTED)\n\nT162: UNMET …\n"),
    "critic-rejected",
  );
  assert.equal(
    noticeKindOf(
      "# Phase 11 — critic feedback (MALFORMED)\n\n> The critic's reply was malformed ().\n",
    ),
    "malformed",
  );
  assert.equal(
    noticeKindOf(
      "# Phase 2 — attempt 1 was not approved: the commit gate blocked the approval commit\n",
    ),
    "commit-blocked",
  );
  assert.equal(noticeKindOf("anything else\n"), "unknown");
  // A critic notice that QUOTES the word MALFORMED in its body is still a rejection.
  assert.equal(
    noticeKindOf("# Phase 12 — critic feedback (REJECTED)\n\n- renamed to `MALFORMED`.\n"),
    "critic-rejected",
  );
});

test("attemptFactsOf + classCountsOf: per run, per phase and over the attributed run files, with unclassified", () => {
  const ev = (type: string, at: number, data: Record<string, unknown>) => ({ type, at, data });
  const runs = [
    {
      runId: "run-a",
      events: [
        ev("attempt.started", 1, { phase: 1, attempt: 1 }),
        ev("attempt.ended", 2, { phase: 1, attempt: 1, endCause: "verification-failed" }),
        ev("attempt.started", 3, { phase: 1, attempt: 2 }),
        ev("attempt.started", 5, { phase: 1, attempt: 3 }),
        ev("phase.ended", 6, { phase: 1, attempt: 3, outcome: "approved" }),
      ],
    },
    {
      runId: "run-b",
      events: [
        ev("attempt.started", 10, { phase: 2, attempt: 1 }),
        ev("commit_gate.blocked", 11, { phase: 2, attempt: 1 }),
        ev("attempt.started", 12, { phase: 2, attempt: 2 }),
        ev("critic.call", 13, { promptRef: "gate:2:2:prompt", outcome: "MALFORMED" }),
        ev("attempt.started", 14, { phase: 2, attempt: 3 }),
      ],
    },
  ];
  const notices = [
    { phase: 1, attempt: 2, text: "# Phase 1 — critic feedback (REJECTED)\n\nT1: UNMET\n" },
    {
      phase: 2,
      attempt: 1,
      text: "# Phase 2 — attempt 1 was not approved: the commit gate blocked the approval commit\n",
    },
  ];
  const attempts = attemptFactsOf({ runs, notices });
  assert.equal(attempts.length, 6, "one record per unique (phase, attempt)");
  const counts = classCountsOf(attempts);
  assert.deepEqual(counts.total, {
    gateDeath: 1,
    criticRejected: 1,
    malformed: 1,
    commitBlocked: 1,
    approved: 1,
    unclassified: 1,
  });
  assert.deepEqual(
    counts.perPhase.map((row) => [row.phase, row.counts.gateDeath, row.counts.unclassified]),
    [
      [1, 1, 0],
      [2, 0, 1],
    ],
  );
  assert.deepEqual(
    counts.perRun.map((row) => [row.run, row.counts.approved, row.counts.commitBlocked]),
    [
      ["run-a", 1, 0],
      ["run-b", 0, 1],
    ],
  );
  // The unclassified attempt is named with its rule id, never dropped.
  const unclassified = attempts.filter((a) => rejectionClassOf(a.facts).ruleId === "RC-0");
  assert.deepEqual(
    unclassified.map((a) => [a.phase, a.attempt]),
    [[2, 3]],
  );
});
