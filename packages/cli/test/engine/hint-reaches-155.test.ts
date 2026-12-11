/**
 * T144 — a hint written on a new signature reaches the next attempt's
 * rejection block (spec 155, US5; F155-FR-051; F103-FR-032).
 *
 * On FX-155-MOVING (`markerNotOk` on, so each digest names its failing test)
 * with `loop.diagnostician.signatureSource` on, the failing set moves once:
 * `a` on attempt 1, `b` from attempt 2 on.
 *
 * - attempt 1 is diagnosed on the signature `a`, attempt 2 on the NEW
 *   signature `b`: two hints are written, each under its own attempt;
 * - attempt 2 (the accelerated attempt) opens on attempt 1's hint, above its
 *   rejection block; the prompt of attempt 3 (a plain attempt) carries
 *   attempt 2's hint — the one written on the new signature — whole, in the
 *   block's own band `# The hint of the diagnostician` beside `## What
 *   actually failed` (F103-FR-032). The text compared is `hint.md` as the
 *   control plane holds it, read back here;
 * - attempt 3 is NOT diagnosed (the signature holds; T138), so its hint is
 *   still attempt 2's: nothing older displaces it and nothing newer exists.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";

import { eventsOf, leverRecordsOf, phase13Fixture, promptsOf } from "./signature-155-helpers.ts";

/** The text inside one band of a prompt, from its heading to the next heading of its level. */
const bandOf = (prompt: string, heading: string): string => {
  const at = prompt.indexOf(`${heading}\n`);
  assert.ok(at >= 0, `the prompt holds the band ${heading}`);
  const rest = prompt.slice(at + heading.length + 1);
  const end = rest.search(/\n#{1,2} /u);
  return end < 0 ? rest : rest.slice(0, end);
};

test("T144 a hint written on a new signature reaches the next attempt's rejection block (F155-FR-051)", async () => {
  const f = phase13Fixture("moving", { markerNotOk: true, switches: { signatureSource: true } });
  try {
    assert.equal(await f.run(), 2);
    // Two diagnoses, on two signatures (the ledger's records, T137).
    const records = leverRecordsOf(f);
    assert.deepEqual(
      records.map((record) => [record.attempt, record.signatureSource]),
      [
        [1, "test-ids"],
        [2, "test-ids"],
      ],
    );
    assert.notEqual(
      records[0]?.signatureHash,
      records[1]?.signatureHash,
      "a new signature, a new call",
    );
    assert.deepEqual(
      eventsOf(f, "recovery.diagnosis_done").map((event) => event.attempt),
      [1, 2],
    );

    // The hints, as the control plane holds them: attempt 2's is the phase's
    // `hint.md` (the newest); attempt 1's stands in the accelerator prompt
    // the engine archived for the attempt it narrowed.
    const held = (pattern: RegExp): string => {
      const text = f.records().find((record) => pattern.test(record.path))?.text;
      assert.ok(text !== undefined, `the control plane holds ${String(pattern)}`);
      return text;
    };
    const hint2 = held(/\/recovery\/phase1\/hint\.md$/);
    assert.match(hint2, /# Phase 1 — diagnostician hint \(attempt 2\)/u);
    const acceleratorPrompt1 = held(/\/recovery\/phase1\/accelerator-prompt\.txt$/);
    assert.match(acceleratorPrompt1, /# Phase 1 — diagnostician hint \(attempt 1\)/u);

    const proposer = promptsOf(f, "proposer");
    assert.equal(proposer.length, 3);
    // Attempt 1 ran plain: no hint existed.
    assert.equal(/diagnostician hint/u.test(proposer[0] ?? ""), false);
    // Attempt 2 is the accelerated attempt: its prompt opens on attempt 1's hint,
    // above the rejection block of the failed gate (F103-FR-032).
    // (the hint stands in the engine's `SPECSTRIDE-OUTSIDE` block, first in the prompt)
    assert.match(
      proposer[1] ?? "",
      /^<<<SPECSTRIDE-OUTSIDE-\d+>>>\n# Phase 1 — diagnostician hint \(attempt 1\)\n/u,
    );
    assert.ok(
      proposer[1]!.indexOf("diagnostician hint (attempt 1)") <
        proposer[1]!.indexOf("# Phase 1 deterministic verification gate rejected"),
    );
    assert.match(
      proposer[1] ?? "",
      /# Phase 1 deterministic verification gate rejected[\s\S]*## What actually failed/u,
      "above the rejection block of the failed gate",
    );
    // Attempt 3 ran plain: its rejection block carries the hint written on the
    // NEW signature — attempt 2's — in the block's own band, whole.
    const prompt3 = proposer[2] ?? "";
    assert.match(prompt3, /^# The critic rejected attempt 2/mu);
    assert.match(prompt3, /^# Phase 1 deterministic verification gate rejected/mu);
    assert.match(prompt0Band(prompt3), /## What actually failed/u);
    const hintBand = bandOf(prompt3, "# The hint of the diagnostician");
    assert.match(hintBand, /# Phase 1 — diagnostician hint \(attempt 2\)/u);
    assert.equal(
      /diagnostician hint \(attempt 1\)/u.test(hintBand),
      false,
      "the older hint is not repeated",
    );
    // Whole: every non-empty line of the hint file stands in the band.
    for (const line of hint2.split("\n").filter((text) => text.trim() !== ""))
      assert.ok(
        hintBand.includes(line),
        `the block carries the hint's line: ${JSON.stringify(line)}`,
      );
    assert.match(hintBand, /Name the failing test of the phase\./u);
    // Attempt 3 was not diagnosed (the signature holds; T138): no newer hint exists.
    assert.equal(
      f.records().some((record) => /diagnostician hint \(attempt 3\)/u.test(record.text)),
      false,
    );
  } finally {
    f.restore();
  }
});

/** The rejection block of the gate of a plain attempt (F103-FR-032): from its heading to the references. */
const prompt0Band = (prompt: string): string => {
  const at = prompt.indexOf("# Phase 1 deterministic verification gate rejected\n");
  assert.ok(at >= 0, "the prompt holds the gate's rejection block");
  const rest = prompt.slice(at);
  const end = rest.slice(1).search(/\n# /u);
  return end < 0 ? rest : rest.slice(0, end + 1);
};

test("T144 where the call was refused the hint of that signature is absent from the next attempt (F155-FR-051)", async () => {
  const f = phase13Fixture("moving", {
    markerNotOk: true,
    switches: { signatureSource: true, cap: true },
    rulings: { "CQ-155-24": { answer: "B", ruledOn: "2026-12-09", value: 1 } },
  });
  try {
    assert.equal(await f.run(), 2);
    assert.deepEqual(
      leverRecordsOf(f).map((record) => [record.attempt, record.outcome]),
      [
        [1, "called"],
        [2, "refused-cap"],
        [3, "refused-cap"],
      ],
    );
    const proposer = promptsOf(f, "proposer");
    assert.equal(proposer.length, 3);
    // Attempt 3 ran after a refusal: its hint band is attempt 1's still.
    const hintBand = bandOf(proposer[2] ?? "", "# The hint of the diagnostician");
    assert.match(hintBand, /diagnostician hint \(attempt 1\)/u);
    assert.equal(/diagnostician hint \(attempt [23]\)/u.test(hintBand), false);
    assert.equal(
      f.records().some((record) => /diagnostician hint \(attempt [23]\)/u.test(record.text)),
      false,
      "no hint was written on the refused signature",
    );
  } finally {
    f.restore();
  }
});
