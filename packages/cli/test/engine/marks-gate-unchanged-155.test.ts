/**
 * T093 — THE GATE IS UNCHANGED BY THE MARKS (spec 155, US3; F155-SC-007,
 * F155-FR-034; constraint 13 "marks, never selections"), on FX-155-TAP with
 * the stub engine: two runs of the same fixture — the marks off (the
 * fixture's configuration) and the marks on (`loop.digest.marks` and
 * `loop.digest.markerNotOk`, the ruling copy of CQ-155-26 answered A) — read
 * from the engine's own event stream, control plane and notice, never from
 * what the engine says.
 *
 * With the marks on the runtime runs the gate's declared commands once more,
 * on the base tree, before the attempt (the capture, T087). What must NOT
 * change is the gate itself:
 *
 *  - its ARGV: every command the verification plan declares, as the plan
 *    record and the notice's argument lines spell them (paths normalised);
 *  - their ORDER: the sequence of the run's events, type by type, and of the
 *    gate's `check.*` / `verification.*` events, command by command;
 *  - its EXIT CODE: the gate's own result code (10) and each command's exit
 *    code in the notice, the `verification.ended` results, and the run's exit.
 *
 * The notice differs only by the mark lines (and the marker section the
 * `markerNotOk` switch adds); everything else in it is compared.
 *
 * No model is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";

import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import type { RunEvent } from "../../../../tests/inertness/155/helpers.ts";
import { baselineOf } from "../../../../tests/inertness/155/baseline.ts";
import { normalise } from "../../../../tests/inertness/155/normalise.ts";
import { digestOf, firstNoticeOf, marksFixture, outsideFences } from "./marks-155-helpers.ts";

/** A run of the tap fixture, as the gate sees it. */
type GateView = {
  readonly exit: number;
  readonly eventTypes: readonly string[];
  readonly gateEvents: readonly string[];
  readonly planCommands: readonly string[];
  readonly noticeCommands: readonly string[];
  readonly noticeGateCode: string;
  readonly failedGates: number;
};

/** The gate's view of a finished run, read back from records and events. */
function gateViewOf(f: ReturnType<typeof fixture155>, exit: number): GateView {
  const events = f.events();
  const gateEvents = events
    .filter((event: RunEvent) => /^(verification|check)\./u.test(event.type))
    .map((event: RunEvent) => normalise(`${event.type} ${JSON.stringify(event.data)}`));
  const plan = f.records().find((record) => /verification-plan\.json$/u.test(record.path));
  assert.ok(plan !== undefined, "the plan record exists");
  const planCommands = (
    JSON.parse(plan.text).commands as readonly {
      argv?: string[];
      args: string[];
      executable: string;
    }[]
  ).map((command) => normalise(`${command.executable} ${command.args.join(" ")}`));
  const notice = firstNoticeOf(f);
  const lines = outsideFences(digestOf(notice));
  const noticeCommands = lines.filter((line) => /^### CMD-/u.test(line) || /^`/u.test(line));
  const code = /fixed-argv verification gate failed \(exit (\d+)\)/u.exec(notice);
  assert.ok(code !== null, `the notice states the gate's code:\n${notice}`);
  return {
    exit,
    eventTypes: events.map((event) => event.type),
    gateEvents,
    planCommands,
    noticeCommands: noticeCommands.map(normalise),
    noticeGateCode: code[1]!,
    failedGates: events.filter(
      (event) => event.type === "verification.ended" && event.data.result !== "passed",
    ).length,
  };
}

test("T093 with the marks on and off, the gate's argv, order and exit code are identical", async () => {
  const off = fixture155("tap");
  let viewOff: GateView;
  try {
    viewOff = gateViewOf(off, await off.run());
  } finally {
    off.restore();
  }
  const on = marksFixture();
  let viewOn: GateView;
  try {
    viewOn = gateViewOf(on, await on.run({ rulingsRoot: on.rulings }));
    // The marks were really on: the capture record and the mark lines exist.
    assert.ok(on.records().some((r) => /verification\/phase1\.base\.json$/u.test(r.path)));
    assert.ok(firstNoticeOf(on).includes("marks: baseline "));
  } finally {
    on.restore();
  }

  assert.equal(
    viewOff.exit,
    baselineOf("tap", "default").exit,
    "off: the run ends as its baseline",
  );
  // The exit code: the run's, the gate's own, each failed command's.
  assert.equal(viewOn.exit, viewOff.exit, "the run's exit code");
  assert.equal(viewOn.noticeGateCode, viewOff.noticeGateCode, "the gate's own result code");
  assert.deepEqual(
    viewOn.noticeCommands,
    viewOff.noticeCommands,
    "each command's heading and exit code, and its argv",
  );
  // The argv, as the plan declares it.
  assert.deepEqual(viewOn.planCommands, viewOff.planCommands, "the plan's commands");
  assert.ok(viewOn.planCommands.length > 0);
  // The order: the whole event stream, type by type, and the gate's events.
  assert.deepEqual(viewOn.eventTypes, viewOff.eventTypes, "the sequence of the run's events");
  assert.deepEqual(
    viewOn.gateEvents,
    viewOff.gateEvents,
    "the gate's check and verification events, command by command",
  );
  assert.equal(viewOn.failedGates, 1, "one red gate, as off");
  assert.equal(viewOff.failedGates, 1);
});
