/**
 * T180 (feature 155, US8) — on FX-155-QUOTA a harness-capacity reply is
 * CLASSIFIED before any verdict is looked for, the run PAUSES, NOTHING IS
 * SPENT, and the re-call's lever call record COUNTS 0
 * (F155-FR-065, -066, -023, -071).
 *
 * The fixture's critic (`criticVariant: "once"`) answers the quota line of
 * the run of spec 154 — `You've hit your limit · resets 3pm (UTC)` — on its
 * first call and the verdict on the next. The quota wait's clock is the
 * test's: the wait "sleeps" at once and records what it was asked to wait.
 * The run is made with `host.limits` on (the pause of T107 of spec 154 is
 * then written as the state `paused-quota`) and with `budget.lever.bound`
 * on (the ledger of the kind `lever` is then written).
 *
 * Independent readings, each from a record or an event of the run, never
 * from what the call returned:
 *
 *  1. classified first — one `critic.call` event, `APPROVED`; no
 *     `critic.malformed`, no rejection of the attempt, no notice written for
 *     the quota line; the line is nowhere in the run's records;
 *  2. the pause — `quota.signal` (rule `critic-quota-wait-154`), then
 *     `run.paused` with the class `quota_window` BEFORE the re-call, and
 *     `run.resumed` after it; the wait was asked for the window's 1800 s;
 *  3. nothing spent — one attempt, one `check.ended` of the gate, the gate's
 *     commands run once, `cost_usd=0.0000`, one `commit.made`; the
 *     diagnostician is not called; the counters of the rejection order
 *     (`redGate`, the reject count) read 0 rejections;
 *  4. counts 0 — the ledger holds ONE record for the critic, `quota-recall`,
 *     `countsAgainst { cap: 0, bound: 0 }`; no `called` record of the role
 *     `critic` exists, so the count of calls the bound reads is 0 for it.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import {
  asleepAtOnce,
  criticCallsOf,
  eventsOf,
  leverRecordsOf,
} from "./critic-quota-155-helpers.ts";

const QUOTA_LINE = "You've hit your limit · resets 3pm (UTC)";

test("T180 on FX-155-QUOTA the quota line is classified before any verdict, the run pauses, nothing is spent, and the re-call counts 0", async () => {
  process.env.SPECSTRIDE_HOST_LIMITS = "on";
  process.env.SPECSTRIDE_HOST_SESSIONS_DEFAULT = "1";
  const f = fixture155("quota", {
    criticVariant: "once",
    captureOutput: true,
    extraConfig: { "budget.lever.bound": true },
  });
  const { clock, slept } = asleepAtOnce();
  try {
    const exit = await f.run({ criticQuotaClock: clock });
    assert.equal(exit, 0, f.output());
    const output = f.output();
    const types = f.events().map((event) => event.type);

    // 1. Classified before any verdict is looked for (F155-FR-065).
    assert.deepEqual(
      eventsOf(f, "critic.call").map((event) => event.data.outcome),
      ["APPROVED"],
      "one judged call, approved",
    );
    assert.equal(criticCallsOf(f).length, 2, "the stub answered the quota call and the re-call");
    assert.deepEqual(eventsOf(f, "critic.malformed"), []);
    assert.deepEqual(
      eventsOf(f, "attempt.ended").map((event) => [event.data.attempt, event.data.endCause]),
      [[1, "approved"]],
    );
    assert.equal(types.includes("attempt.rejected"), false);
    // The quota line is no verdict: it is in no record of the run (the
    // verdict's transcript, the feedback and the gate records).
    for (const record of f.records()) {
      assert.equal(record.text.includes(QUOTA_LINE), false, `${record.path} holds the quota line`);
    }
    // No red-gate notice and no critic feedback was written for the line.
    assert.deepEqual(
      f.files().filter((file) => /\/feedback\/phase1\.\d+\.md$/.test(file.path)),
      [],
    );

    // 2. The wait is a pause (F155-FR-066): the signal, the pause, the resume.
    assert.deepEqual(slept, [1_800_000], "the wait was asked for the window");
    assert.match(output, /critic not reached: quota_window; waiting 1800s \(attempt 1\/3\)/);
    const signal = eventsOf(f, "quota.signal");
    assert.equal(signal.length, 1);
    assert.equal(signal[0]?.data.class, "quota_window");
    assert.equal(signal[0]?.data.ruleId, "critic-quota-wait-154");
    assert.equal(signal[0]?.data.role, "critic");
    const paused = types.indexOf("run.paused");
    const resumed = types.indexOf("run.resumed");
    const judged = types.indexOf("critic.call");
    assert.ok(paused >= 0 && resumed >= 0, "the run paused and resumed");
    assert.equal(eventsOf(f, "run.paused")[0]?.data.class, "quota_window");
    assert.equal(eventsOf(f, "run.paused")[0]?.data.role, "critic");
    assert.ok(paused < resumed, "the pause is entered before it is left");
    assert.ok(resumed < judged, "the re-call is judged after the resume");

    // 3. Nothing is spent (F155-FR-066, -071): one attempt, one pass of the
    //    gate, no cost, no diagnostician, no rejection counted.
    assert.equal(eventsOf(f, "attempt.started").length, 1);
    assert.equal(eventsOf(f, "verification.ended").length, 1);
    assert.equal(eventsOf(f, "commit.made").length, 1);
    assert.equal(eventsOf(f, "recovery.diagnosis_done").length, 0);
    assert.equal(
      criticCallsOf(f).length === 2 && eventsOf(f, "iter_start").length === 1,
      true,
      "one proposer pass",
    );
    assert.match(output, /cost_usd=0\.0000/);
    for (const event of f.events()) {
      if (event.type === "attempt.ended") {
        assert.equal(event.data.endCause, "approved");
      }
    }
    assert.equal(types.includes("gate.failed"), false);
    assert.equal(types.includes("recovery.hint_written"), false);

    // 4. The re-call's lever call record counts 0 (F155-FR-023).
    const lever = leverRecordsOf(f);
    assert.equal(lever.length, 1, JSON.stringify(lever));
    assert.deepEqual(lever[0], {
      schema: "specstride.lever-call/1",
      role: "critic",
      phase: 1,
      attempt: 1,
      outcome: "quota-recall",
      countsAgainst: { cap: 0, bound: 0 },
      ruleId: "LB-1",
    });
    assert.equal(
      lever.filter((record) => record.outcome === "called").length,
      0,
      "no call record the bound counts",
    );
  } finally {
    f.restore();
    delete process.env.SPECSTRIDE_HOST_LIMITS;
    delete process.env.SPECSTRIDE_HOST_SESSIONS_DEFAULT;
  }
});

test("T180 with the bound's switch off the quota fixture writes no ledger record, and the wait and the re-call are the same", async () => {
  const f = fixture155("quota", { criticVariant: "once", captureOutput: true });
  const { clock, slept } = asleepAtOnce();
  try {
    const exit = await f.run({ criticQuotaClock: clock });
    assert.equal(exit, 0, f.output());
    assert.deepEqual(slept, [1_800_000]);
    assert.equal(criticCallsOf(f).length, 2);
    assert.deepEqual(
      eventsOf(f, "critic.call").map((event) => event.data.outcome),
      ["APPROVED"],
    );
    assert.equal(f.output().includes("bound: per attempt"), false, "no bound line");
    assert.deepEqual(leverRecordsOf(f), []);
    assert.deepEqual(
      f.records().filter((record) => /\/lever\//.test(record.path)),
      [],
      "no ledger of the kind `lever` without a switch (CQ-155-16 open)",
    );
  } finally {
    f.restore();
  }
});
