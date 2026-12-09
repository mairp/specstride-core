/**
 * T099 — THE DIAGNOSTICIAN RECEIVES IDS AND EXIT CODES ONLY (spec 155, US3;
 * F155-FR-030, F155-SC-008), on FX-155-TAP with the stub engine and the
 * trial ruling of CQ-155-04 set to A in a temporary ruling record (the
 * `rulingsRoot` seam; the shipped record is never touched).
 *
 * The gate of attempt 1 fails, so the diagnostician is due on that rejection
 * (F101-FR-021) and the stub records its prompt. Read from the stub's trace,
 * in 100 % of the recorded calls:
 *
 * - the band `## The feedback` holds, per failed command, `### <id> — exit
 *   <n>` and under it the failing ids one per line, and nothing else: no
 *   marker line, no tail, no stream text, no mark, no count (F155-FR-030);
 * - the band `## The attempts so far` holds the same reduction for the
 *   gate-death entry, whole (F117-FR-022 as amended) — not today's one-line
 *   gist;
 * - the reduction is the one of `reducedForTheDiagnostician` over the notice
 *   the control plane holds (an independent read), and that notice still
 *   carries its marker lines and its tails: the reduction dropped them.
 *
 * Two runs, so the calls are counted over both vocabularies: with
 * `loop.digest.markerNotOk` on (v2: the five TAP titles listed) and off (v1:
 * no marker line listed for `node --test`; the headings and exit codes only).
 * And no critic input holds an id or a command heading (F155-SC-008).
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";

import { reducedForTheDiagnostician } from "../../../core/src/recovery/diagnostician-input.ts";
import { failingTestIdsOf, idOfMarkerLine } from "@specstride/verification";

import { NOTICE_PATH } from "../../../../tests/inertness/155/baseline.ts";
import { BASE, FLAKY, IN_SCOPE, OUTSIDE, firstNoticeOf } from "./marks-155-helpers.ts";
import {
  assertIdsOnly,
  bandOf,
  idsOnlyFixture,
  linesOf,
  promptsOf,
} from "./diagnostician-155-helpers.ts";

/** The failing set of `fake-tap.mjs`, as the TAP lines print the titles. */
const TAP_IDS: readonly string[] = [...IN_SCOPE, OUTSIDE, BASE, FLAKY];

/** The notice of attempt 1 of a run, and the diagnostician prompts the stub recorded. */
function readRun(f: ReturnType<typeof idsOnlyFixture>): {
  readonly notice: string;
  readonly diagnostician: readonly string[];
  readonly critic: readonly string[];
} {
  return {
    notice: firstNoticeOf(f),
    diagnostician: promptsOf(f, "diagnostician"),
    critic: promptsOf(f, "critic"),
  };
}

test("T099 under CQ-155-04 A the recorded diagnostician prompt holds ids and exit codes only, in 100 % of the calls", async () => {
  let calls = 0;
  for (const markerNotOk of [true, false]) {
    const f = idsOnlyFixture({ extraConfig: { "loop.digest.markerNotOk": markerNotOk } });
    try {
      const exit = await f.run({ rulingsRoot: f.rulings });
      assert.equal(exit, 0, "the run ends as the fixture's");

      const { notice, diagnostician, critic } = readRun(f);
      assert.equal(diagnostician.length, 1, "the diagnostician is called once, on the gate death");
      calls += diagnostician.length;

      // The notice still carries what the reduction drops: its marker list
      // (v2) or its tails with the TAP lines (v1), and its argument line.
      assert.ok(/^### CMD-[0-9a-f]{20} — exit 1$/mu.test(notice), "the notice's digest");
      assert.ok(/stdout \(last \d+ lines\):/u.test(notice), "the notice's stdout tail");
      assert.ok(/^`[^\n]*run test` {2}\(cwd: /mu.test(notice), "the notice's argument line");
      assert.ok(
        /^ok \d+ - src\/tap\/gamma\.test\.ts > gamma holds$/mu.test(notice),
        "the notice's stream text (a passing TAP line)",
      );
      if (markerNotOk)
        assert.ok(notice.includes("Failing assertions / tests:"), "the v2 marker list");
      for (const id of TAP_IDS) assert.ok(notice.includes(id), `${id} is named by the notice`);

      // The independent read: the reduction of the control plane's notice.
      const readers = { failingTestIdsOf, idOfMarkerLine };
      const reduced = reducedForTheDiagnostician(notice, readers);
      assert.notEqual(reduced, null, "the notice is reduced");
      const digest = failingTestIdsOf(notice);
      assert.equal(digest.digestPresent, true);
      assert.equal(digest.commands.length, 1, "one failed command");

      // 100 % of the calls: the feedback is the reduction, and nothing else.
      for (const prompt of diagnostician) {
        const feedback = bandOf(prompt, "## The feedback");
        assert.equal(feedback, reduced, "the feedback band is the reduced notice");
        const ids = markerNotOk ? TAP_IDS : [];
        assertIdsOnly(feedback, "the feedback", ids);
        assert.deepEqual(
          linesOf(feedback).slice(1),
          ids,
          "the ids of the marker list, one per line, as printed",
        );

        // The history entry of the gate death: the same reduction, whole.
        const history = bandOf(prompt, "## The attempts so far");
        const entry = history.replace(/^attempt 1: /u, "");
        assert.match(
          history,
          /^attempt 1: ### CMD-[0-9a-f]{20} — exit 1$/mu,
          "the entry opens on the heading",
        );
        assert.equal(entry, reduced, "the gate-death entry is the reduction, whole (no gist)");
        assertIdsOnly(entry, "the history entry", ids);
      }

      // F155-SC-008: no critic input holds an id or a command heading.
      assert.equal(critic.length, 1, "one critic call, the passed gate's");
      for (const prompt of critic) {
        assert.equal(/### CMD-/u.test(prompt), false, "no command heading in a critic input");
        for (const id of TAP_IDS)
          assert.equal(prompt.includes(id), false, `no id in a critic input: ${id}`);
        assert.equal(NOTICE_PATH.test(prompt), false, "no notice path in a critic input");
      }
    } finally {
      f.restore();
    }
  }
  assert.equal(calls, 2, "two recorded diagnostician calls were read");
});
