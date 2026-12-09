/**
 * T121 — THE CLOSED SETS WITH THE STOP ON AND OFF (spec 155, US4;
 * F155-SC-010, F155-FR-002) on the fixture set of spec 155
 * (`tests/fixtures/155/{tap,frozen,moving,deps,bound,slice,oracle,cgate,quota}`):
 * every fixture is run with every switch of the feature off, and again with
 * `loop.stop.frozenSignature` on under trial rulings; the sets of what the
 * runs end with are compared.
 *
 * With the stop on, over the whole fixture set:
 *
 *  - the EXIT CODES are a subset of those with it off (F155-FR-002: no exit
 *    code is added);
 *  - the STOP REASONS are a subset of those with it off plus the one ruled
 *    member, `frozen_signature` (CQ-155-02 A);
 *  - the BLOCKED REASONS emitted are a subset of those with it off plus the
 *    one ruled member, `frozen-signature` (CQ-155-03, the trial ruling A);
 *  - the RUN STATES a reader derives are a subset of those with it off plus
 *    `blocked-on-human`, the existing state §E.2 gives every blocked reason —
 *    no run state is added, and no run reads `finished` that is not;
 *  - the PHASE OUTCOMES are a subset plus the existing `blocked` (closed-set
 *    deltas, row 3: none is added);
 *  - the kinds the attempts ended as, the kinds of rejection and the event
 *    types other than the proposed `phase.skipped` (CQ-155-16) and the
 *    EXISTING `blocked` of §E.2 (which no fixture of the set emits with the
 *    stop off) are subsets of those with it off: no attempt kind, kind of
 *    rejection or validation class is added.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { SWITCH_KEYS_155, fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { digestOf, frozenFixture, runStateOf } from "./frozen-155-helpers.ts";

/** The fixture set of `contracts/fixtures-155.json` that has a directory (the recorded workspaces and the baseline do not). */
const FIXTURES = Object.freeze([
  "tap",
  "frozen",
  "moving",
  "deps",
  "bound",
  "slice",
  "oracle",
  "cgate",
  "quota",
] as const);

/** The one ruled member of each closed set the stop proposes (data-model.md D13; closed-set-deltas.md rows 1 to 3). */
const RULED = Object.freeze({
  stopReason: "frozen_signature",
  blockedReason: "frozen-signature",
  phaseOutcome: "blocked",
  runState: "blocked-on-human",
  eventType: "phase.skipped",
});

type Observed = {
  readonly exits: Set<number>;
  readonly stops: Set<string>;
  readonly blockedReasons: Set<string>;
  readonly states: Set<string>;
  readonly phaseOutcomes: Set<string>;
  readonly attemptEnds: Set<string>;
  readonly eventTypes: Set<string>;
};

function observe(f: ReturnType<typeof fixture155>): Observed {
  const events = f.events();
  return {
    exits: new Set([digestOf(f.output())?.exit ?? -1]),
    stops: new Set([digestOf(f.output())?.stop ?? "?"]),
    blockedReasons: new Set(
      events.filter((event) => event.type === "blocked").map((event) => String(event.data.reason)),
    ),
    states: new Set([runStateOf(f)]),
    phaseOutcomes: new Set(
      events
        .filter((event) => event.type === "phase.ended")
        .map((event) => String(event.data.outcome)),
    ),
    attemptEnds: new Set(
      events
        .filter((event) => event.type === "attempt.ended")
        .map((event) => String(event.data.endCause)),
    ),
    eventTypes: new Set(events.map((event) => event.type)),
  };
}

function union(sets: readonly Observed[]): Observed {
  const keys = [
    "exits",
    "stops",
    "blockedReasons",
    "states",
    "phaseOutcomes",
    "attemptEnds",
    "eventTypes",
  ] as const;
  return Object.fromEntries(
    keys.map((key) => [key, new Set(sets.flatMap((set) => [...set[key]]))]),
  ) as unknown as Observed;
}

function subsetOf(on: Set<string | number>, allowed: Set<string | number>, what: string): void {
  for (const member of on) {
    assert.ok(
      allowed.has(member),
      `${what} with the stop on ⊆ off plus the ruled member: ${String(member)} is in ${[...allowed].join(", ")}`,
    );
  }
}

test("T121 on the fixture set the exit codes, stop reasons and run states with the switch on are a subset of those with it off plus the ruled member", async () => {
  const off: Observed[] = [];
  const on: Observed[] = [];
  for (const name of FIXTURES) {
    // Every switch of the feature off: the fixture's own configuration.
    const fOff = fixture155(name, { captureOutput: true });
    try {
      await fOff.run();
      off.push(observe(fOff));
    } finally {
      fOff.restore();
    }
    // The stop on under trial rulings; every other switch as the fixture holds it.
    const fOn = frozenFixture(name, { extraConfig: { "loop.digest.markerNotOk": false } });
    try {
      await fOn.run({ rulingsRoot: fOn.rulings });
      on.push(observe(fOn));
    } finally {
      fOn.restore();
    }
  }
  const offAll = union(off);
  const onAll = union(on);
  // The sets the baseline holds, so the comparison is not vacuous.
  assert.deepEqual([...offAll.exits].sort(), [0, 2]);
  assert.deepEqual([...offAll.stops].sort(), ["max_rejects", "none"]);
  assert.deepEqual([...offAll.states].sort(), ["failed", "finished"]);
  assert.deepEqual([...offAll.phaseOutcomes], ["approved"]);
  assert.ok(offAll.eventTypes.size > 20, "the event types of the baseline were read");

  // No exit code is added.
  subsetOf(onAll.exits, offAll.exits, "exit codes");
  // One ruled member per closed set, and nothing else.
  subsetOf(onAll.stops, new Set([...offAll.stops, RULED.stopReason]), "stop reasons");
  subsetOf(
    onAll.blockedReasons,
    new Set([...offAll.blockedReasons, RULED.blockedReason]),
    "blocked reasons",
  );
  subsetOf(onAll.states, new Set([...offAll.states, RULED.runState]), "run states");
  subsetOf(
    onAll.phaseOutcomes,
    new Set([...offAll.phaseOutcomes, RULED.phaseOutcome]),
    "phase outcomes",
  );
  // Nothing is added at all: attempt kinds, kinds of rejection, and every
  // event type but the proposed `phase.skipped`.
  subsetOf(onAll.attemptEnds, offAll.attemptEnds, "the ends of the attempts");
  // `blocked` is the EXISTING event of every blocked path of annex E §E.2
  // (F152-FR-006's `commit-gate`, `budget-cap`, `source-changed` emit it);
  // no fixture of the set blocks with the stop off, so it is named here as
  // the existing member it is, beside the one proposed event.
  subsetOf(
    onAll.eventTypes,
    new Set([...offAll.eventTypes, RULED.eventType, "blocked"]),
    "event types",
  );
  // The ruled members appear with the stop on, and never with it off.
  assert.equal(onAll.stops.has(RULED.stopReason), true);
  assert.equal(onAll.blockedReasons.has(RULED.blockedReason), true);
  assert.equal(onAll.states.has(RULED.runState), true);
  assert.equal(onAll.phaseOutcomes.has(RULED.phaseOutcome), true);
  assert.equal(onAll.eventTypes.has(RULED.eventType), true);
  for (const member of [RULED.stopReason] as const) {
    assert.equal(offAll.stops.has(member), false, `${member} never appears with the stop off`);
  }
  assert.equal(offAll.blockedReasons.has(RULED.blockedReason), false);
  assert.equal(offAll.eventTypes.has(RULED.eventType), false);
  // No `finished` that is not: with the stop on a run reads `finished` only
  // where it did with the stop off (exit 0, every phase approved).
  assert.deepEqual(
    FIXTURES.filter((_, index) => on[index]!.states.has("finished")),
    FIXTURES.filter((_, index) => off[index]!.states.has("finished")),
    "a run reads `finished` with the stop on exactly where it did with it off",
  );
  assert.ok(
    on.some((set) => set.states.has("finished")),
    "some fixture finishes under both",
  );
  assert.equal(SWITCH_KEYS_155.includes("loop.stop.frozenSignature"), true);
});
