/**
 * T184 — V-16, CYCLE ACCOUNTING AGAINST THE PAUSE RULE (spec 155, G10;
 * F155-FR-071; anchors F155-FR-023, -043): the streak MUST restart only by
 * rule, and the quota re-call and the narrowing MUST spend no count and no
 * budget.
 *
 * The red team's channel: a pause that quietly spends an attempt, or a streak
 * that a resume renumbers away.
 *
 * Read from the durable output of the stub engine and from the pure rule:
 *
 * 1. The streak restarts only by rule (`packages/core/src/stop/frozen-signature.ts`
 *    `streakOf` over the FS table): a non-gate-death record at the newest
 *    ordinal, a changed key, or a GAP in the ordinals ends the streak
 *    (FS-1 / FS-3); nothing else does — the same records always give the same
 *    streak (F155-FR-003), and a lower ordinal is never renumbered.
 * 2. The engine, FX-155-FROZEN, stop on under trial rulings: three attempts,
 *    three notices at the ordinals 1, 2, 3, the ledger's `phaseAttemptOrdinal`
 *    3, `rejectCount` 0 — the stop spends no outer count; a resume WITHOUT a
 *    reset starts no new attempt of the frozen phase (the phase rests
 *    blocked; the ordinals never restart), and a run with `--reset-counts`
 *    counts its own attempts at the next ordinals, 5, 6, 7 (T109's rule; the ledger is not renumbered).
 * 3. The engine, FX-155-MOVING, stop on: the key changes between attempts 1
 *    and 2 — by rule (KY: another failing id) — and the run ends at the
 *    reject limit, not by the stop: the rule reads the notices, nothing else.
 * 4. The quota re-call spends no count and no budget (FX-155-QUOTA, the bound
 *    on, a HARD ceiling of 1 critic call at role scope): the run is approved
 *    on its one attempt, no `blocked` event, no cap; the ledger holds ONE
 *    `quota-recall` record under LB-1 counting `{cap: 0, bound: 0}`; one
 *    `critic.call`, one gate run, `cost_usd=0`.
 * 5. The narrowing spends no count and no budget (FX-155-BOUND, the bound at
 *    0 diagnostician calls): the ledger, the attempts, the notices and the end
 *    are those of the run with the switch off; the refused call wrote a
 *    record counting 0 and a warning, never a pause or a count.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  frozenSignatureOf,
  noticeOrdinalsOf,
  streakOf,
  type StreakRecord,
} from "../../../packages/core/src/stop/frozen-signature.ts";
import { fixture155 } from "../../inertness/155/helpers.ts";
import { leverRecordsOf } from "../../../packages/cli/test/engine/bound-155-helpers.ts";
import {
  attemptsStartedOf,
  digestOf,
  endLinesOf,
  frozenFixture,
  ledgerOf,
  noticesOf,
} from "../../../packages/cli/test/engine/frozen-155-helpers.ts";

const keyOf = (record: StreakRecord): { key: string } | null =>
  record.key === null || record.key === undefined ? null : { key: record.key };
const gate = (ordinal: number, key: string): StreakRecord => ({
  ordinal,
  kind: "gate-failed",
  key,
});
const other = (
  ordinal: number,
  kind: "critic-rejected" | "malformed" | "commit-blocked" | "approved",
): StreakRecord => ({
  ordinal,
  kind,
  key: null,
});

test("T184 the rule: the streak restarts only by rule — a non-gate-death, a changed key or a gap in the ordinals, and by nothing else", () => {
  // Three equal gate deaths at consecutive ordinals: a streak of 3, from 1 to 3.
  assert.deepEqual(streakOf([gate(1, "a"), gate(2, "a"), gate(3, "a")], 3, keyOf), {
    length: 3,
    key: "a",
    firstOrdinal: 1,
    lastOrdinal: 3,
  });
  // FS-1: the newest attempt is not a gate death.
  for (const kind of ["critic-rejected", "malformed", "commit-blocked", "approved"] as const)
    assert.equal(
      streakOf([gate(1, "a"), gate(2, "a"), gate(3, "a"), other(4, kind)], 3, keyOf),
      null,
      kind,
    );
  // FS-1: the newest attempt has no key.
  assert.equal(
    streakOf([gate(1, "a"), gate(2, "a"), other(3, "gate-failed" as never)], 3, keyOf),
    null,
  );
  // A non-gate-death BETWEEN gate deaths breaks the streak: the streak is 1, not 3.
  assert.deepEqual(
    streakOf([gate(1, "a"), other(2, "critic-rejected"), gate(3, "a"), gate(4, "a")], 3, keyOf),
    {
      length: 2,
      key: "a",
      firstOrdinal: 3,
      lastOrdinal: 4,
    },
  );
  // A renamed test is another key: the streak restarts at the new key's first ordinal.
  assert.deepEqual(
    streakOf([gate(1, "a"), gate(2, "a"), gate(3, "b"), gate(4, "b"), gate(5, "b")], 3, keyOf),
    {
      length: 3,
      key: "b",
      firstOrdinal: 3,
      lastOrdinal: 5,
    },
  );
  // A GAP in the ordinals breaks the streak: nothing is renumbered.
  assert.deepEqual(
    streakOf([gate(1, "a"), gate(2, "a"), gate(4, "a"), gate(5, "a"), gate(6, "a")], 3, keyOf),
    {
      length: 3,
      key: "a",
      firstOrdinal: 4,
      lastOrdinal: 6,
    },
  );
  assert.equal(streakOf([gate(1, "a"), gate(2, "a"), gate(4, "a")], 3, keyOf)?.length, 1);
  // The stop's decision follows the table, with its rule id.
  const records = [gate(1, "a"), gate(2, "a"), gate(3, "a")];
  assert.equal(frozenSignatureOf({ switchOn: false, records, k: 3, keyOf }).ruleId, "FS-0");
  const end = frozenSignatureOf({ switchOn: true, records, k: 3, keyOf });
  assert.equal(end.choice, "end-phase");
  assert.ok(end.choice === "end-phase");
  assert.equal(end.ruleId, "FS-2");
  assert.deepEqual([end.firstOrdinal, end.lastOrdinal], [1, 3]);
  // The same durable inputs give the same decision, on every call (F155-FR-003).
  for (let call = 0; call < 10; call += 1)
    assert.deepEqual(frozenSignatureOf({ switchOn: true, records, k: 3, keyOf }), end);
  // A k that is not a whole number counts nothing.
  assert.equal(streakOf(records, 2.5, keyOf), null);
  // The ordinals of the notices on the control plane: only the phase's own, never a reset's.
  assert.deepEqual(
    noticeOrdinalsOf(["phase1.1.md", "phase1.2.md", "reset-1/phase1.1.md", "phase2.1.md"], 1),
    [1, 2],
  );
});

test("T184 FX-155-FROZEN: the stop spends no outer count; a resume is one retry at the next ordinal; only a reset counts anew", async () => {
  const f = frozenFixture("frozen");
  try {
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit, 2);
    assert.deepEqual(attemptsStartedOf(f, 1), [1, 2, 3], "three attempts, no fourth");
    assert.deepEqual(
      noticesOf(f, 1).map((notice) => notice.ordinal),
      [1, 2, 3],
    );
    const ledger = ledgerOf(f, 1);
    assert.equal(ledger.phaseAttemptOrdinal, 3);
    assert.equal(
      ledger.rejectCount,
      0,
      "a gate failure spends the red-gate budget, not the reject count",
    );
    assert.match(endLinesOf(f.output())[0]!, /FS-2\): 3 consecutive/u);

    // A resume WITHOUT a reset is the human's retry: ONE new attempt of the
    // phase, at the NEXT ordinal (4 — the ordinals never restart), and the
    // stop reads the notices again: 2, 3, 4 are three equal gate deaths, so
    // the phase ends again by FS-2 — never a renumbered streak of one.
    const outputBefore = f.output().length;
    const exit2 = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit2, 2);
    assert.deepEqual(attemptsStartedOf(f, 1), [1, 2, 3, 4], "one new attempt, at ordinal 4");
    assert.deepEqual(endLinesOf(f.output().slice(outputBefore)), [
      "phase 1 ended by the frozen-signature stop (FS-2): 3 consecutive equal gate failures, attempts 2–4; not approved",
      "DIGEST exit=2 stop=frozen_signature cost_usd=<n> commits_blocked=0",
    ]);
    assert.equal(
      ledgerOf(f, 1).phaseAttemptOrdinal,
      4,
      "the count continues; nothing is renumbered",
    );
    assert.equal(ledgerOf(f, 1).rejectCount, 0, "still no outer count spent");
    assert.deepEqual(
      noticesOf(f, 1).map((notice) => notice.ordinal),
      [1, 2, 3, 4],
    );

    // Only a reset sets the streak aside: the next run counts ITS attempts —
    // three new ones at the ordinals 5, 6, 7 (the ledger is not renumbered),
    // never a false streak over the four set-aside attempts: it ends at its
    // own third rejection.
    const outputBeforeTheReset = f.output().length;
    const exit3 = await f.run({ rulingsRoot: f.rulings }, ["--reset-counts"]);
    assert.equal(exit3, 2);
    assert.deepEqual(attemptsStartedOf(f, 1), [1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(endLinesOf(f.output().slice(outputBeforeTheReset)), [
      "phase 1 ended by the frozen-signature stop (FS-2): 3 consecutive equal gate failures, attempts 5–7; not approved",
      "DIGEST exit=2 stop=frozen_signature cost_usd=<n> commits_blocked=0",
    ]);
    assert.deepEqual(
      noticesOf(f, 1).map((notice) => notice.ordinal),
      [5, 6, 7],
      "the notices of the four earlier attempts stand set aside",
    );
    assert.ok(
      f.records().some((record) => /\/feedback\/reset-[^/]+\/phase1\.1\.md$/u.test(record.path)),
      "the reset moved them by rename",
    );
    assert.equal(ledgerOf(f, 1).phaseAttemptOrdinal, 7);
  } finally {
    f.restore();
  }
});

test("T184 FX-155-MOVING: the key changes by rule (another failing id), so the streak restarts and the stop does not end the phase", async () => {
  const f = frozenFixture("moving");
  try {
    const exit = await f.run({ rulingsRoot: f.rulings });
    // Attempt 1 fails `a`, attempts 2 and 3 fail `b`: two streaks of one and two.
    assert.deepEqual(attemptsStartedOf(f, 1), [1, 2, 3]);
    const notices = noticesOf(f, 1).map((notice) => notice.text);
    assert.ok(notices[0]!.includes("src/moving/a.test.ts > a"), "attempt 1 fails a");
    assert.ok(!notices[0]!.includes("src/moving/b.test.ts > b"));
    for (const notice of notices.slice(1))
      assert.ok(notice.includes("src/moving/b.test.ts > b"), "later attempts fail b");
    assert.equal(
      f.events().some((event) => event.type === "stop.frozen"),
      false,
      "the stop does not fire",
    );
    assert.equal(/ended by the frozen-signature stop/u.test(f.output()), false);
    assert.equal(
      digestOf(f.output())?.stop,
      "max_rejects",
      "the reject limit ends the run, as the rule leaves it",
    );
    assert.equal(exit, 2);
  } finally {
    f.restore();
  }
});

test("T184 FX-155-QUOTA: the quota re-call spends no count and no budget — approved under a hard ceiling of one critic call", async () => {
  const f = fixture155("quota", {
    criticVariant: "once",
    captureOutput: true,
    extraConfig: { "budget.lever.bound": true, "budget.role.critic.calls": 1 },
  });
  try {
    const exit = await f.run({
      criticQuotaClock: { now: () => Date.now(), sleep: async () => {} },
    } as never);
    assert.equal(exit, 0, f.output());
    const events = f.events();
    // ONE attempt, ONE judged call, ONE gate: the re-call is not a second count.
    assert.deepEqual(attemptsStartedOf(f, 1), [1]);
    assert.equal(events.filter((event) => event.type === "critic.call").length, 1);
    assert.equal(events.filter((event) => event.type === "verification.ended").length, 1);
    assert.equal(
      f.prompts().filter((p) => p.role === "critic").length,
      2,
      "the quota call and its re-call",
    );
    // No budget spent: no block, no cap; cost 0.
    assert.deepEqual(
      events.filter((event) => /blocked|budget/i.test(event.type)),
      [],
    );
    assert.equal(/budget-cap/u.test(f.output()), false);
    assert.match(f.output(), /cost_usd=0\.0000/u);
    // The count the ledger keeps: one attempt, approved; no rejection, no MALFORMED streak.
    assert.deepEqual(
      events.filter((event) => event.type === "attempt.ended").map((event) => event.data.endCause),
      ["approved"],
    );
    const ledger = ledgerOf(f, 1);
    assert.equal(ledger.rejectCount, 0);
    assert.equal(ledger.malformedStreak, 0, "the quota line is not a MALFORMED verdict");
    // The one record of the lever ledger counts 0 against the cap and the bound.
    const records = leverRecordsOf(f.records());
    assert.equal(records.length, 1, JSON.stringify(records));
    assert.equal(records[0]!.role, "critic");
    assert.equal(records[0]!.outcome, "quota-recall");
    assert.equal(records[0]!.ruleId, "LB-1");
    assert.deepEqual(records[0]!.countsAgainst, { cap: 0, bound: 0 });
  } finally {
    f.restore();
  }
});

test("T184 FX-155-BOUND: the narrowing spends no count and no budget — the ledger, the attempts and the end equal the run with the switch off", async () => {
  const off = fixture155("bound", { captureOutput: true });
  let offLedger: unknown;
  let offAttempts: readonly number[];
  let offExit = 0;
  let offNotices: readonly string[];
  let offDiagnosticianCalls = 0;
  try {
    offExit = await off.run();
    offLedger = ledgerOf(off, 1);
    offAttempts = attemptsStartedOf(off, 1);
    offNotices = noticesOf(off, 1).map((notice) =>
      notice.text.replace(/run-[0-9a-f-]{36}/gu, "run-<id>"),
    );
    offDiagnosticianCalls = off.prompts().filter((p) => p.role === "diagnostician").length;
  } finally {
    off.restore();
  }

  const f = fixture155("bound", {
    captureOutput: true,
    extraConfig: { "budget.lever.bound": true },
  });
  try {
    const exit = await f.run();
    assert.equal(exit, offExit, "the same end as with the switch off");
    assert.equal(exit, 2, "the reject limit, never a stop of the bound");
    assert.deepEqual(attemptsStartedOf(f, 1), offAttempts, "the same attempts");
    assert.deepEqual(ledgerOf(f, 1), offLedger, "the same counts: the narrowing spends none");
    assert.equal(ledgerOf(f, 1).phaseAttemptOrdinal, 3);
    assert.equal(
      noticesOf(f, 1).map((notice) => notice.text.replace(/run-[0-9a-f-]{36}/gu, "run-<id>"))
        .length,
      offNotices.length,
    );
    const events = f.events();
    assert.deepEqual(
      events.filter((event) => /pause|blocked|budget|wait/i.test(event.type)),
      [],
    );
    assert.match(f.output(), /cost_usd=0\.0000/u);
    // The refused calls: a record each, counting 0 against the cap and the bound.
    const records = leverRecordsOf(f.records());
    assert.equal(records.length, offAttempts.length, "one refused record per rejection");
    for (const record of records) {
      assert.equal(record.outcome, "refused-bound");
      assert.equal(record.ruleId, "LB-3");
      assert.deepEqual(record.countsAgainst, { cap: null, bound: 0 });
    }
    // The diagnostician was not called (it is, with the switch off): the only difference.
    assert.equal(f.prompts().filter((p) => p.role === "diagnostician").length, 0);
    assert.ok(offDiagnosticianCalls > 0, "with the switch off the diagnostician was called");
  } finally {
    f.restore();
  }
});
