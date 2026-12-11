/**
 * T109 — THE STOP SURVIVES A KILL (spec 155, US4; F155-FR-043, -044, -073)
 * on FX-155-FROZEN, with `loop.stop.frozenSignature` on under trial rulings.
 *
 *  1. A kill AFTER the third notice is durable and BEFORE the phase's end
 *     (the counts of attempt 3 not yet written, the order not yet run) leaves
 *     a state from which the resumed run reaches the SAME end as an
 *     uninterrupted run: the stop ends the phase at attempt 3 with the same
 *     line, the same exit and the same stop reason, over the same three
 *     notices; the ordinals do not restart — the resumed run starts attempt
 *     3 (the one the kill left uncounted), never attempt 1, and the notices
 *     of attempts 1 and 2 are byte-identical to what the kill left. The
 *     streak is derived from the notices on the resumed run's own read
 *     (F155-FR-043); the stop lands between attempts (F155-FR-044, -073).
 *  2. Only a reset sets the streak aside: `--reset-counts` moves the notices
 *     into `feedback/reset-<at>/`, and the run after it counts its own three
 *     attempts (ordinals 4, 5, 6: the ledger's count is not renumbered) —
 *     never a false streak over the set-aside attempts.
 *
 * The kill is thrown in-process from a seam the order calls after the notice
 * is written and before the counts are (`signatureSourceOf`, T031): the
 * writes before it are synchronous and complete, as under SIGKILL; nothing
 * after it runs. The reference is a second fixture run uninterrupted.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  attemptsStartedOf,
  endLinesOf,
  frozenFixture,
  ledgerOf,
  noticesOf,
} from "./frozen-155-helpers.ts";

/**
 * The notices of a phase with what a run names only by its own identity folded
 * (the fixture's directory, the run id and the command id, each drawn per
 * run), for a comparison across fixtures.
 */
const folded = (f: ReturnType<typeof frozenFixture>, phase: number): readonly string[] =>
  noticesOf(f, phase).map((notice) =>
    notice.text
      .replace(/specstride-inert-155-[A-Za-z0-9]+/gu, "<fixture>")
      .replace(/run-[0-9a-f-]{36}/gu, "run-<id>")
      .replace(/CMD-[0-9a-f]+/gu, "CMD-<id>"),
  );

const STOP_LINE =
  "phase 1 ended by the frozen-signature stop (FS-2): 3 consecutive equal gate failures, attempts 1–3; not approved";
const DIGEST_LINE = "DIGEST exit=2 stop=frozen_signature cost_usd=<n> commits_blocked=0";

test("T109 a kill after the third notice and before the phase's end: the resumed run reaches the same end, the ordinals do not restart", async () => {
  // The reference: the same fixture, uninterrupted.
  const reference = frozenFixture("frozen");
  let referenceExit: number;
  let referenceNotices: readonly string[];
  let referenceLines: readonly string[];
  try {
    referenceExit = await reference.run({ rulingsRoot: reference.rulings });
    referenceNotices = folded(reference, 1);
    referenceLines = endLinesOf(reference.output());
  } finally {
    reference.restore();
  }
  assert.equal(referenceExit, 2);
  assert.deepEqual(referenceLines, [STOP_LINE, DIGEST_LINE]);
  assert.equal(referenceNotices.length, 3);

  const f = frozenFixture("frozen");
  try {
    const noticeOf = (ordinal: number): string =>
      join(f.control, "features", "001-one", "feedback", `phase1.${String(ordinal)}.md`);
    const ledgerPath = join(f.control, "features", "001-one", "ledger.json");
    // THE KILL: once the third notice is durable and before the counts of
    // attempt 3 are written — the order's own call to the signature source.
    let kills = 0;
    const kill = {
      signatureSourceOf: (record: { readonly text: string }): "as-is" => {
        void record;
        const counted = existsSync(ledgerPath)
          ? ((
              JSON.parse(readFileSync(ledgerPath, "utf8")) as Record<
                string,
                { phaseAttemptOrdinal: number }
              >
            )["1"]?.phaseAttemptOrdinal ?? 0)
          : 0;
        if (existsSync(noticeOf(3)) && counted < 3) {
          kills += 1;
          throw new Error("T109: killed after the third notice, before the phase's end");
        }
        return "as-is" as const;
      },
    };
    await assert.rejects(f.run({ rulingsRoot: f.rulings, ...kill }), /T109: killed/u);
    assert.equal(kills, 1, "the kill landed once");
    // The state the kill left: three durable notices, two counted attempts,
    // the evidence of attempt 3 in place, and no end of the phase.
    assert.deepEqual(
      noticesOf(f, 1).map((notice) => notice.ordinal),
      [1, 2, 3],
    );
    assert.equal(ledgerOf(f, 1).phaseAttemptOrdinal, 2);
    assert.ok(f.files().some((file) => file.path.endsWith("evidence/GATE1-EVIDENCE.md")));
    assert.deepEqual(endLinesOf(f.output()), [], "the phase had not ended");
    const noticesBeforeTheResume = [1, 2].map((ordinal) => readFileSync(noticeOf(ordinal), "utf8"));
    const promptsBeforeTheResume = f.prompts().length;

    // THE RESUME: the same workspace, the same configuration, no seam.
    const outputBeforeTheResume = f.output();
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit, referenceExit, "the resumed run ends as the uninterrupted run");
    assert.deepEqual(endLinesOf(f.output().slice(outputBeforeTheResume.length)), [
      STOP_LINE,
      DIGEST_LINE,
    ]);
    // The streak is read from the notices: the same three, the same bytes as
    // the uninterrupted run's.
    assert.deepEqual(folded(f, 1), referenceNotices);
    assert.equal(readFileSync(noticeOf(1), "utf8"), noticesBeforeTheResume[0]);
    assert.equal(readFileSync(noticeOf(2), "utf8"), noticesBeforeTheResume[1]);
    // The ordinals never restart: the resumed run's one attempt is 3.
    const started = attemptsStartedOf(f, 1);
    assert.deepEqual(started, [1, 2, 3, 3]);
    assert.equal(ledgerOf(f, 1).phaseAttemptOrdinal, 3);
    // One proposer pass for the resumed attempt; the diagnostician is not
    // called again (its diagnosis stands); the stop makes no call. The calls
    // after it are the run going on with phase 2 (T113, T116: the run no
    // longer halts on the stop) — none of them for the frozen phase.
    const after = f.prompts().slice(promptsBeforeTheResume);
    assert.deepEqual(
      after.filter((prompt) => /^## Phase 1:/mu.test(prompt.prompt)).map((prompt) => prompt.role),
      ["proposer"],
    );
    assert.deepEqual(
      after.filter((prompt) => /^## Phase 2:/mu.test(prompt.prompt)).map((prompt) => prompt.role),
      ["proposer", "critic"],
      "the run went on with the independent phase after the frozen one",
    );
  } finally {
    f.restore();
  }
});

test("T109 only a reset sets the streak aside: `--reset-counts` moves the notices aside and the next run counts its own", async () => {
  const f = frozenFixture("frozen");
  try {
    const first = await f.run({ rulingsRoot: f.rulings });
    assert.equal(first, 2);
    const firstOutput = f.output();
    assert.deepEqual(endLinesOf(firstOutput), [STOP_LINE, DIGEST_LINE]);
    const before = noticesOf(f, 1).map((notice) => notice.text);
    assert.equal(before.length, 3);

    // The reset of the ledger (F153-FR-021's shape): the notices move by
    // rename into `feedback/reset-<at>/`.
    const second = await f.run({ rulingsRoot: f.rulings }, ["--reset-counts"]);
    assert.equal(second, 2);
    const reset = f
      .records()
      .filter((record) => /\/feedback\/reset-[^/]+\/phase1\.\d+\.md$/u.test(record.path))
      .map((record) => record.text);
    assert.deepEqual(
      reset,
      before,
      "the three notices of the first run stand set aside, byte for byte",
    );
    // The new run counted its own attempts alone: the stop fires after ITS
    // third rejection — never a false streak over the set-aside attempts —
    // and the ordinals CONTINUE from the ledger: 4, 5, 6 (F155-FR-043, -071:
    // the reset sets records aside, it renumbers no attempt).
    assert.deepEqual(attemptsStartedOf(f, 1), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(
      noticesOf(f, 1).map((notice) => notice.ordinal),
      [4, 5, 6],
    );
    const secondOutput = f.output().slice(firstOutput.length);
    assert.deepEqual(endLinesOf(secondOutput), [
      "phase 1 ended by the frozen-signature stop (FS-2): 3 consecutive equal gate failures, attempts 4–6; not approved",
      DIGEST_LINE,
    ]);
    const rejections = [
      ...secondOutput.matchAll(/^----- phase 1 REJECTED on attempt (\d+)\/\d+ -----$/gmu),
    ].map((match) => Number(match[1]));
    assert.deepEqual(
      rejections,
      [4, 5, 6],
      JSON.stringify(secondOutput.split("\n").filter((line) => /REJECTED/.test(line))),
    );
    assert.ok(
      secondOutput.indexOf("ended by the frozen-signature stop") >
        secondOutput.lastIndexOf("----- phase 1 REJECTED on attempt 6/"),
      "the stop fires after the third rejection of the new run",
    );
    assert.equal(ledgerOf(f, 1).phaseAttemptOrdinal, 6);
  } finally {
    f.restore();
  }
});
