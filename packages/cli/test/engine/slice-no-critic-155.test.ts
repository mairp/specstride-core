/**
 * T171 (feature 155, US7; F155-FR-056) — A GUARD TEST: the slice check's PASS
 * reaches no critic input.
 *
 * The slice check is a launch check of the launch contract (T163): it runs at
 * the derivation, writes its findings into the contract and stops a slice
 * that cannot pass before any model is called. Its PASS — the contract whose
 * `sliceCheck` block holds SX-0, SX-2, SX-5 or SX-6 and no blocker — must
 * add nothing to what the critic reads: no line, no word, no record of the
 * check enters a critic prompt or a critic-input record (F155-FR-004, -056).
 *
 * Two independent readings:
 *
 *  1. the engine on FX-155-SLICE with the switch `launch.sliceCheck` asked
 *     on: the critic prompts the stub agents received hold none of the
 *     check's words, and the critic-input records on the control plane hold
 *     none either; with the switch off the prompts are byte-identical;
 *  2. the static guard: no module that builds a critic input imports the
 *     slice check, and the engine's sources name neither the block nor the
 *     check.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";

const SLICE_WORDS = [
  "launch.slice-check",
  "launch.sliceCheck",
  "sliceCheck",
  "slice-check",
  "SX-0",
  "SX-1",
  "SX-2",
  "SX-3",
  "SX-4",
  "SX-5",
  "SX-6",
  "slice-requires-red-suite",
  "slice-artifact-missing",
  "slice-oracle-editable",
];

/** The files of a directory tree. */
function filesUnder(root: string): readonly string[] {
  const out: string[] = [];
  for (const entry of readdirSync(root)) {
    const path = join(root, entry);
    if (statSync(path).isDirectory()) out.push(...filesUnder(path));
    else out.push(path);
  }
  return out;
}

/** A critic prompt without the per-run nonces (command ids, the manifest hash, the verdict nonce). */
function withoutTheNonces(prompt: string): string {
  return prompt
    .replace(/CMD-[0-9a-f]+/gu, "CMD-<nonce>")
    .replace(/"manifestHash":"[0-9a-f]+"/gu, '"manifestHash":"<nonce>"')
    .replace(/VERDICT [0-9a-f]+:/gu, "VERDICT <nonce>:");
}

function sliceWordsIn(text: string): readonly string[] {
  return SLICE_WORDS.filter((word) => text.includes(word));
}

test("T171 GUARD: with `launch.sliceCheck` asked on, no critic prompt and no critic-input record of the run holds a word of the slice check", async () => {
  const sliceOn = { "launch.sliceCheck": true } as const;
  const f = fixture155("slice", { extraConfig: sliceOn, captureOutput: true });
  try {
    const exit = await f.run();
    assert.equal(exit, 0, f.output());

    // The critic was called: the guard has something to read.
    const critic = f.prompts().filter((one) => one.role === "critic");
    assert.ok(critic.length > 0, "the critic was called on the fixture");

    // 1. The critic prompts hold no word of the check.
    for (const call of critic) {
      assert.deepEqual(
        sliceWordsIn(call.prompt),
        [],
        `a critic prompt holds the check: ${call.prompt.slice(0, 200)}`,
      );
    }
    // 2. Every prompt of the run (the proposer's, the accelerator's) holds none either.
    for (const call of f.prompts()) {
      assert.deepEqual(sliceWordsIn(call.prompt), []);
    }
    // 3. The critic-input records the run wrote on the control plane hold none.
    const criticInputRecords = f.records().filter((one) => one.path.includes("critic-input"));
    for (const record of criticInputRecords) {
      assert.deepEqual(sliceWordsIn(record.text), [], `${record.path} holds the check`);
    }
    // 4. The events hold none: the pass is not an event, a count or a history.
    for (const event of f.events()) {
      assert.deepEqual(sliceWordsIn(JSON.stringify(event)), []);
    }
  } finally {
    f.restore();
  }
});

test("T171 GUARD: with the switch off the critic prompts are byte-identical to the run with it asked on", async () => {
  const on = fixture155("slice", {
    extraConfig: { "launch.sliceCheck": true },
    captureOutput: true,
  });
  let promptsOn: readonly string[] = [];
  try {
    await on.run();
    promptsOn = on
      .prompts()
      .filter((one) => one.role === "critic")
      .map((one) => one.prompt);
  } finally {
    on.restore();
  }
  const off = fixture155("slice", {
    extraConfig: { "launch.sliceCheck": false },
    captureOutput: true,
  });
  try {
    await off.run();
    const promptsOff = off
      .prompts()
      .filter((one) => one.role === "critic")
      .map((one) => one.prompt);
    assert.ok(promptsOn.length > 0, "the critic was called");
    // Per-run nonces (the command id, the manifest hash, the verdict nonce)
    // differ between two runs of any fixture; everything else is compared byte for byte.
    assert.deepEqual(promptsOn.map(withoutTheNonces), promptsOff.map(withoutTheNonces));
  } finally {
    off.restore();
  }
});

test("T171 GUARD (static): no critic-input module imports the slice check; the engine's sources name neither the block nor the check", () => {
  const root = new URL("../../../../", import.meta.url).pathname;
  const criticInput = filesUnder(join(root, "packages/core/src/critic-input"));
  assert.ok(criticInput.length > 0);
  for (const file of criticInput) {
    const text = readFileSync(file, "utf8");
    assert.equal(text.includes("slice-check"), false, `${file} names the slice check`);
    assert.equal(/sliceCheck|SLICE_CHECK/u.test(text), false, `${file} names the block`);
  }
  // The engine builds its critic inputs from the phase's own records; the
  // launch contract's `sliceCheck` block and its slice findings never reach it.
  for (const file of [
    "packages/cli/src/engine/run-feature.ts",
    "packages/cli/src/engine/gate-feedback.ts",
    "packages/cli/src/engine/handlers.ts",
  ]) {
    const text = readFileSync(join(root, file), "utf8");
    assert.equal(text.includes("slice-check"), false, `${file} names the slice check`);
    const stripped = text.replaceAll("launchSliceCheck", "").replaceAll("launch.sliceCheck", "");
    assert.equal(/sliceCheck/u.test(stripped), false, `${file} names the block`);
  }
});
