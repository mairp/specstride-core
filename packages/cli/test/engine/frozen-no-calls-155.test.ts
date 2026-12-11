/**
 * T114 — AFTER THE STOP, NO CALL FOR THE PHASE (spec 155, US4; F155-SC-009,
 * F155-FR-038) on FX-155-FROZEN, with `loop.stop.frozenSignature` on under
 * trial rulings.
 *
 * The phase ends `blocked` at the attempt on which FS-2 fired (K = 3). After
 * that stop:
 *
 *  - the stub's own trace of the calls it answered holds, for the frozen
 *    phase, exactly the calls of its three attempts — one proposer call per
 *    attempt and the diagnostician's one call — and no critic call at all:
 *    the gate failed every time, so nothing was judged, and nothing is called
 *    for the phase afterwards (F155-SC-009: the model calls made for that
 *    phase number zero);
 *  - the run's events name no attempt, critic or diagnostician of the phase
 *    after its `phase.ended` (`blocked`), and the phase after it IS worked;
 *  - the attempts stay rejections of kind `gate-failed`: each attempt's
 *    `attempt.ended` carries the verification failure, no `phase.ended`
 *    `approved` stands for the phase, no approval record, no tick of its
 *    task and no commit of it exist.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { noticeKindOf } from "../../../core/src/report/rejection-classes.ts";
import {
  attemptsStartedOf,
  callsByPhase,
  eventsAfter,
  frozenFixture,
  ledgerOf,
  noticesOf,
} from "./frozen-155-helpers.ts";

test("T114 after the stop no proposer, critic or diagnostician call is made for the phase", async () => {
  const f = frozenFixture("frozen");
  try {
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit, 2);
    // The stop fired at attempt 3.
    assert.deepEqual(attemptsStartedOf(f, 1), [1, 2, 3]);
    assert.deepEqual(
      noticesOf(f, 1).map((notice) => notice.ordinal),
      [1, 2, 3],
    );
    // The stub's trace: the calls for the frozen phase are those of its three
    // attempts and the diagnostician's one; no critic call (the gate failed
    // every time); nothing after the stop.
    const callsOfTheFrozenPhase = callsByPhase(f, 1);
    assert.deepEqual(callsOfTheFrozenPhase, ["proposer", "diagnostician", "proposer", "proposer"]);
    assert.equal(
      callsOfTheFrozenPhase.filter((role) => role === "critic").length,
      0,
      "the critic judges nothing of a phase whose gate never passed",
    );
    assert.equal(
      callsOfTheFrozenPhase.filter((role) => role === "diagnostician").length,
      1,
      "one diagnostician call, on the first rejection (F101-FR-021)",
    );
    // The phase after the frozen one is independent by declaration and IS
    // worked: its calls exist, so the trace is complete and not empty.
    assert.deepEqual(callsByPhase(f, 2), ["proposer", "critic"]);
    // The run's events: nothing of the phase after its end.
    const afterTheStop = eventsAfter(f, "phase.ended", 1);
    const ended = f
      .events()
      .find((event) => event.type === "phase.ended" && event.data.phase === 1);
    assert.equal(ended?.data.outcome, "blocked");
    assert.deepEqual(
      afterTheStop
        .filter(
          (event) =>
            event.data.phase === 1 &&
            /^(attempt|critic|diagnostician|accelerator|recovery)\./u.test(event.type),
        )
        .map((event) => event.type),
      [],
      "no attempt, critic or diagnostician event of the frozen phase after its end " +
        "(the entry of the next phase still reads whether phase 1 is approved and notes " +
        "that it is not: F101-FR-031's integrity note, a read, not a call)",
    );
    assert.equal(
      afterTheStop.some((event) => event.type === "attempt.started" && event.data.phase === 2),
      true,
      "the run went on with the next phase",
    );
    // The attempts stay `gate-failed` rejections: three notices of the kind,
    // three attempts ended by the verification, no approval of the phase.
    for (const notice of noticesOf(f, 1)) {
      assert.equal(noticeKindOf(notice.text), "gate-failed", `notice ${String(notice.ordinal)}`);
    }
    const endsOfThePhase = f
      .events()
      .filter((event) => event.type === "attempt.ended" && event.data.phase === 1)
      .map((event) => event.data.endCause);
    assert.deepEqual(endsOfThePhase, [
      "verification-failed",
      "verification-failed",
      "verification-failed",
    ]);
    assert.equal(
      f
        .events()
        .some(
          (event) =>
            event.type === "phase.ended" &&
            event.data.phase === 1 &&
            event.data.outcome === "approved",
        ),
      false,
      "no approval of the frozen phase",
    );
    assert.equal(
      f.events().some((event) => event.type === "critic.call" && event.data.phase === 1),
      false,
    );
    // No approval record, no tick of its task, no commit of the phase.
    assert.equal(
      f.records().some((record) => /approvals?[\\/].*phase[\\/-]?1\b/u.test(record.path)),
      false,
      `no approval record for phase 1: ${f
        .records()
        .map((r) => r.path)
        .join(", ")}`,
    );
    const tasks = readFileSync(join(f.work, "specs/001-one/tasks.md"), "utf8");
    assert.match(tasks, /^- \[ \] T001 /mu, "the frozen phase's task is not ticked");
    assert.match(tasks, /^- \[x\] T002 /mu, "the phase after it was approved and ticked");
    assert.equal(
      f.commits().some((subject) => /phase 1\b/u.test(subject)),
      false,
      `no commit of the frozen phase: ${f.commits().join(" | ")}`,
    );
    // No count was spent by the stop itself: the ledger holds the three
    // attempts and no rejection by the critic.
    assert.equal(ledgerOf(f, 1).phaseAttemptOrdinal, 3);
    assert.equal(ledgerOf(f, 1).rejectCount, 0);
  } finally {
    f.restore();
  }
});
