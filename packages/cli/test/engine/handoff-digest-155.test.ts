/**
 * T150 of spec 155, US6 — the digest in the handoff on FX-155-TAP (F155-FR-053).
 *
 * The fixture's gate fails every attempt (the fake `node --test`), so the run
 * fails attempt 1 (five `not ok` lines) and approves attempt 2 (the
 * accelerator's pass). The handoff of the pass AFTER a red gate is the one
 * written at the start of that pass; the last on the control plane is the
 * handoff of attempt 2, written after the notice of attempt 1.
 *
 *  - with `carry.ledger_handoff` AND `loop.feedback.handoffOutput` on (and
 *    `loop.digest.markerNotOk` on, so the notice lists its markers): the
 *    handoff holds the digest of the newest notice beside the pointer — the
 *    marker lines, then the failing ids — within `carry.handoffMaxBytes`;
 *  - with `loop.feedback.handoffOutput` off: the handoff is today's (no digest
 *    section, equal to the default run's after the tree fingerprint line);
 *  - with `carry.ledger_handoff` off: no handoff is written at all.
 *
 * Read from the engine's own control plane, not from what the engine says.
 * No model is called (F153-FR-060).
 */
import assert from "node:assert/strict";
import test from "node:test";

import { fixture155, type Fixture155 } from "../../../../tests/inertness/155/helpers.ts";

const NOT_OK_LINES = [
  "not ok 2 - src/tap/alpha.test.ts > alpha adds",
  "not ok 3 - src/tap/beta.test.ts > beta rounds",
  "not ok 4 - vendor/other/outside.test.ts > outside fails",
  "not ok 6 - src/tap/base.test.ts > fails on the base tree",
  "not ok 7 - src/tap/flaky.test.ts > fails in a batch, passes alone",
];
const IDS = [
  "src/tap/alpha.test.ts > alpha adds",
  "src/tap/base.test.ts > fails on the base tree",
  "src/tap/beta.test.ts > beta rounds",
  "src/tap/flaky.test.ts > fails in a batch, passes alone",
  "vendor/other/outside.test.ts > outside fails",
];
const DIGEST_HEADING = "## Failing output of the newest red-gate notice";
const MAX_BYTES = 6144;

function handoffOf(f: Fixture155): string | undefined {
  return f.records().find((record) => record.path.endsWith("handoff.md"))?.text;
}

/** The handoff without the lines a fresh copy of the fixture makes differ. */
function stable(text: string): string {
  return text
    .split("\n")
    .filter((line) => !line.startsWith("tree fingerprint:"))
    .join("\n");
}

async function run(extraConfig: Record<string, unknown>): Promise<Fixture155> {
  const f = fixture155("tap", { extraConfig });
  try {
    await f.run();
  } catch (error) {
    f.restore();
    throw error;
  }
  return f;
}

test("T150 both switches on: the handoff after a red gate holds the newest notice's digest beside the pointer, within the cap", async () => {
  const f = await run({
    "loop.feedback.handoffOutput": true,
    "loop.digest.markerNotOk": true,
  });
  try {
    const handoff = handoffOf(f);
    assert.ok(
      handoff !== undefined,
      `the handoff was written: ${f
        .records()
        .map((r) => r.path)
        .join(", ")}`,
    );
    assert.ok(
      Buffer.byteLength(handoff) <= MAX_BYTES,
      `${String(Buffer.byteLength(handoff))} <= ${String(MAX_BYTES)}`,
    );
    // The fixture's attempt 2 is approved, so the last handoff on the control
    // plane is the one written at the start of the pass AFTER the red gate.
    assert.match(handoff, /phase attempt: 2\n/, "the handoff of the pass after the red gate");
    // The pointer, then the digest beside it: marker lines first, then the ids.
    const pointers = handoff.indexOf("## Feedback files");
    const digest = handoff.indexOf(DIGEST_HEADING);
    assert.ok(pointers >= 0 && digest > pointers, handoff);
    assert.ok(handoff.includes("- attempt:1:1:1:feedback"), "the pointer is kept");
    assert.equal(
      handoff.split("\n").filter((line) => line.startsWith("- attempt:")).length,
      1,
      "the one red-gate notice is pointed to",
    );
    const section = handoff.slice(digest);
    const markers = section.indexOf("marker lines:");
    const ids = section.indexOf("failing test ids:");
    assert.ok(markers >= 0 && ids > markers, section);
    const listedMarkers = section
      .slice(markers, ids)
      .split("\n")
      .filter((l) => l.startsWith("- "));
    assert.deepEqual(
      listedMarkers,
      NOT_OK_LINES.map((line) => `- ${line}`),
    );
    const listedIds = section
      .slice(ids)
      .split("\n")
      .filter((l) => l.startsWith("- "));
    assert.deepEqual(
      listedIds,
      IDS.map((id) => `- ${id}`),
    );
    // The lines are workspace text: they stand inside the data element, closed.
    assert.ok(section.includes('<data name="red-gate-digest">'));
    assert.ok(section.trimEnd().endsWith("</data>"));
    // The digest equals what the newest notice on the control plane names.
    const notices = f
      .records()
      .filter((record) => /phase1\.\d+\.md$/.test(record.path))
      .map((record) => record.text);
    assert.ok(notices.some((text) => NOT_OK_LINES.every((line) => text.includes(line))));
  } finally {
    f.restore();
  }
});

test("T150 under a small cap the marker lines go first, the ids and the pointer stay", async () => {
  const whole = await run({
    "loop.feedback.handoffOutput": true,
    "loop.digest.markerNotOk": true,
  });
  const wholeBytes = Buffer.byteLength(handoffOf(whole) ?? "");
  whole.restore();
  assert.ok(wholeBytes > 0);
  const f = await run({
    "loop.feedback.handoffOutput": true,
    "loop.digest.markerNotOk": true,
    // 150 bytes under the whole file: some marker lines must go, nothing else.
    "carry.handoffMaxBytes": wholeBytes - 150,
  });
  try {
    const handoff = handoffOf(f);
    assert.ok(handoff !== undefined, "the handoff was written");
    assert.ok(
      Buffer.byteLength(handoff) <= wholeBytes - 150,
      `${String(Buffer.byteLength(handoff))} <= ${String(wholeBytes - 150)}`,
    );
    assert.ok(handoff.includes(NOT_OK_LINES[0]!), "the first marker lines stay");
    assert.ok(handoff.includes("(digest cut at carry.handoffMaxBytes)"), handoff);
    assert.ok(handoff.includes("- attempt:1:1:1:feedback"), "the pointer is kept");
    assert.ok(!handoff.includes(NOT_OK_LINES[4]!), "marker lines were cut");
    for (const id of IDS) assert.ok(handoff.includes(`- ${id}`), `the ids stay whole: ${id}`);
  } finally {
    f.restore();
  }
});

test("T150 `loop.feedback.handoffOutput` off: the handoff is today's", async () => {
  const on = await run({ "loop.feedback.handoffOutput": false, "loop.digest.markerNotOk": true });
  const reference = await run({});
  try {
    const a = handoffOf(on);
    const b = handoffOf(reference);
    assert.ok(a !== undefined && b !== undefined, "both runs wrote the handoff");
    assert.ok(!a.includes(DIGEST_HEADING), "no digest section");
    assert.ok(!a.includes(NOT_OK_LINES[0]!) && !a.includes(`- ${IDS[0]!}`));
    assert.equal(stable(a), stable(b), "today's handoff, byte for byte");
  } finally {
    on.restore();
    reference.restore();
  }
});

test("T150 `carry.ledger_handoff` off: no handoff is written, with `loop.feedback.handoffOutput` asked on", async () => {
  const f = await run({
    "carry.ledger_handoff": false,
    "loop.feedback.handoffOutput": true,
    "loop.digest.markerNotOk": true,
  });
  try {
    assert.equal(handoffOf(f), undefined);
    assert.ok(!f.files().some((file) => file.path.endsWith("handoff.md")));
  } finally {
    f.restore();
  }
});
