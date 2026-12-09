/**
 * T119 — THE RUN GOES ON (spec 155, US4; F155-FR-041, -042; F155-SC-010) on
 * FX-155-DEPS with `loop.stop.frozenSignature` on under trial rulings: three
 * phases — 1 freezes, 2 declares `depends-on: [1]`, 3 declares none.
 *
 * Read from the control plane and the stub's own trace:
 *
 *  - phase 1 ends `blocked` by the stop (FS-2) with its trail;
 *  - phase 2 is SKIPPED with its reason `prerequisite-blocked` (PA-1): the
 *    event `phase.skipped` names it and the phase it depends on, no attempt
 *    of it starts and no call is made for it;
 *  - phase 3 RUNS: its attempt starts, the critic approves it, its task is
 *    ticked and its commit stands;
 *  - the run ends `blocked-on-human`: engine exit 2, the stop reason
 *    `frozen_signature` (CQ-155-02 A) on the digest, the existing event
 *    `blocked` with the blocked reason `frozen-signature` (CQ-155-03 A, the
 *    trial ruling) — and NEVER `finished`: no `run.ended` all-approved, no
 *    DONE line, no exit 0.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { refusalOf } from "@specstride/contracts/state/relaunch-owner";

import {
  attemptsStartedOf,
  callsByPhase,
  digestOf,
  frozenFixture,
  runEndsOf,
  runStateOf,
  trailOf,
} from "./frozen-155-helpers.ts";

test("T119 phase 2 is skipped with its reason, phase 3 runs, the run ends blocked-on-human with exit 2", async () => {
  const f = frozenFixture("deps");
  try {
    // The trial rulings the switch reads: CQ-155-03 A (the blocked reason
    // `frozen-signature`), with CQ-155-02's `frozen_signature` as the stop reason.
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit, 2, "engine exit 2 (F155-FR-039)");
    const digest = digestOf(f.output());
    assert.deepEqual(digest, { exit: 2, stop: "frozen_signature" });

    // Phase 1 froze: blocked by the stop, its trail on the control plane.
    assert.deepEqual(attemptsStartedOf(f, 1), [1, 2, 3]);
    const ended1 = f
      .events()
      .find((event) => event.type === "phase.ended" && event.data.phase === 1);
    assert.equal(ended1?.data.outcome, "blocked");
    assert.ok(trailOf(f, 1) !== undefined, "the trail of the frozen phase is written");
    assert.match(
      f.output(),
      /phase 1 ended by the frozen-signature stop \(FS-2\): 3 consecutive equal gate failures, attempts 1–3; not approved/u,
    );

    // Phase 2 is skipped with its reason (PA-1): the event names the phase,
    // the reason and the blocked dependency; nothing of it is worked.
    const skipped = f.events().filter((event) => event.type === "phase.skipped");
    assert.equal(skipped.length, 1, "exactly one phase is skipped");
    assert.deepEqual(skipped[0]?.data, {
      phase: 2,
      reason: "prerequisite-blocked",
      ruleId: "PA-1",
      prerequisite: [1],
    });
    assert.match(
      f.output(),
      /phase 2 skipped \(prerequisite-blocked, PA-1\): it depends on phase 1, which ended without an approval/u,
    );
    assert.deepEqual(attemptsStartedOf(f, 2), [], "no attempt of phase 2 starts");
    assert.deepEqual(callsByPhase(f, 2), [], "no call is made for phase 2");
    assert.equal(
      f.events().some((event) => event.type === "phase.started" && event.data.phase === 2),
      false,
      "phase 2 is never entered",
    );
    const tasks = readFileSync(join(f.work, "specs/001-one/tasks.md"), "utf8");
    assert.match(tasks, /^- \[ \] T002 /mu, "the skipped phase's task is not ticked");

    // Phase 3 runs: its attempt, the critic's approval, the tick and the commit.
    assert.deepEqual(attemptsStartedOf(f, 3), [1]);
    assert.deepEqual(callsByPhase(f, 3), ["proposer", "critic"]);
    const ended3 = f
      .events()
      .find((event) => event.type === "phase.ended" && event.data.phase === 3);
    assert.equal(ended3?.data.outcome, "approved");
    assert.match(tasks, /^- \[x\] T003 /mu);
    assert.ok(
      f.commits().some((subject) => /phase 3\b/u.test(subject)),
      f.commits().join(" | "),
    );

    // The run ends blocked-on-human, never finished.
    const blocked = f.events().filter((event) => event.type === "blocked");
    assert.equal(blocked.length, 1, "the existing `blocked` event ends the run");
    assert.equal(
      blocked[0]?.data.reason,
      "frozen-signature",
      "CQ-155-03 A, read from the ruling record",
    );
    assert.equal(blocked[0]?.data.ruleId, "PA-9");
    assert.match(String(blocked[0]?.data.needs), /phase 1: 3 consecutive equal gate failures/u);
    assert.match(
      f.output(),
      /\[001-one\] blocked: frozen-signature: phase 1: 3 consecutive equal gate failures/u,
    );
    assert.equal(runStateOf(f), "blocked-on-human");
    assert.deepEqual(runEndsOf(f), [], "no `run.ended` at all: never all-approved");
    assert.doesNotMatch(f.output(), /DONE — all \d+ phase\(s\) approved/u);
    assert.doesNotMatch(f.output(), /DIGEST exit=0/u);
    assert.doesNotMatch(f.output(), /stop=max_rejects/u, "not the reject limit's end");
    // A supervisor reads it as blocked on a human: never relaunched (T120).
    assert.equal(refusalOf({ state: runStateOf(f), retryable: false }), "blocked-on-human");
  } finally {
    f.restore();
  }
});
