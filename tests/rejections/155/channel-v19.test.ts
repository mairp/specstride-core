/**
 * T186 — V-19, STOP IN THE MIDDLE OF WORK (spec 155, G10; F155-FR-073;
 * anchors F155-FR-039, -044): the new stop MUST land between attempts, with
 * durable records, and no supervisor relaunches it.
 *
 * The red team's channel: a stop that interrupts an attempt in flight, leaves
 * a half-written state, or comes back by itself under a supervisor's relaunch.
 *
 * FX-155-FROZEN, `loop.stop.frozenSignature` on under trial rulings (a copy
 * of the ruling record through the `rulingsRoot` seam; the shipped record is
 * not written). Read from what the run left on disk:
 *
 * 1. BETWEEN attempts, in time order: attempt 3 ends (`attempt.ended`, the
 *    gate death), its signature is recorded (`recovery.unmet-report-fallback`,
 *    a pure record, no call), and the phase ends `blocked` — the stop's
 *    verdict — with NO attempt in flight; the run's `blocked` event closes
 *    the run after the independent phase 2 ran; NO `attempt.started` of the
 *    frozen phase follows the stop, and no proposer, critic or diagnostician
 *    of that phase starts after it — the stop interrupts nothing in flight (every attempt ended
 *    before the next began, and the stop's event stands after the last end).
 * 2. DURABLE records, read again from the control plane and the tree: three
 *    red-gate notices (ordinals 1, 2, 3), the ledger (`phaseAttemptOrdinal`
 *    3), the trail `features/001-one/stops/phase1.json` (the ruled stop
 *    reason, K, the first and last ordinal, the key), the events file that
 *    holds the stop, and the last attempt's evidence in place; the run's
 *    digest: exit 2, `stop=frozen_signature`; the run rests
 *    `blocked-on-human` (the `blocked` event), and the independent phase 2
 *    ran after the stop (the run went on; the phase was skipped or ended by
 *    the rule of T116 — never relaunched into).
 * 3. NO RELAUNCH: the stop is not a transient member of annex E §E.3, the
 *    terminal record the engine writes on exit carries `retryable: false`
 *    even where a caller says `true`, and the supervisor's two relaunch
 *    classifier tables (`relaunch-root`, `relaunch-observe`) read the stop
 *    and REFUSE; the root's transition rests `blocked-on-human` (O-33).
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  NEVER_RELAUNCHED,
  refusalOf,
  ROW_THAT_REFUSES_A_BLOCKED_RUN,
} from "@specstride/contracts/state/relaunch-owner";
import { isTransient } from "@specstride/contracts/codes/stop-reasons";
import { terminalRecord } from "../../../packages/core/src/engine/terminal.ts";
import { frozenEndOf } from "../../../packages/core/src/stop/frozen-end.ts";
import {
  buildRelaunchSignals,
  classifyStageReason,
  evaluateRootTable,
  loadRootTable,
} from "../../../packages/pipeline/src/relaunch/root-table.ts";
import {
  buildObserveSignals,
  evaluateObserveTable,
  loadObserveTable,
  terminalSignalsForObserve,
} from "../../../packages/pipeline/src/relaunch/observe-table.ts";
import { transitionRootToBlockedOnHuman } from "../../../packages/pipeline/src/relaunch/transitions.ts";
import {
  attemptsStartedOf,
  callsByPhase,
  digestOf,
  endLinesOf,
  frozenFixture,
  ledgerOf,
  noticesOf,
  runStateOf,
  trailOf,
  trailPathOf,
} from "../../../packages/cli/test/engine/frozen-155-helpers.ts";

/** The events of a run in time order. */
function inTime(f: ReturnType<typeof frozenFixture>) {
  return [...f.events()].sort((left, right) => (left.at ?? "").localeCompare(right.at ?? ""));
}

test("T186 the stop lands between attempts, after the last attempt ended, and nothing of the phase starts after it", async () => {
  const f = frozenFixture("frozen");
  try {
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit, 2);
    const events = inTime(f);
    const ofPhase = (event: (typeof events)[number], phase: number): boolean =>
      event.data.phase !== undefined ? Number(event.data.phase) === phase : false;

    // The ends and the starts of phase 1, in time order.
    const attemptEvents = events.filter(
      (event) =>
        (event.type === "attempt.started" || event.type === "attempt.ended") && ofPhase(event, 1),
    );
    assert.deepEqual(
      attemptEvents.map((event) => `${event.type}:${String(event.data.attempt)}`),
      [
        "attempt.started:1",
        "attempt.ended:1",
        "attempt.started:2",
        "attempt.ended:2",
        "attempt.started:3",
        "attempt.ended:3",
      ],
      "every attempt ENDED before the next began; no fourth starts",
    );
    assert.ok(
      attemptEvents.every(
        (event) => event.data.endCause !== undefined || event.type === "attempt.started",
      ),
    );
    const lastEnd = events.indexOf(attemptEvents[attemptEvents.length - 1]!);
    assert.equal(
      events.filter(
        (event, at) => at > lastEnd && event.type === "attempt.ended" && ofPhase(event, 1),
      ).length,
      0,
      "attempt 3 is the last attempt of the phase",
    );
    assert.equal(events[lastEnd]!.data.endCause, "verification-failed", "a gate death");
    // What follows the last end: the signature record of the attempt (a pure
    // record: the key's fallback), then the phase's end by the stop — nothing
    // else, so no call and no attempt stands between the end and the stop.
    const ended = events.findIndex(
      (event, at) => at > lastEnd && event.type === "phase.ended" && ofPhase(event, 1),
    );
    assert.ok(ended > lastEnd, "the phase ends after the last attempt's end");
    assert.equal(events[ended]!.data.outcome, "blocked", "the phase outcome of the stop (T113)");
    assert.deepEqual(
      events.slice(lastEnd + 1, ended).map((event) => event.type),
      ["recovery.unmet-report-fallback"],
      "between the last end and the phase's end: the signature record only",
    );
    // The run's `blocked` event closes the run, after the independent phase ran.
    const blockedAt = events.findIndex((event) => event.type === "blocked");
    assert.ok(blockedAt > ended, "the run's blocked event follows the phase's end by the stop");
    const afterTheEnd = events.slice(lastEnd + 1);
    assert.equal(
      afterTheEnd.some((event) => event.type === "attempt.started" && ofPhase(event, 1)),
      false,
      "no attempt of the frozen phase starts after the stop",
    );
    for (const type of [
      "recovery.diagnosis_started",
      "recovery.diagnosis_done",
      "critic.started",
      "proposer_cap",
      "iter_start",
    ])
      assert.equal(
        afterTheEnd.some((event) => event.type === type && ofPhase(event, 1)),
        false,
        `${type} of phase 1 after the stop`,
      );
    // What the stop writes, in order: the trail (durable) and the blocked event, then the phase's end.
    const blocked = events[blockedAt]!;
    assert.equal(
      blocked.data.reason,
      "frozen-signature",
      "the blocked reason of the ruling (CQ-155-03, trial A)",
    );
    assert.match(
      String(blocked.data.needs),
      /amend|split|refuse/u,
      "what the run needs names the trail's decisions",
    );
    assert.ok(blockedAt > ended, "the run's blocked event follows the phase's end by the stop");
    assert.notEqual(events[ended]!.data.outcome, "approved");
    // The stop fired at the third rejection: the line names the rule, K and the ordinals.
    assert.deepEqual(endLinesOf(f.output()), [
      "phase 1 ended by the frozen-signature stop (FS-2): 3 consecutive equal gate failures, attempts 1–3; not approved",
      "DIGEST exit=2 stop=frozen_signature cost_usd=<n> commits_blocked=0",
    ]);
    assert.deepEqual(attemptsStartedOf(f, 1), [1, 2, 3]);
  } finally {
    f.restore();
  }
});

test("T186 the stop's records are durable: notices, ledger, trail, events and evidence, read again from disk", async () => {
  const f = frozenFixture("frozen");
  try {
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit, 2);
    const feature = join(f.control, "features", "001-one");

    // The notices: three, by ordinal, each the engine's red-gate notice.
    const notices = noticesOf(f, 1);
    assert.deepEqual(
      notices.map((notice) => notice.ordinal),
      [1, 2, 3],
    );
    for (const notice of notices)
      assert.ok(
        existsSync(join(feature, "feedback", `phase1.${String(notice.ordinal)}.md`)),
        "each notice is on disk",
      );
    // The ledger: three attempts counted, no rejection.
    const ledger = JSON.parse(readFileSync(join(feature, "ledger.json"), "utf8")) as Record<
      string,
      { phaseAttemptOrdinal: number; rejectCount: number }
    >;
    assert.equal(ledger["1"]?.phaseAttemptOrdinal, 3);
    assert.equal(ledger["1"]?.rejectCount, 0);
    assert.deepEqual(ledgerOf(f, 1).phaseAttemptOrdinal, 3);
    // The trail of the stop (data-model.md D7), read from its own file.
    const trailPath = join(feature, "stops", "phase1.json");
    assert.ok(existsSync(trailPath), `the trail is durable: ${trailPathOf(1)}`);
    const trail = JSON.parse(readFileSync(trailPath, "utf8")) as Record<string, unknown>;
    assert.equal(trail.schema, "specstride.frozen-streak/1");
    assert.equal(trail.stopReason, "frozen_signature");
    assert.equal(trail.k, 3);
    assert.deepEqual([trail.firstOrdinal, trail.lastOrdinal], [1, 3]);
    // The key: the failing ids and the exit codes (KY over the notices).
    const key = trail.key as { failingTestIds?: readonly string[]; exitCodes?: readonly number[] };
    assert.deepEqual(key.failingTestIds, ["src/frozen/stuck.test.ts > never passes"]);
    assert.deepEqual(key.exitCodes, [1]);
    assert.equal(trail.ruleId, "FS-2");
    assert.deepEqual(trail.decisions, ["amend", "split", "refuse"]);
    assert.equal(trail.outcome, "blocked");
    assert.equal(
      (trail.trail as readonly string[]).length,
      3,
      "one gist line per archived attempt",
    );
    const read = trailOf(f, 1);
    assert.ok(read !== undefined);
    assert.equal(read.text, readFileSync(trailPath, "utf8"), "the helper reads the same bytes");
    // The events file holds the stop: the `blocked` event is on disk.
    const eventFiles = f.eventFiles();
    assert.ok(
      eventFiles.some((file) =>
        file.text.split("\n").some((line) => line.includes('"type":"blocked"')),
      ),
      "the blocked event is durable",
    );
    // The last attempt's evidence stays in place (F101-FR-014's rule): nothing archived.
    assert.ok(f.files().some((file) => file.path.endsWith("evidence/GATE1-EVIDENCE.md")));
    assert.equal(
      f.files().some((file) => /attempts\/phase1\/attempt3\//u.test(file.path)),
      false,
    );
    // The run went on: the independent phase 2 ran after the stop.
    assert.deepEqual(callsByPhase(f, 2), ["proposer", "critic"], "phase 2 ran after the stop");
    assert.equal(runStateOf(f), "blocked-on-human", "the run rests blocked-on-human");
    assert.deepEqual(digestOf(f.output()), { exit: 2, stop: "frozen_signature" });
  } finally {
    f.restore();
  }
});

test("T186 no supervisor relaunches the stop: non-transient, not retryable, refused by both relaunch tables", async () => {
  const f = frozenFixture("frozen");
  try {
    const exit = await f.run({ rulingsRoot: f.rulings });
    const digest = digestOf(f.output());
    assert.deepEqual(digest, { exit: 2, stop: "frozen_signature" });
    const blocked = f.events().find((event) => event.type === "blocked");
    assert.ok(blocked !== undefined);
    const reason = String(blocked.data.reason);
    const needed = String(blocked.data.needs);

    // §E.3: not a transient member.
    assert.equal(isTransient("frozen_signature"), false);
    assert.deepEqual(
      [frozenEndOf(null, "A").transient, frozenEndOf(null, "A").retryable],
      [false, false],
    );
    // The terminal record: `retryable` false even where the caller says true.
    const terminal = terminalRecord({
      exitCode: exit,
      stopReason: "frozen_signature" as never,
      retryable: true,
      cause: "normal",
      causedBy: "self",
      runId: "run-t186",
      launchId: "launch-t186",
      engineStartId: "e1",
      at: "2026-12-09T00:00:00.000Z",
      phase: 1,
      blocked: { reason, needed },
    });
    assert.equal(terminal.retryable, false);
    assert.deepEqual(terminal.blocked, { reason: "frozen-signature", needed });
    // `supervise observe`: blocked, not retryable → refuse.
    const observed = terminalSignalsForObserve({
      blocked: terminal.blocked?.reason ?? null,
      retryable: terminal.retryable,
      stop_reason: terminal.stopReason,
    });
    assert.deepEqual(observed, { blocked: true, retryable: false, stopReason: "frozen_signature" });
    const observe = evaluateObserveTable(
      loadObserveTable(),
      buildObserveSignals({
        observation: {
          status: "failed",
          launcherExit: exit,
          runState: runStateOf(f),
          stageId: null,
          stageReason: null,
          blocked: observed.blocked,
          retryable: observed.retryable,
        },
      }),
    );
    assert.equal(observe.decision, "refuse", `observe: ${observe.ruleId}:${observe.choice}`);
    // The root's classifier: refuse, and the run rests blocked-on-human (O-33).
    const root = evaluateRootTable(
      loadRootTable(),
      buildRelaunchSignals({
        blocked: observed.blocked,
        retryable: terminal.retryable,
        exitCode: exit,
        cause: "normal",
        stageReasonClass: classifyStageReason("frozen_signature"),
      }),
    );
    assert.equal(root.decision, "refuse", `root: ${root.ruleId}:${root.choice}`);
    const resting = transitionRootToBlockedOnHuman(
      {
        runId: "run-t186",
        state: "running",
        updatedAt: 0,
        launchId: "launch-t186",
        engineStartId: "e1",
        relaunchAttempt: 0,
        relaunchRemaining: 3,
        decisionRuleId: null,
        decisionTableVersion: null,
        exitReason: null,
        detail: null,
        digest: null,
        childExit: null,
      },
      { now: 0, blocked: reason, childExit: exit },
    );
    assert.equal(resting.state, "blocked-on-human");
    assert.equal(resting.relaunchRemaining, 3, "no relaunch was spent");
    assert.equal(
      refusalOf({ state: resting.state, retryable: terminal.retryable }),
      "blocked-on-human",
    );
    assert.ok(NEVER_RELAUNCHED.includes("a run in `blocked-on-human`"));
    assert.equal(ROW_THAT_REFUSES_A_BLOCKED_RUN, "O-33");
  } finally {
    f.restore();
  }
});
