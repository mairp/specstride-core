/**
 * T075 of spec 155, US3 — a GUARD TEST that the next attempt's rejection
 * block (F103-FR-032) carries the notice's full feedback, digest included
 * (F155-FR-052): after a gate death, the prompt of the proposer of the next
 * attempt holds every line of the red-gate notice of the dead attempt —
 * `### <id> — exit <n>`, the argument line, the tail with its `not ok` lines
 * and `## References` — not a gist, not a summary.
 *
 * Driven in-process through `runFeature` on FX-155-TAP
 * (`tests/fixtures/155/tap/`), the fixture of the engine suite's seam tests
 * (`seams-155.test.ts`): phase 1's gate runs a command that fails with a TAP
 * stream, so the notice `phase1.1.md` holds the digest. Both prompt forms of
 * the engine are read, each run ending at its baseline's exit:
 *
 *  - `default`: the `current` block set, where the notice is framed as
 *    outside data (`<<<SPECSTRIDE-OUTSIDE-…>>>`);
 *  - `parity`: the as-is launcher's feedback heading `## Critic feedback
 *    (<gates path>)`, the quote of the newest feedback in full.
 *
 * The notice and the prompts are read from the engine's own files (the
 * control plane's `feedback/`, the stub's `prompts.jsonl`), not from what
 * the engine says it delivered. No model is called (F153-FR-060).
 */
import assert from "node:assert/strict";
import test from "node:test";

import { NOTICE_PATH, baselineOf } from "../../../../tests/inertness/155/baseline.ts";
import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";

/** The newest red-gate notice of phase 1, as the run wrote it on its control plane. */
function firstNoticeOf(f: ReturnType<typeof fixture155>): string {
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
  return notice.text;
}

/** The digest section of a notice: from `## What actually failed` up to the frame's closing sentence. */
function digestOf(notice: string): string {
  const from = notice.indexOf("## What actually failed");
  const to = notice.indexOf(
    "The phase cannot be approved solely from the proposer or critic claim.",
  );
  assert.ok(from > 0 && to > from, `the notice holds its digest: ${notice}`);
  return notice.slice(from, to);
}

/** Every line of `part` that is not blank must stand in `whole`, verbatim and in order. */
function assertQuotedInOrder(whole: string, part: string, what: string): void {
  let at = 0;
  for (const line of part.split("\n")) {
    if (line.trim() === "") continue;
    const found = whole.indexOf(line, at);
    assert.ok(found >= 0, `${what}: the line is quoted: ${JSON.stringify(line)}`);
    at = found + line.length;
  }
}

for (const profile of ["default", "parity"] as const) {
  test(`T075 ${profile}: the next attempt's prompt carries the notice's full feedback, digest included`, async () => {
    const f = fixture155("tap", { profile });
    try {
      const exit = await f.run();
      assert.equal(exit, baselineOf("tap", profile).exit, "the run ended as its baseline");
      const notice = firstNoticeOf(f);
      const digest = digestOf(notice);
      assert.match(
        digest,
        /^### \S+ — exit 1$/mu,
        "the digest names the failed command and its code",
      );
      assert.match(digest, /^not ok \d+ - /mu, "the tail holds the failing `not ok` lines");
      assert.ok(digest.includes("## References"), "the digest ends with the references");
      // The first attempt's prompt has no rejection behind it.
      const prompts = f
        .prompts()
        .filter((p) => p.role === "proposer")
        .map((p) => p.prompt);
      assert.ok(
        prompts.length >= 2,
        "at least two proposer calls: the dead attempt and the next one",
      );
      assert.ok(
        !prompts[0]?.includes("## What actually failed"),
        "the first attempt has no notice to read",
      );
      // The next attempt's prompt holds the WHOLE notice, verbatim and in order.
      const next = prompts[1] ?? "";
      assertQuotedInOrder(next, notice, "the full notice");
      assertQuotedInOrder(next, digest, "the digest");
      if (profile === "parity") {
        // F103-FR-032 — under `parity` the attempt after a diagnosis runs
        // ACCELERATED, and the as-is launcher's prompt of that attempt is the
        // one that quotes the newest feedback in full under the gates path;
        // the standing prompt's `## A PRIOR ATTEMPT WAS REJECTED` block
        // (the same quote, with the ordinal against the reject limit) stands
        // on every plain attempt behind a rejection, where the run made one.
        assert.ok(
          next.includes(
            "## Critic feedback (.specstride/features/001-one/gates/GATE1-FEEDBACK.md)",
          ),
          "the as-is feedback heading",
        );
        assert.match(
          next,
          /^This is attempt 2 of 3 for this phase\.$/mu,
          "the attempt ordinal against the reject limit",
        );
        const standing = prompts.find((p) => p.includes("## A PRIOR ATTEMPT WAS REJECTED"));
        if (standing !== undefined) {
          assert.match(standing, /^## A PRIOR ATTEMPT WAS REJECTED — this is attempt \d+ of 3$/mu);
          assertQuotedInOrder(standing, notice, "the standing prompt's rejection block");
        }
        // The archived copy of the attempt is the same notice.
        // (the as-is archive is in the working tree's `.specstride/`, not on the control plane).
        const archived = f
          .files()
          .find((file) => /attempts\/phase1\/attempt1\/GATE1-FEEDBACK\.md$/u.test(file.path));
        assert.ok(
          archived !== undefined,
          "the dead attempt's feedback is archived beside its evidence",
        );
        assert.equal(archived.text.replace(/\n+$/u, ""), notice.replace(/\n+$/u, ""));
      } else {
        // The `current` block set: the notice is a block of its own, framed
        // as outside data, and the block is the whole notice.
        assert.ok(
          next.includes("<<<SPECSTRIDE-OUTSIDE-"),
          "the feedback block is framed as outside data",
        );
        assert.ok(
          next.includes("# Phase 1 deterministic verification gate rejected"),
          "the block opens with the notice's heading",
        );
      }
    } finally {
      f.restore();
    }
  });
}
