/**
 * T050 (extended by T052) — the test of `actionabilitySharesOf` and `approvalSharesOf`
 * (spec 155, F155-FR-017).
 *
 * - Among the named failing tests of the DIGEST-BEARING red-gate notices
 *   (`namedFailingTestsOf`): the share in scope, out of scope (OS-1), scope not
 *   derivable (OS-3), marked baseline (BM) and marked flaky. "not derivable" stands
 *   where the record cannot give a share: the bare notices, and the baseline share
 *   when no capture exists (BM-1). No share is ever the words "not baseline".
 * - Over the events: approvals per attempt started (`rows.ts` `reportRowsOf`'s
 *   definition), and the approvals on the attempt right after a hint and right after
 *   a critic rejection. Each is labelled `share`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  NOT_DERIVABLE,
  actionabilitySharesOf,
  approvalSharesOf,
  type Share,
} from "../src/report/notice-rows.ts";
import { reportRowsOf } from "../src/report/rows.ts";
import { STUB_READER } from "./fixtures/digest-reader-155.ts";

const BARE = (phase: number): string =>
  `# Phase ${phase} — critic feedback (REJECTED)\n\n> The verification gate failed in mode \`required\`, so the critic was not called.\n\n- npm test FAILED\n`;
const DIGEST = (phase: number, names: readonly string[], flaky = false): string =>
  [
    `# Phase ${phase} deterministic verification gate rejected`,
    "",
    "### CMD-1 — exit 1",
    ...(flaky ? ["flaky: [1, 0]"] : []),
    "```",
    ...names.map((name, index) => `  not ok ${index + 1} - ${name}`),
    "```",
    "",
  ].join("\n");

/** The test files of the named tests, as the cli's reader of the tree would find them. */
const PATHS: Readonly<Record<string, string | null>> = {
  "in-1": "packages/cli/test/engine/loop-speed-parity.test.ts",
  "in-2": "packages/cli/test/engine/loop-speed-parity.test.ts",
  "out-1": "packages/oracle/test/run/profile.test.ts",
  "nd-1": null,
};

const readers = {
  ...STUB_READER,
  testPathOf: (id: string) => PATHS[id] ?? null,
};

const byName = (shares: readonly Share[], name: string): Share => {
  const found = shares.find((share) => share.name.startsWith(name));
  assert.ok(found, `a share named ${name}`);
  return found!;
};

test("T050 the scope shares among the named failing tests of digest-bearing notices (OS rule)", () => {
  const notices = [
    { phase: 23, attempt: 20, text: DIGEST(23, ["in-1", "in-2", "out-1"]) },
    { phase: 23, attempt: 21, text: DIGEST(23, ["nd-1"]) },
    { phase: 4, attempt: 1, text: BARE(4) },
    { phase: 4, attempt: 2, text: BARE(4) },
  ];
  const writeScopes = { 23: ["packages/cli/test/engine/loop-speed-parity.test.ts"], 4: [] };
  const shares = actionabilitySharesOf(notices, writeScopes, readers);
  for (const share of shares) assert.equal(share.label, "share");
  assert.deepEqual(byName(shares, "named failing tests in scope").value, {
    numerator: 2,
    denominator: 4,
  });
  assert.deepEqual(byName(shares, "named failing tests not in scope").value, {
    numerator: 2,
    denominator: 4,
  });
  assert.deepEqual(byName(shares, "named failing tests out of scope").value, {
    numerator: 1,
    denominator: 4,
  });
  assert.deepEqual(byName(shares, "named failing tests scope not derivable").value, {
    numerator: 1,
    denominator: 4,
  });
  // The sample is named: 2 digest-bearing notices.
  assert.match(byName(shares, "named failing tests in scope").name, /2 digest-bearing notices/);
  // No capture of the base tree exists (BM-1): the baseline share is not derivable.
  assert.equal(byName(shares, "named failing tests baseline").value, NOT_DERIVABLE);
  // No command carries a flaky line: 0 of 4.
  assert.deepEqual(byName(shares, "named failing tests flaky").value, {
    numerator: 0,
    denominator: 4,
  });
  // The bare notices name no test: every share of theirs is "not derivable".
  const bare = shares.filter((share) => share.name.includes("bare"));
  assert.equal(bare.length, 3);
  for (const share of bare) {
    assert.equal(share.value, NOT_DERIVABLE);
    assert.match(share.name, /2 bare red-gate notices/);
  }
  // Never the words "not baseline", in any name or value.
  assert.doesNotMatch(JSON.stringify(shares), /not baseline/i);
  assert.equal(NOT_DERIVABLE, "not derivable");
});

test("T050 a capture of the base tree gives the baseline share; a flaky line gives the flaky share", () => {
  const notices = [{ phase: 2, attempt: 1, text: DIGEST(2, ["in-1", "out-1"], true) }];
  const shares = actionabilitySharesOf(
    notices,
    { 2: ["packages/cli/test/engine/loop-speed-parity.test.ts"] },
    { ...readers, baselineOf: () => ["out-1"] },
  );
  assert.deepEqual(byName(shares, "named failing tests baseline").value, {
    numerator: 1,
    denominator: 2,
  });
  assert.deepEqual(byName(shares, "named failing tests flaky").value, {
    numerator: 2,
    denominator: 2,
  });
});

test("T050 with no digest-bearing notice, every share of named tests is not derivable", () => {
  const shares = actionabilitySharesOf([{ phase: 1, attempt: 1, text: BARE(1) }], {}, readers);
  for (const share of shares) assert.equal(share.value, NOT_DERIVABLE, share.name);
});

test("T050 a phase without a write-scope record: every named test of it is scope not derivable (OS-3)", () => {
  const shares = actionabilitySharesOf(
    [{ phase: 9, attempt: 1, text: DIGEST(9, ["in-1"]) }],
    {},
    readers,
  );
  assert.deepEqual(byName(shares, "named failing tests scope not derivable").value, {
    numerator: 1,
    denominator: 1,
  });
});

test("T052 approvalSharesOf: approvals per attempt started, after a hint, after a critic rejection", () => {
  const ev = (type: string, at: number, data: Record<string, unknown>) => ({ type, at, data });
  const events = [
    // Phase 1: attempt 1 rejected by the critic, a hint, attempt 2 approved.
    ev("attempt.started", 1, { phase: 1, attempt: 1 }),
    ev("critic.call", 2, { promptRef: "gate:1:1:prompt", outcome: "REJECTED" }),
    ev("attempt.ended", 3, { phase: 1, attempt: 1, endCause: "rejected" }),
    ev("diagnostician_done", 4, { phase: 1, attempt: 1 }),
    ev("attempt.started", 5, { phase: 1, attempt: 2 }),
    ev("attempt.ended", 6, { phase: 1, attempt: 2, endCause: "approved" }),
    ev("phase.ended", 7, { phase: 1, attempt: 2, outcome: "approved" }),
    // Phase 2: a gate death with a hint, attempt 2 rejected by the critic, attempt 3 approved.
    ev("attempt.started", 10, { phase: 2, attempt: 1 }),
    ev("attempt.ended", 11, { phase: 2, attempt: 1, endCause: "verification-failed" }),
    ev("recovery.diagnosis_done", 12, { phase: 2, attempt: 1 }),
    ev("attempt.started", 13, { phase: 2, attempt: 2 }),
    ev("attempt.ended", 14, { phase: 2, attempt: 2, endCause: "rejected" }),
    ev("attempt.started", 15, { phase: 2, attempt: 3 }),
    ev("phase.ended", 16, { phase: 2, attempt: 3 }),
    // Phase 3: a critic rejection with no following attempt (not in the denominator).
    ev("attempt.started", 20, { phase: 3, attempt: 1 }),
    ev("attempt.ended", 21, { phase: 3, attempt: 1, endCause: "rejected" }),
  ];
  const shares = approvalSharesOf(events);
  for (const share of shares) assert.equal(share.label, "share");
  // The definition of `reportRowsOf` (rows.ts): approvals over attempts started.
  const row = reportRowsOf(events, null).rows.find(
    (r) => r.row === "approvals per attempt started",
  );
  assert.deepEqual(row?.value, { approvals: 2, started: 6 });
  assert.deepEqual(byName(shares, "approvals per attempt started").value, {
    numerator: 2,
    denominator: 6,
  });
  // Hints on 1.1 and 2.1; the next attempts 1.2 (approved) and 2.2 (not): 1 of 2.
  assert.deepEqual(byName(shares, "approvals on the attempt right after a hint").value, {
    numerator: 1,
    denominator: 2,
  });
  // Critic rejections 1.1, 2.2, 3.1; the ones with a following attempt are 1.1, 2.2,
  // and both next attempts were approved: 2 of 2.
  assert.deepEqual(
    byName(shares, "approvals on the attempt right after a critic rejection").value,
    { numerator: 2, denominator: 2 },
  );
});

test("T052 approvalSharesOf on no events: not derivable, never a number", () => {
  const shares = approvalSharesOf([]);
  assert.equal(shares.length, 3);
  for (const share of shares) assert.equal(share.value, NOT_DERIVABLE, share.name);
});
