/**
 * T074 of spec 155, US3 — the one ingress for every new line of the notice
 * (F155-FR-029, F155-FR-075), on the engine's notice builder
 * `redGateFeedbackOf` of `packages/cli/src/engine/gate-feedback.ts`:
 *
 *  - every line that derives from command output (the marker lines, the
 *    tails) passes the one ingress `checkOutputPortOf` (`gate-feedback.ts`)
 *    before any renderer sees it — a spy on the engine's `document` sees the
 *    streams, and a secret planted in a marker line does not survive;
 *  - a redactor that cannot clear a stream drops it: the notice carries the
 *    mark `output dropped (redactor-unavailable)`, no byte of the stream,
 *    and the frame stays whole;
 *  - the `flaky` line (F155-FR-031) and the marker lines stand INSIDE the
 *    engine-labelled frame: under `## What actually failed`, between the
 *    command's heading and `## References`, outside any fenced stream block
 *    for the lines the engine states itself.
 *
 * No model is called.
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  CLOSING_SENTENCE,
  REFERENCES_HEADING,
  SUMMARY_UNAVAILABLE,
  WHAT_FAILED_HEADING,
} from "../../../verification/src/gate/feedback.ts";
import {
  CHECK_OUTPUT_CLASS,
  type CommandOutputIngress,
} from "../../../verification/src/gate/ingress.ts";
import { MARKERS_HEADING } from "../../../verification/src/summary/failure-summary.ts";
import { createIngress } from "../../../observability/src/ingress/ingress.ts";
import {
  checkOutputPortOf,
  REDACTOR_UNAVAILABLE_MARK,
  redGateFeedbackOf,
  type EngineIngress,
  type FailedGateCommand,
} from "../../src/engine/gate-feedback.ts";

/** The engine's real ingress, at the cap the engine gives a change document. */
const REAL_INGRESS_CAP_BYTES = 200_000;

/** One failed command as the engine captures it, with F148-FR-016's condition (T069's capture). */
function failedCommand(overrides: Partial<FailedGateCommand> = {}): FailedGateCommand {
  return {
    commandId: "check",
    executable: "node",
    args: ["--test"],
    cwd: "/work",
    exitCode: 1,
    signal: null,
    stdout: ["ok 1 - filler", "not ok 2 - alpha adds", "FAILED test_beta - expected 2"].join("\n"),
    stderr: "    at frame 1 (fake-stack.ts:1:1)\n",
    flaky: true,
    rerun: { exitCode: 0, signal: null, passed: true },
    observedResults: [
      { at: "in the batch", exitCode: 1, signal: null, passed: false },
      { at: "alone", exitCode: 0, signal: null, passed: true },
    ],
    ...overrides,
  };
}

/** A spy on the engine's `document`: every text it is handed, and what it answers. */
function spyIngress(answer: { readonly dropped: boolean } = { dropped: false }): {
  readonly ingress: EngineIngress;
  readonly seen: string[];
} {
  const seen: string[] = [];
  return {
    seen,
    ingress: {
      document: (text: string, _capBytes: number) => {
        seen.push(text);
        return answer.dropped ? { text: "", dropped: true } : { text, dropped: false };
      },
    },
  };
}

const portOf = (engine: EngineIngress): CommandOutputIngress =>
  checkOutputPortOf(engine, REAL_INGRESS_CAP_BYTES);

/** The notice for one command through the given ingress. */
function noticeOf(command: FailedGateCommand, ingress: CommandOutputIngress): string {
  return redGateFeedbackOf({
    phase: 1,
    gateResultCode: 10,
    commands: () => [command],
    plan: "run:r:verification:plan",
    record: "attempt:1:1:1:verification",
    ingress,
  });
}

/** The text between two headings, as the notice orders them. */
function between(text: string, from: string, to: string): string {
  const start = text.indexOf(from);
  const end = text.indexOf(to);
  assert.ok(start >= 0 && end > start, `${from} … ${to}: ${text}`);
  return text.slice(start, end);
}

test("T074 every line of command output passes the one ingress before a renderer sees it", () => {
  const spy = spyIngress();
  const command = failedCommand();
  const text = noticeOf(command, portOf(spy.ingress));
  // The port handed the engine's `document` the two streams of the command —
  // the one ingress, and the only way to a renderer (F153-FR-003).
  assert.equal(spy.seen.length, 2, `the two streams went through the port: ${spy.seen.length}`);
  assert.ok(spy.seen.includes(command.stdout), "stdout as captured");
  assert.ok(spy.seen.includes(command.stderr), "stderr as captured");
  // The marker lines are rendered from what the port wrote back.
  const digest = between(text, WHAT_FAILED_HEADING, REFERENCES_HEADING);
  assert.ok(digest.includes("- `FAILED test_beta - expected 2`"), "a marker line stands");
  assert.ok(!digest.includes("not ok 2 - alpha adds") || text.includes("not ok 2 - alpha adds"));
});

test("T074 a secret planted in a marker line does not survive the one ingress", () => {
  const secret = "sk-live-" + "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6";
  const command = failedCommand({
    stdout: `FAILED case_one - broke\nFAILED ${secret} token leaked\n`,
    stderr: "",
  });
  const text = noticeOf(command, portOf(createIngress()));
  assert.ok(!text.includes(secret), `no byte of the secret: ${text}`);
  const markers = text.split("\n").filter((line) => line.startsWith("- `FAILED"));
  assert.ok(
    markers.every((line) => !line.includes(secret)),
    `the marker lines hold no secret: ${JSON.stringify(markers)}`,
  );
});

test("T074 a redactor that drops the stream gives the mark, and the frame stays", () => {
  const spy = spyIngress({ dropped: true });
  const text = noticeOf(failedCommand(), portOf(spy.ingress));
  // The mark of the drop (row 90), once per stream, and no byte of either.
  const mark = `output dropped (${REDACTOR_UNAVAILABLE_MARK})`;
  assert.equal(text.split(mark).length - 1, 2, `the mark for each stream: ${text}`);
  assert.ok(!text.includes("test_beta"), "the dropped marker line is gone");
  assert.ok(!text.includes("fake-stack.ts"), "the dropped stderr is gone");
  // The frame: heading, the digest heading, the command, References, the close.
  assert.ok(text.startsWith("# Phase 1 deterministic verification gate rejected\n"), "the heading");
  assert.ok(text.includes(`${WHAT_FAILED_HEADING}\n`), "## What actually failed");
  assert.ok(text.includes("### check — exit 1"), "the command's heading stays");
  assert.ok(text.includes("`node --test`  (cwd: /work)"), "the argument line stays");
  assert.match(text, /^flaky: \[exit 1, exit 0\]$/mu, "the flaky line stays: it is no stream text");
  assert.ok(text.includes(REFERENCES_HEADING), "## References");
  assert.ok(text.replace(/\n+$/u, "").endsWith(CLOSING_SENTENCE), "the closing sentence");
  assert.ok(!text.includes(SUMMARY_UNAVAILABLE), "the digest exists: no placeholder");
  // The port was asked for both streams and dropped both.
  assert.equal(spy.seen.length, 2);
});

test("T074 the new lines stand inside the engine-labelled frame", () => {
  const command = failedCommand();
  const text = noticeOf(command, portOf(createIngress()));
  const digest = between(text, WHAT_FAILED_HEADING, REFERENCES_HEADING);
  const lines = digest.split("\n");
  const atHeading = lines.indexOf("### check — exit 1");
  const atFlaky = lines.indexOf("flaky: [exit 1, exit 0]");
  const atMarkers = lines.indexOf(MARKERS_HEADING);
  const atMarker = lines.indexOf("- `FAILED test_beta - expected 2`");
  assert.ok(atHeading >= 0 && atFlaky > atHeading, "the flaky line follows the command's heading");
  assert.ok(
    atMarkers > atFlaky && atMarker > atMarkers,
    "the marker lines follow, under their heading",
  );
  // Each of these lines is OUTSIDE every fenced block: it is the engine's own
  // statement, framed as engine-labelled data, not quoted stream text.
  let inside = false;
  const outside = new Set<number>();
  lines.forEach((line, index) => {
    if (line.trim() === "```") inside = !inside;
    else if (!inside) outside.add(index);
  });
  for (const at of [atHeading, atFlaky, atMarkers, atMarker]) {
    assert.ok(outside.has(at), `line ${String(at)} is outside the fences: ${lines[at]}`);
  }
  // And they are after the frame's own four lines of the as-is notice.
  assert.ok(text.indexOf("## What actually failed") > text.indexOf("will NOT change this result."));
});

test("T074 the port keeps the class and the fail-closed drop of the one ingress", () => {
  const spy = spyIngress({ dropped: true });
  const port = portOf(spy.ingress);
  const refused = port("FAILED x\n", CHECK_OUTPUT_CLASS);
  assert.equal(refused.ok, false);
  assert.ok(refused.dropped === true, "dropped, fail-closed");
  if (refused.ok) throw new Error("unreachable");
  assert.equal(refused.mark, REDACTOR_UNAVAILABLE_MARK);
  assert.equal(refused.ingressClass, CHECK_OUTPUT_CLASS);
});
