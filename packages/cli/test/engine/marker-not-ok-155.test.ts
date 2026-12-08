/**
 * T081 of spec 155, US3 — `not ok` as a marker on FX-155-TAP (F155-FR-028,
 * F155-SC-002; F155-FR-027's switch `loop.digest.markerNotOk`).
 *
 * Driven in-process through `runFeature` on `tests/fixtures/155/tap/` (the
 * fixture of `seams-155.test.ts`): phase 1's gate runs the fake `node --test`,
 * which prints five `not ok` lines and exits 1, so attempt 1's red-gate
 * notice `phase1.1.md` holds the digest. The notice is read from the
 * engine's own control plane (`feedback/`), not from what the engine says.
 *
 *  - the switch ON: the five `not ok` lines stand under
 *    `Failing assertions / tests:` — inside the section between the heading
 *    and the `stdout (last 80 lines):` tail, in the stream's order — and
 *    still in the tail (F155-FR-028); `failingTestIdsOf` reads the five TAP
 *    titles from the marker section (F155-FR-035);
 *  - the switch OFF (the fixture's configuration): the notice equals, after
 *    the one normalisation, the baseline of T033 (`parity-baseline/tap.json`)
 *    BYTE FOR BYTE — no marker section, the `not ok` lines in the tail only.
 *
 * No model is called (F153-FR-060).
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  failingTestIdsOf,
  namedFailingTestsOf,
} from "../../../verification/src/summary/failing-test-ids.ts";
import { NOTICE_PATH, baselineOf } from "../../../../tests/inertness/155/baseline.ts";
import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { normalise } from "../../../../tests/inertness/155/normalise.ts";

/** The failing set of `fake-tap.mjs`, in the stream's order. */
const NOT_OK_LINES = [
  "not ok 2 - src/tap/alpha.test.ts > alpha adds",
  "not ok 3 - src/tap/beta.test.ts > beta rounds",
  "not ok 4 - vendor/other/outside.test.ts > outside fails",
  "not ok 6 - src/tap/base.test.ts > fails on the base tree",
  "not ok 7 - src/tap/flaky.test.ts > fails in a batch, passes alone",
];

/**
 * The red-gate notice of phase 1's attempt 1, as the run wrote it on its control
 * plane: its live path `feedback/phase1.1.md` while it is the newest feedback,
 * its set-aside copy once the run moved on (where the baseline of T033 holds it).
 */
function firstNoticeOf(f: ReturnType<typeof fixture155>): { path: string; text: string } {
  const notice = f
    .records()
    .find((record) => NOTICE_PATH.test(record.path) && /phase1\.1\.md$/u.test(record.path));
  assert.ok(
    notice !== undefined,
    `the notice of attempt 1 exists: ${f
      .records()
      .map((r) => r.path)
      .join(", ")}`,
  );
  return notice;
}

/** The marker section: from the heading up to the stdout tail heading; "" where there is none. */
function markerSectionOf(notice: string): string {
  const from = notice.indexOf("Failing assertions / tests:");
  if (from < 0) return "";
  const to = notice.indexOf("stdout (last 80 lines):");
  assert.ok(to > from, "the tail follows the section");
  return notice.slice(from, to);
}

function digestOf(notice: string): string {
  const from = notice.indexOf("## What actually failed");
  const to = notice.indexOf("## References");
  assert.ok(from > 0 && to > from, `the notice holds its digest: ${notice}`);
  return notice.slice(from, to);
}

test("T081 switch ON: the `not ok` lines stand under the heading, in order, and still in the tail", async () => {
  const f = fixture155("tap", { extraConfig: { "loop.digest.markerNotOk": true } });
  try {
    const exit = await f.run();
    assert.equal(exit, baselineOf("tap", "default").exit, "the run ended as its baseline");
    const { text } = firstNoticeOf(f);
    const section = markerSectionOf(text);
    assert.ok(section !== "", `the digest lists markers:\n${digestOf(text)}`);
    // The heading, then the five lines as the stream printed them, in order, nothing else.
    const listed = section.split("\n").filter((line) => line.startsWith("- `"));
    assert.deepEqual(
      listed,
      NOT_OK_LINES.map((line) => `- \`${line}\``),
    );
    assert.ok(!section.includes("more"), "five lines, no cut");
    // The section stands inside the digest, after the command heading and its argument line.
    const digest = digestOf(text);
    assert.ok(digest.indexOf("### CMD-") < digest.indexOf("Failing assertions / tests:"));
    assert.ok(digest.indexOf("  (cwd: ") < digest.indexOf("Failing assertions / tests:"));
    // The tail is unchanged: the same lines still stand under `stdout (last 80 lines):`.
    const tail = text.slice(text.indexOf("stdout (last 80 lines):"));
    let at = 0;
    for (const line of NOT_OK_LINES) {
      const found = tail.indexOf(line, at);
      assert.ok(found > 0, `the tail holds ${JSON.stringify(line)}`);
      at = found + line.length;
    }
    // F155-FR-035 — the TAP titles as printed, from the marker section.
    const ids = failingTestIdsOf(text);
    assert.equal(ids.markerVocabulary, "v2");
    assert.deepEqual(ids.failingTestIds, [
      "src/tap/alpha.test.ts > alpha adds",
      "src/tap/base.test.ts > fails on the base tree",
      "src/tap/beta.test.ts > beta rounds",
      "src/tap/flaky.test.ts > fails in a batch, passes alone",
      "vendor/other/outside.test.ts > outside fails",
    ]);
    assert.deepEqual(namedFailingTestsOf(text), {
      source: "marker-section",
      ids: ids.failingTestIds,
    });
  } finally {
    f.restore();
  }
});

test("T081 switch OFF: the notice bytes equal the baseline of T033 — no marker section, the lines in the tail only", async () => {
  const f = fixture155("tap");
  try {
    const exit = await f.run();
    const baseline = baselineOf("tap", "default");
    assert.equal(exit, baseline.exit, "the run ended as its baseline");
    const notice = firstNoticeOf(f);
    const recorded = baseline.records.find((record) => /phase1\.1\.md$/u.test(record.path));
    assert.ok(recorded !== undefined, "the baseline holds the notice");
    assert.equal(
      normalise(notice.text),
      normalise(recorded.text),
      "the notice equals the baseline, byte for byte",
    );
    // The as-is v1 digest: the lines stand in the tail alone.
    assert.equal(markerSectionOf(notice.text), "");
    assert.ok(!notice.text.includes("Failing assertions / tests:"));
    assert.ok(digestOf(notice.text).includes(NOT_OK_LINES[0]!));
    const ids = failingTestIdsOf(notice.text);
    assert.equal(ids.markerVocabulary, "v1");
    assert.deepEqual(ids.failingTestIds, []);
  } finally {
    f.restore();
  }
});
