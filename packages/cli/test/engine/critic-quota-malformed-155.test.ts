/**
 * T181 (feature 155, US8; F155-FR-065) — a reply the classifier does NOT
 * recognise, and a quota reply AFTER THE WAIT CEILING, are MALFORMED and
 * COUNT AS REJECTED.
 *
 * Two stub critics of FX-155-QUOTA, read through the run's records:
 *
 *  - `unrecognised` — `the critic is thinking about lunch` on every call.
 *    It is neither a verdict nor a quota line: no wait is made, the verdict
 *    is MALFORMED, the attempt ends `malformed`, a feedback notice is
 *    written that treats the phase as REJECTED, and the attempts count
 *    against the reject limit (`loop.maxRejects: 2` ends the run at attempt
 *    2 with `stop=max_rejects`, exit 2).
 *
 *  - `always` — the quota line on EVERY call. The wait is made `maxWaits` = 3
 *    times (three pauses, three resumes, three re-calls with fresh sessions
 *    and nonces); the reply after the ceiling is NOT waited for a fourth
 *    time: it stands as the reply, the verdict is MALFORMED and the attempt
 *    counts as rejected exactly as the other one.
 *
 * The control: the same fixture with `once` (a quota line, then a verdict)
 * is approved on the first attempt — the quota line itself is never scored.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { asleepAtOnce, criticCallsOf, eventsOf } from "./critic-quota-155-helpers.ts";

/** The reads the two cases share. */
function readsOf(f: ReturnType<typeof fixture155>): {
  readonly verdicts: readonly unknown[];
  readonly attempts: readonly unknown[][];
  readonly streak: readonly unknown[];
  readonly notices: readonly string[];
} {
  return {
    verdicts: eventsOf(f, "critic.call").map((event) => event.data.outcome),
    attempts: eventsOf(f, "attempt.ended").map((event) => [
      event.data.attempt,
      event.data.endCause,
    ]),
    streak: eventsOf(f, "critic.malformed").map((event) => [event.data.streak, event.data.limit]),
    notices: f
      .files()
      .filter((file) => /\/feedback\/phase1\.\d+\.md$/.test(file.path))
      .map((file) => file.text),
  };
}

test("T181 an unrecognised reply is MALFORMED, is not waited for, and counts as rejected", async () => {
  const f = fixture155("quota", {
    criticVariant: "unrecognised",
    captureOutput: true,
    extraConfig: { "loop.maxRejects": 2 },
  });
  const { clock, slept } = asleepAtOnce();
  try {
    const exit = await f.run({ criticQuotaClock: clock });
    const reads = readsOf(f);

    // Not a quota line: the classifier does not know it, so nothing waits.
    assert.deepEqual(slept, []);
    assert.equal(f.output().includes("critic not reached"), false);
    assert.equal(eventsOf(f, "run.paused").length, 0);
    assert.equal(criticCallsOf(f).length, 2, "one critic call per attempt, no re-call");

    // MALFORMED, and counted as rejected: each attempt ends `malformed`, the
    // streak of MALFORMED replies counts, and a notice treats the phase as
    // REJECTED.
    assert.deepEqual(reads.verdicts, ["MALFORMED", "MALFORMED"]);
    assert.deepEqual(reads.attempts, [
      [1, "malformed"],
      [2, "malformed"],
    ]);
    assert.deepEqual(reads.streak, [
      [1, 3],
      [2, 3],
    ]);
    assert.equal(reads.notices.length, 2);
    for (const notice of reads.notices) {
      assert.match(notice, /critic feedback \(MALFORMED\)/);
      assert.match(notice, /The phase is treated as REJECTED/);
      assert.match(notice, /the critic is thinking about lunch/);
    }

    // ... and the attempts are spent against the reject limit.
    assert.equal(exit, 2);
    assert.match(f.output(), /DIGEST exit=2 stop=max_rejects/);
    assert.match(f.output(), /----- phase 1 REJECTED on attempt 2\/2 -----/);
  } finally {
    f.restore();
  }
});

test("T181 a quota reply after the wait ceiling is MALFORMED and counts as rejected", async () => {
  // With `host.limits` on the wait is written as the pause `paused-quota`
  // (`run.paused` / `run.resumed` of T107 of spec 154).
  process.env.SPECSTRIDE_HOST_LIMITS = "on";
  process.env.SPECSTRIDE_HOST_SESSIONS_DEFAULT = "1";
  const f = fixture155("quota", {
    criticVariant: "always",
    captureOutput: true,
    extraConfig: { "loop.maxRejects": 1 },
  });
  const { clock, slept } = asleepAtOnce();
  try {
    const exit = await f.run({ criticQuotaClock: clock });
    const reads = readsOf(f);
    const types = f.events().map((event) => event.type);

    // The ceiling: exactly `maxWaits` = 3 waits on the attempt, each a pause
    // and a resume, each followed by one re-call in a fresh session with a
    // fresh nonce; no fourth wait.
    assert.deepEqual(slept, [1_800_000, 1_800_000, 1_800_000]);
    assert.equal(eventsOf(f, "run.paused").length, 3);
    assert.equal(eventsOf(f, "run.resumed").length, 3);
    assert.match(f.output(), /waiting 1800s \(attempt 3\/3\)/);
    assert.equal(f.output().includes("attempt 4/3"), false);
    const calls = criticCallsOf(f);
    assert.equal(calls.length, 4, "the call and three re-calls");
    assert.equal(new Set(calls.map((call) => call.session)).size, 4);
    assert.equal(new Set(calls.map((call) => call.nonce)).size, 4);
    assert.ok(types.lastIndexOf("run.resumed") < types.indexOf("critic.call"));

    // The reply after the ceiling stands as the reply: MALFORMED, the attempt
    // `malformed`, the streak counts, the notice treats the phase as
    // REJECTED, and the reject limit is reached by it.
    assert.deepEqual(reads.verdicts, ["MALFORMED"]);
    assert.deepEqual(reads.attempts, [[1, "malformed"]]);
    assert.deepEqual(reads.streak, [[1, 3]]);
    assert.equal(reads.notices.length, 1);
    assert.match(reads.notices[0] ?? "", /critic feedback \(MALFORMED\)/);
    assert.match(reads.notices[0] ?? "", /The phase is treated as REJECTED/);
    assert.equal(exit, 2);
    assert.match(f.output(), /DIGEST exit=2 stop=max_rejects/);
    assert.match(f.output(), /----- phase 1 REJECTED on attempt 1\/1 -----/);
  } finally {
    f.restore();
    delete process.env.SPECSTRIDE_HOST_LIMITS;
    delete process.env.SPECSTRIDE_HOST_SESSIONS_DEFAULT;
  }
});

test("T181 control: the quota line itself is never scored — answered once, it is waited for and the re-call's verdict is approved", async () => {
  const f = fixture155("quota", { criticVariant: "once", captureOutput: true });
  const { clock, slept } = asleepAtOnce();
  try {
    const exit = await f.run({ criticQuotaClock: clock });
    assert.equal(exit, 0, f.output());
    assert.deepEqual(slept, [1_800_000]);
    assert.deepEqual(readsOf(f).verdicts, ["APPROVED"]);
    assert.deepEqual(readsOf(f).attempts, [[1, "approved"]]);
    assert.deepEqual(readsOf(f).notices, []);
  } finally {
    f.restore();
  }
});
