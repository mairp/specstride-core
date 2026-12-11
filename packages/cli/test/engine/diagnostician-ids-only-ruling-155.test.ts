/**
 * T100 — THE SWITCH REFUSES `on` WHILE THE RULING IS OPEN (spec 155, US3;
 * F155-FR-030, F155-FR-011), on FX-155-TAP with the stub engine.
 *
 * The shipped ruling record holds CQ-155-04 `answer: null`. With
 * `loop.diagnostician.idsOnly` asked on and NO ruling copy given, the switch
 * reads off with a configuration warning naming the open row, and the
 * diagnostician's prompt is TODAY's: its `## The feedback` band is the
 * red-gate notice as the control plane holds it — argument line, marker
 * list, tails and stream text included — and its history entry is today's
 * one-line gist; the whole prompt, after the one normalisation of the
 * inertness tests, is byte-identical to the prompt of a run with the switch
 * not asked.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";

import { gistOf } from "../../../core/src/gate/feedback.ts";
import { rulingOf } from "../../../contracts/src/rulings/rulings-155.ts";

import { normalise } from "../../../../tests/inertness/155/normalise.ts";
import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { firstNoticeOf } from "./marks-155-helpers.ts";
import { bandOf, idsOnlyFixture, promptsOf } from "./diagnostician-155-helpers.ts";
import { rulingsCopyOf } from "./signature-155-helpers.ts";
import { join } from "node:path";

test("T100 with the ruling of CQ-155-04 null the switch refuses on, and the diagnostician's prompt is today's", async () => {
  // The shipped record answers CQ-155-04 A (2026-12-10); the refusal is read under a trial copy that opens it.
  assert.equal(rulingOf("CQ-155-04")?.answer, "A", "CQ-155-04 is answered A in the shipped record");

  // A run with the switch not asked: today's prompt.
  const off = fixture155("tap", { captureOutput: true });
  let offPrompt: string;
  let offExit: number;
  try {
    offExit = await off.run();
    const prompts = promptsOf(off, "diagnostician");
    assert.equal(prompts.length, 1, "the diagnostician is called once");
    [offPrompt] = prompts as [string];
    assert.equal(
      /ruling CQ-155-04 is not answered/u.test(off.output()),
      false,
      "no warning where the switch is not asked",
    );
  } finally {
    off.restore();
  }

  // The switch asked on under a trial copy that opens CQ-155-04: the switch refuses.
  const asked = fixture155("tap", {
    captureOutput: true,
    extraConfig: { "loop.diagnostician.idsOnly": true },
  });
  const openRoot = rulingsCopyOf(join(asked.root, "rulings"), {
    "CQ-155-04": { answer: null, ruledOn: null },
  });
  try {
    const exit = await asked.run({ rulingsRoot: openRoot });
    assert.equal(exit, offExit, "the same end of the run");

    // The switch refused `on`, with the warning of F155-FR-011.
    const warnings = asked
      .output()
      .split("\n")
      .filter((line) =>
        /loop\.diagnostician\.idsOnly` is asked on, but the ruling CQ-155-04 is not answered/u.test(
          line,
        ),
      );
    assert.equal(warnings.length, 1, "one warning: the switch is asked on and refused");
    assert.match(warnings[0] as string, /the switch reads off \(F155-FR-011\)/u);

    // The prompt is today's: the notice in full, and today's gist.
    const prompts = promptsOf(asked, "diagnostician");
    assert.equal(prompts.length, 1, "the diagnostician is still called once");
    const prompt = prompts[0] as string;
    const notice = firstNoticeOf(asked);
    const feedback = bandOf(prompt, "## The feedback");
    assert.equal(
      feedback.trimEnd(),
      notice.trimEnd(),
      "the feedback band is the notice as the control plane holds it",
    );
    assert.ok(/^`[^\n]*run test` {2}\(cwd: /mu.test(feedback), "today: the argument line");
    assert.ok(/^stdout \(last \d+ lines\):/mu.test(feedback), "today: the stdout tail");
    assert.ok(
      /^ok \d+ - src\/tap\/gamma\.test\.ts > gamma holds$/mu.test(feedback),
      "today: the stream text",
    );
    assert.ok(/^not ok \d+ - /mu.test(feedback), "today: the TAP lines of the tail");
    const history = bandOf(prompt, "## The attempts so far");
    // (Today the gist of this notice is a TAP summary line of its tail, `# fail 5`.)
    assert.equal(
      history,
      `attempt 1: ${gistOf(notice, 1)}`,
      "today: the entry is the gist of the notice (F101-FR-022)",
    );

    // Byte-identical to the run with the switch not asked (the one normalisation).
    assert.equal(normalise(prompt), normalise(offPrompt), "the prompt is today's, whole");
  } finally {
    asked.restore();
  }
});

test("T100 the same fixture WITH a ruling copy of answer A reduces the prompt (the control of this test)", async () => {
  const ruled = idsOnlyFixture();
  try {
    await ruled.run({ rulingsRoot: ruled.rulings });
    const prompt = promptsOf(ruled, "diagnostician")[0] as string;
    const feedback = bandOf(prompt, "## The feedback");
    assert.match(feedback, /^### CMD-[0-9a-f]{20} — exit 1$/u, "reduced: the heading");
    assert.equal(feedback.startsWith("`"), false, "reduced: no argument line");
    assert.equal(/stdout \(last/u.test(feedback), false, "reduced: no tail");
  } finally {
    ruled.restore();
  }
});
