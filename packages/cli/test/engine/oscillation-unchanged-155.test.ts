/**
 * T145 — a GUARD test (spec 155, US5; F155-FR-050): the test-id signature
 * feeds the diagnostician's trigger ONLY.
 *
 * "The oscillation window MUST keep today's input for gate deaths, and the
 * model-tier bump's K MUST stay untouched (F100-FR-140)."
 *
 * The fixture: FX-155-MOVING with a gate whose failing test ALTERNATES on
 * every attempt (`a`, `b`, `a`, `b`, …) over seven gate deaths — the reject
 * limit and the red-gate budget of the run are raised to 7 for it — and
 * `loop.diagnostician.signatureSource` on. If the test ids reached the
 * oscillation window as criteria, `a` would be present, absent and present
 * again three times — more than the threshold of 2 — and the run would halt
 * with `gate_oscillation`, where it cannot today (F101-FR-016: a record
 * without a task id contributes no criterion).
 *
 * 1. The engine: no oscillation halt; the run ends at the reject limit after
 *    its seven attempts, with the switch on and off alike; no oscillation
 *    event or stop reason anywhere. With the switch on the diagnostician ran
 *    once per new signature (seven): the trigger moved, nothing else did.
 * 2. The independent read: `checkForOscillation` over the notices the control
 *    plane holds (today's input: the records as written, the phase's task
 *    ids) does not halt; the COUNTERFACTUAL — the same records read as a
 *    test-id window would read them (each record its failing id, the ids the
 *    known ids) — halts on `a`. The fixture can tell the two apart, and the
 *    engine chose today's.
 * 3. The tier bump's K: a gate death adds nothing to the count of the
 *    critic's rejections (`rejectionCountsTowardsK`); the planner's pure
 *    table holds no signal of a signature or its source; and the engine keeps
 *    no other count — the feature's ledger after seven gate deaths is the
 *    same with the switch on and off. (The CLI engine wires no tier-bump
 *    planner; K is a configuration key that nothing of this phase reads.)
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { rejectionCountsTowardsK } from "../../../core/src/ep18/planner-tier-bump.ts";
import { BUMP_TABLE, BUMP_TABLE_POINT } from "../../../core/src/ep18/bump-table.ts";
import { checkForOscillation } from "../../../core/src/gate/oscillation.ts";
import { failingTestIdsOf } from "../../../verification/src/summary/failing-test-ids.ts";
import { digestOf } from "./frozen-155-helpers.ts";
import {
  noticesOf,
  phase13Fixture,
  promptsOf,
  type Phase13Fixture,
} from "./signature-155-helpers.ts";

/** A gate whose failing test alternates on every pass: `a` on odd passes, `b` on even ones; always exit 1. */
const ALTERNATING_GATE = `import { existsSync, readFileSync } from "node:fs";
const pass = existsSync(".stub/pass") ? Number(readFileSync(".stub/pass", "utf8").trim()) || 0 : 0;
console.log("TAP version 13");
console.log(pass % 2 === 1 ? "not ok 1 - src/moving/a.test.ts > a" : "not ok 1 - src/moving/b.test.ts > b");
console.log("1..1");
process.exit(1);
`;

/** The ids the alternating gate fails, attempt by attempt. */
const IDS = ["a", "b", "a", "b", "a", "b", "a"].map((id) => `src/moving/${id}.test.ts > ${id}`);

/**
 * The moving fixture with the alternating gate installed in its working
 * tree, and seven gate deaths allowed: the reject limit (`loop.maxRejects`,
 * read by its limit) and the red-gate budget (`verification.redGate.limit`,
 * on by default and the first to end a run of red gates otherwise).
 */
const alternatingFixture = (switches: { readonly signatureSource: boolean }): Phase13Fixture => {
  const f = phase13Fixture("moving", {
    markerNotOk: true,
    switches,
    extraConfig: { "loop.maxRejects": 7, "verification.redGate.limit": 7 },
  });
  writeFileSync(join(f.work, "moving-gate.mjs"), ALTERNATING_GATE);
  return f;
};

/** What the ledger of the feature holds for its phases, as the run left it (`features/<slug>/ledger.json`). */
const ledgerOf = (f: Phase13Fixture): unknown =>
  JSON.parse(
    f.records().find((record) => record.path.endsWith("/features/001-one/ledger.json"))?.text ??
      "null",
  );

test("T145 GUARD: checkForOscillation receives today's input for gate deaths with the switch on (F155-FR-050)", async () => {
  {
    const results: Record<
      "off" | "on",
      { exit: number; stop: string; attempts: number; notices: readonly string[] }
    > = {} as never;
    for (const [arm, signatureSource] of [
      ["off", false],
      ["on", true],
    ] as const) {
      const f = alternatingFixture({ signatureSource });
      try {
        const exit = await f.run();
        const output = f.output();
        const digest = digestOf(output);
        assert.ok(digest !== undefined);
        // 1. The engine: no oscillation, the reject limit after seven attempts.
        assert.equal(exit, 2);
        assert.equal(digest.stop, "max_rejects", arm);
        assert.equal(
          /gate_oscillation/u.test(output),
          false,
          `${arm}: no oscillation in the output`,
        );
        const attempts = f.events().filter((event) => event.type === "attempt.ended");
        assert.equal(attempts.length, 7, `${arm}: seven gate deaths, the reject limit of the run`);
        assert.ok(
          f.events().every((event) => !/oscillat/i.test(event.type)),
          `${arm}: no oscillation event`,
        );
        // The diagnostician ran once per new signature with the switch on:
        // the trigger moved; nothing else did.
        assert.equal(
          promptsOf(f, "diagnostician").length,
          signatureSource ? 7 : 1,
          `${arm}: the diagnostician's calls`,
        );
        const notices = noticesOf(f, 1).map((notice) => notice.text);
        assert.deepEqual(
          notices.map((text) => failingTestIdsOf(text).failingTestIds),
          IDS.map((id) => [id]),
          `${arm}: the failing test alternates on every attempt`,
        );
        results[arm] = { exit, stop: digest.stop, attempts: attempts.length, notices };
      } finally {
        f.restore();
      }
    }
    assert.equal(results.on.exit, results.off.exit);
    assert.equal(results.on.stop, results.off.stop);
    assert.equal(results.on.attempts, results.off.attempts);

    // 2. The independent read: today's input does not halt; a test-id window would.
    const recordsOf = (texts: readonly string[]) =>
      texts.map((text, index) => ({
        ordinal: index + 1,
        text,
        ...(index === texts.length - 1 ? { live: true } : {}),
      }));
    const todays = checkForOscillation({
      phase: 1,
      ordinal: 7,
      records: recordsOf(results.on.notices),
      taskIds: { knownTaskIds: ["T001"] },
    });
    assert.equal(todays.halts, false);
    assert.equal(todays.because, "nothing-oscillates");
    assert.deepEqual(
      todays.criteriaPerRecord,
      [[], [], [], [], [], [], []],
      "a gate death's notice contributes no criterion",
    );
    const counterfactual = checkForOscillation({
      phase: 1,
      ordinal: 7,
      records: recordsOf(IDS),
      taskIds: { knownTaskIds: IDS },
    });
    assert.equal(counterfactual.halts, true, "the fixture CAN tell a test-id window from today's");
    assert.equal(counterfactual.criterion, IDS[0]);
    assert.equal(counterfactual.reappears, 3);
  }
});

test("T145 GUARD: the tier bump's K is untouched with the switch on (F155-FR-050, F100-FR-140)", async () => {
  // The rule itself: only a REJECTED verdict of the critic counts towards K.
  assert.equal(rejectionCountsTowardsK({ verificationGatePassed: false, verdict: null }), false);
  assert.equal(rejectionCountsTowardsK({ verificationGatePassed: true, verdict: null }), false);
  assert.equal(
    rejectionCountsTowardsK({ verificationGatePassed: true, verdict: "REJECTED" }),
    true,
  );
  // The planner decides on a pure table over recorded signals, and none of
  // its signals is a signature or its source: the table's own signal list.
  const points = BUMP_TABLE.points as Record<
    string,
    { readonly signals: Readonly<Record<string, string>> }
  >;
  const signals = Object.keys(points[BUMP_TABLE_POINT]!.signals);
  assert.deepEqual(signals, [
    "optionOn",
    "criticRejections",
    "k",
    "alreadyBumped",
    "hasHigherTier",
    "targetIsCriticModel",
    "targetQuotaExhausted",
  ]);
  assert.deepEqual(
    signals.filter((signal) => /signature|digest|failing|unmet/i.test(signal)),
    [],
    "no signal of the signature source reaches the planner",
  );

  // The engine: over seven gate deaths the feature's ledger — the counts a
  // planner of the attempt reads through the history — is the same with the
  // switch on and off.
  {
    const ledgers: Record<"off" | "on", unknown> = {} as never;
    for (const [arm, signatureSource] of [
      ["off", false],
      ["on", true],
    ] as const) {
      const f = alternatingFixture({ signatureSource });
      try {
        await f.run();
        assert.equal(f.events().filter((event) => event.type === "attempt.ended").length, 7, arm);
        assert.ok(
          f.events().every((event) => !/bump|tier/i.test(event.type)),
          `${arm}: no event of a tier bump`,
        );
        ledgers[arm] = ledgerOf(f);
      } finally {
        f.restore();
      }
    }
    assert.ok(ledgers.off !== null, "the ledger of the feature is on the control plane");
    assert.deepEqual(ledgers.on, ledgers.off);
  }
});
