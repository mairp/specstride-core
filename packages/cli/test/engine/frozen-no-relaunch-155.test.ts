/**
 * T120 — THE STOP IS NOT RELAUNCHED (spec 155, US4; F155-FR-039, -073) on
 * FX-155-FROZEN with the stop on under trial rulings.
 *
 * The run ends with engine exit 2 and the stop reason `frozen_signature`, and
 * emits the existing `blocked` event with the blocked reason CQ-155-03 ruled.
 * From what the run left, the terminal record of the stop (core
 * `terminalRecord`, annex B §B.15) carries `retryable: false` — the stop is
 * not a transient member of §E.3, whatever a caller decides — and the two
 * relaunch classifier tables of the supervisor (§F.4: `relaunch-root`, the
 * root's; `relaunch-observe`, `supervise observe`'s) read it and REFUSE:
 * the run rests `blocked-on-human` (the root's T8/T9 transition), and the
 * list of what is never relaunched names it (O-33).
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  NEVER_RELAUNCHED,
  refusalOf,
  ROW_THAT_REFUSES_A_BLOCKED_RUN,
} from "@specstride/contracts/state/relaunch-owner";
import { isTransient } from "@specstride/contracts/codes/stop-reasons";
import { terminalRecord } from "../../../core/src/engine/terminal.ts";
import { frozenEndOf } from "../../../core/src/stop/frozen-end.ts";
import {
  buildRelaunchSignals,
  classifyStageReason,
  evaluateRootTable,
  loadRootTable,
} from "../../../pipeline/src/relaunch/root-table.ts";
import {
  buildObserveSignals,
  evaluateObserveTable,
  loadObserveTable,
  terminalSignalsForObserve,
} from "../../../pipeline/src/relaunch/observe-table.ts";
import { transitionRootToBlockedOnHuman } from "../../../pipeline/src/relaunch/transitions.ts";
import { digestOf, frozenFixture, runStateOf } from "./frozen-155-helpers.ts";

test("T120 the supervisor's relaunch table reads the stop as non-transient and does not relaunch", async () => {
  const f = frozenFixture("frozen");
  try {
    const exit = await f.run({ rulingsRoot: f.rulings });
    const digest = digestOf(f.output());
    assert.deepEqual(digest, { exit: 2, stop: "frozen_signature" });
    const blocked = f.events().find((event) => event.type === "blocked");
    assert.ok(blocked !== undefined, "the run ended through the `blocked` event");
    const reason = String(blocked.data.reason);
    const needed = String(blocked.data.needs);

    // The stop is not a transient member of §E.3: a member the table does not
    // hold reads transient No, and `retryable` is never true for it.
    assert.equal(isTransient("frozen_signature"), false);
    const end = frozenEndOf(null, "A");
    assert.equal(end.transient, false);
    assert.equal(end.retryable, false);

    // The terminal record of the stop, as the engine writes it on every exit
    // path (F101-FR-036): `retryable` false even where a caller decides
    // `true`, and the blocked reason with what the run needs.
    const terminal = terminalRecord({
      exitCode: exit,
      stopReason: digest?.stop as never,
      retryable: true,
      cause: "normal",
      causedBy: "self",
      runId: "run-t120",
      launchId: "launch-t120",
      engineStartId: "e1",
      at: "2026-12-09T00:00:00.000Z",
      phase: 1,
      blocked: { reason, needed },
    });
    assert.equal(terminal.exitCode, 2);
    assert.equal(terminal.retryable, false);
    assert.deepEqual(terminal.blocked, { reason: "frozen-signature", needed });

    // `supervise observe` reads the terminal record: blocked, not retryable.
    const observed = terminalSignalsForObserve({
      blocked: terminal.blocked?.reason ?? null,
      retryable: terminal.retryable,
      stop_reason: terminal.stopReason,
    });
    assert.deepEqual(observed, {
      blocked: true,
      retryable: false,
      stopReason: "frozen_signature",
    });
    const observeSignals = buildObserveSignals({
      observation: {
        status: "failed",
        launcherExit: 2,
        runState: runStateOf(f),
        stageId: null,
        stageReason: null,
        blocked: observed.blocked,
        retryable: observed.retryable,
      },
    });
    assert.equal(observeSignals.stageReasonClass, "other", "not a transient stage reason");
    const observeDecision = evaluateObserveTable(loadObserveTable(), observeSignals);
    assert.equal(
      observeDecision.decision,
      "refuse",
      `observe: ${observeDecision.ruleId}:${observeDecision.choice}`,
    );

    // The root's classifier: the stop classifies `other` (not transient), the
    // run is blocked and not retryable → refuse, never relaunch.
    const rootSignals = buildRelaunchSignals({
      blocked: observed.blocked,
      retryable: terminal.retryable,
      exitCode: exit,
      cause: "normal",
      stageReasonClass: classifyStageReason("frozen_signature"),
    });
    assert.equal(rootSignals.stageReasonClass, "other");
    const rootDecision = evaluateRootTable(loadRootTable(), rootSignals);
    assert.equal(
      rootDecision.decision,
      "refuse",
      `root: ${rootDecision.ruleId}:${rootDecision.choice}`,
    );

    // The run rests `blocked-on-human` (T8/T9 of the root), and the list of
    // what is never relaunched names it (O-33).
    const resting = transitionRootToBlockedOnHuman(
      {
        runId: "run-t120",
        state: "running",
        updatedAt: 0,
        launchId: "launch-t120",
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
    assert.equal(resting.childExit, 2);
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
