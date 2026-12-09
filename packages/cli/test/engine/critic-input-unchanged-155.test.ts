/**
 * T101 — GUARD: THE CRITIC'S AND THE ACCELERATED ATTEMPT'S INPUTS ARE
 * UNCHANGED (spec 155, US3; F155-FR-030, F155-FR-004), on FX-155-TAP with the
 * stub engine.
 *
 * The reduction of the diagnostician's input must move nothing else: the
 * notice reaches the proposer of the next attempt only (F155-FR-030), and no
 * critic input holds any part of it (F155-FR-004). The run with the switch
 * `loop.diagnostician.idsOnly` on (CQ-155-04 answered A in a temporary ruling
 * record, through the `rulingsRoot` seam) against the same run with it off,
 * read from the stub's trace and the control plane:
 *
 * - every critic prompt is byte-identical (after the one normalisation of the
 *   inertness tests), and so is every `critic-input` record of the control
 *   plane;
 * - the prompt of the ACCELERATED attempt (the proposer's second call, the one
 *   that acts on the hint) is byte-identical: it still carries the notice in
 *   full (quoted in an outside block), digest, marker list, tails and stream
 *   text;
 * - the red-gate notice itself is byte-identical, and so is the sequence of
 *   the run's events and the run's exit;
 * - the switch DID take effect where it is meant to: the diagnostician's
 *   prompt differs, and is the reduced input.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";

import { normalise } from "../../../../tests/inertness/155/normalise.ts";
import { fixture155, type Fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { NOTICE_PATH } from "../../../../tests/inertness/155/baseline.ts";
import { IN_SCOPE, firstNoticeOf } from "./marks-155-helpers.ts";
import { bandOf, idsOnlyFixture, promptsOf } from "./diagnostician-155-helpers.ts";

/** The inputs of a run a critic-class reader or the accelerated attempt received. */
function inputsOf(f: Fixture155): {
  readonly criticPrompts: readonly string[];
  readonly criticInputRecords: readonly string[];
  readonly acceleratedPrompt: string;
  readonly diagnosticianPrompt: string;
  readonly eventTypes: readonly string[];
} {
  const proposers = promptsOf(f, "proposer");
  assert.equal(proposers.length, 2, "a plain attempt and an accelerated one");
  const accelerated = proposers.filter((prompt) => prompt !== proposers[0]);
  assert.equal(accelerated.length, 1, "one accelerated attempt");
  return {
    criticPrompts: promptsOf(f, "critic"),
    criticInputRecords: f
      .records()
      .filter((record) => /critic-input/u.test(record.path))
      .map((record) => record.text),
    acceleratedPrompt: accelerated[0] as string,
    diagnosticianPrompt: promptsOf(f, "diagnostician")[0] as string,
    eventTypes: f.events().map((event) => event.type),
  };
}

test("T101 the critic's and the accelerated attempt's inputs are byte-identical with the switch on and off", async () => {
  // Both runs list the TAP lines under the marker heading (`v2`), so the
  // diagnostician's reduced input holds ids: the vocabulary is not what this
  // guard varies, the switch of the diagnostician's input is.
  const vocabulary = { "loop.digest.markerNotOk": true };
  const off = fixture155("tap", { extraConfig: vocabulary });
  let offInputs: ReturnType<typeof inputsOf>;
  let offExit: number;
  let offNotice: string;
  try {
    offExit = await off.run();
    offInputs = inputsOf(off);
    offNotice = firstNoticeOf(off);
  } finally {
    off.restore();
  }

  const on = idsOnlyFixture({ extraConfig: { "loop.digest.markerNotOk": true } });
  try {
    const exit = await on.run({ rulingsRoot: on.rulings });
    assert.equal(exit, offExit, "the run's exit");
    const onInputs = inputsOf(on);
    const onNotice = firstNoticeOf(on);

    // The switch took effect where it is meant to (so the guard is real).
    assert.notEqual(
      normalise(onInputs.diagnosticianPrompt),
      normalise(offInputs.diagnosticianPrompt),
      "the diagnostician's prompt is not today's under the switch",
    );
    const feedback = bandOf(onInputs.diagnosticianPrompt, "## The feedback");
    for (const id of [...IN_SCOPE])
      assert.ok(feedback.includes(id), `the diagnostician holds the id ${id}`);
    assert.equal(feedback.includes("stdout (last"), false, "the diagnostician holds no tail");

    // The critic's inputs: byte-identical, and they never held the notice.
    assert.equal(onInputs.criticPrompts.length, 1, "one critic call, the passed gate's");
    assert.deepEqual(
      onInputs.criticPrompts.map(normalise),
      offInputs.criticPrompts.map(normalise),
      "every critic prompt",
    );
    assert.deepEqual(
      onInputs.criticInputRecords.map(normalise),
      offInputs.criticInputRecords.map(normalise),
      "every critic-input record of the control plane",
    );
    for (const text of [...onInputs.criticPrompts, ...onInputs.criticInputRecords]) {
      assert.equal(NOTICE_PATH.test(text), false, "no notice path in a critic input");
      assert.equal(/### CMD-/u.test(text), false, "no command heading in a critic input");
      assert.equal(
        /Failing assertions \/ tests:/u.test(text),
        false,
        "no marker list in a critic input",
      );
      assert.equal(/not ok /u.test(text), false, "no TAP line in a critic input");
    }

    // The accelerated attempt's input: byte-identical, and still today's —
    // the notice in full, digest, tails and stream text.
    assert.equal(
      normalise(onInputs.acceleratedPrompt),
      normalise(offInputs.acceleratedPrompt),
      "the accelerated attempt's prompt",
    );
    for (const text of [onInputs.acceleratedPrompt, offInputs.acceleratedPrompt]) {
      assert.ok(
        text.includes("## What actually failed"),
        "the accelerated prompt quotes the notice",
      );
      assert.ok(/^### CMD-[0-9a-f]{20} — exit 1$/mu.test(text), "the digest's heading");
      assert.ok(/Failing assertions \/ tests:/u.test(text), "the digest's marker list");
      assert.ok(/^stdout \(last \d+ lines\):/mu.test(text), "the digest's tail");
      assert.ok(/^ok \d+ - /mu.test(text), "the digest's stream text");
      for (const id of IN_SCOPE) assert.ok(text.includes(id), `the accelerated prompt holds ${id}`);
    }

    // Nothing else moved: the notice, the events.
    assert.equal(normalise(onNotice), normalise(offNotice), "the red-gate notice");
    assert.deepEqual(onInputs.eventTypes, offInputs.eventTypes, "the sequence of the events");
  } finally {
    on.restore();
  }
});
