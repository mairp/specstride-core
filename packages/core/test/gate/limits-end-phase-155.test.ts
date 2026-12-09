/**
 * T107 — THE FROZEN-SIGNATURE STOP IN THE ORDER AFTER A REJECTION (spec 155,
 * US4; F155-FR-037, -038, -044; `afterARejection`, T106).
 *
 * The stop is the place after the diagnostician (place 2) and before the
 * oscillation halt (place 3). On `end-phase` the order stops there:
 *
 *  1. the diagnostician runs BEFORE the stop is asked (the call order);
 *  2. `end-phase` spends no outer count — the counts are the ones the
 *     rejection wrote, written once — calls no planner `next`, runs no place
 *     3, 4 or 5, and `stepsRun` names the place
 *     (`THE_FROZEN_SIGNATURE_STOP`); nothing is archived;
 *  3. with the seam at its default (absent, or `continue`) the order is
 *     unchanged: the outcome is one of today's two, with today's `stepsRun`;
 *  4. the MALFORMED limit (place 1) still halts first, and the stop wins
 *     over the oscillation halt and the reject limit it stands before.
 *
 * `packages/core/test/gate/` is created by this file: no test of the order
 * lived in a directory of that name before (the tests of feature 101 are at
 * the top of `packages/core/test/`), so nothing there changed.
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  NO_COUNTS,
  ORDER_AFTER_A_REJECTION,
  THE_FROZEN_SIGNATURE_STOP,
  afterARejection,
  countsAfterARejection,
  type Counts,
  type FrozenStreakEnd,
  type FrozenStreakFacts,
} from "../../src/gate/limits.ts";

const END: FrozenStreakEnd = Object.freeze({
  choice: "end-phase",
  ruleId: "FS-2",
  key: 'ids:{"ids":["src/frozen/stuck.test.ts > never passes"],"exitCodes":[1]}',
  k: 3,
  firstOrdinal: 1,
  lastOrdinal: 3,
});

/** The ports the order calls, each recording its calls in order. */
function ports(options: { readonly seam: "end" | "continue" | "absent" }) {
  const calls: string[] = [];
  let held: Counts = { ...NO_COUNTS };
  const written: Counts[] = [];
  const asked: FrozenStreakFacts[] = [];
  return {
    calls,
    written,
    asked,
    held: () => held,
    deps: (() => {
      const deps: Record<string, unknown> = {
        counts: {
          read: () => held,
          write: (counts: Counts) => {
            written.push(counts);
            held = counts;
          },
        },
        attemptPlanner: {
          next: () => {
            calls.push("planner.next");
            return { kindOfTheNextPhaseAttempt: "plain" } as never;
          },
        },
        aDiagnosisIsDue: () => true,
        runTheDiagnostician: () => {
          calls.push("diagnostician");
        },
        emitReject: () => {
          calls.push("emitReject");
        },
      };
      // Absent: the seam is not handed in at all (its default, `continue`).
      if (options.seam !== "absent") {
        deps.frozenStreakOf = (facts: FrozenStreakFacts) => {
          calls.push("frozenStreakOf");
          asked.push(facts);
          return options.seam === "end" ? END : { choice: "continue" as const };
        };
      }
      return deps;
    })(),
  };
}

const inputsOf = (ordinal: number, kind: "gate-failed" | "malformed" = "gate-failed") =>
  ({
    phase: 1,
    ordinal,
    kind,
    feedbackRecords: [],
    rejectLimit: 3,
  }) as never;

test("T107 the order calls the diagnostician before the stop", async () => {
  const p = ports({ seam: "end" });
  const outcome = await afterARejection(inputsOf(3), p.deps as never);
  assert.equal(outcome.go, "end-phase");
  assert.deepEqual(p.calls, ["emitReject", "diagnostician", "frozenStreakOf"]);
  // The seam is told about THIS rejection: the phase, the ordinal, the kind,
  // and the counts as they now stand (this rejection counted).
  assert.equal(p.asked.length, 1);
  assert.equal(p.asked[0]!.ordinal, 3);
  assert.equal(p.asked[0]!.kind, "gate-failed");
  assert.equal(p.asked[0]!.counts.phaseAttemptOrdinal, 3);
});

test("T107 `end-phase` spends no outer count, calls no planner and names its place in `stepsRun`", async () => {
  const p = ports({ seam: "end" });
  const outcome = await afterARejection(inputsOf(3), p.deps as never);
  assert.ok(outcome.go === "end-phase");
  // The ONE write is the rejection's own count: the stop added nothing.
  assert.equal(p.written.length, 1);
  assert.deepEqual(
    p.written[0],
    countsAfterARejection({
      before: NO_COUNTS,
      ordinal: 3,
      kind: "gate-failed",
      malformedLimit: 3,
    }),
  );
  assert.deepEqual(outcome.counts, p.written[0]);
  assert.deepEqual(outcome.counts, p.held());
  // No planner `next` was called: the end carries no next attempt, no kind,
  // no archive.
  assert.equal(p.calls.includes("planner.next"), false);
  assert.equal("archive" in outcome, false);
  assert.equal("nextOrdinal" in outcome, false);
  assert.equal("kindOfTheNextPhaseAttempt" in outcome, false);
  // The steps that ran: place 1, place 2, the stop — and no place 3, 4 or 5.
  assert.deepEqual(outcome.stepsRun, [
    ORDER_AFTER_A_REJECTION[0],
    ORDER_AFTER_A_REJECTION[1],
    THE_FROZEN_SIGNATURE_STOP,
  ]);
  assert.equal(THE_FROZEN_SIGNATURE_STOP, "the frozen-signature stop");
  assert.equal(
    (ORDER_AFTER_A_REJECTION as readonly string[]).includes(THE_FROZEN_SIGNATURE_STOP),
    false,
    "the stop is not one of the five places of today's order",
  );
  // The verdict rides the outcome with its rule id.
  assert.deepEqual(outcome.streak, END);
  // The rejection's own record stands (F101-FR-014): the as-is event was emitted.
  assert.ok(outcome.rejection.event !== undefined);
});

test("T107 with the seam's default the order is unchanged", async () => {
  const absent = await afterARejection(inputsOf(1), ports({ seam: "absent" }).deps as never);
  assert.equal(
    "frozenStreakOf" in ports({ seam: "absent" }).deps,
    false,
    "the seam is absent, not undefined-valued",
  );
  const continuing = await afterARejection(inputsOf(1), ports({ seam: "continue" }).deps as never);
  for (const outcome of [absent, continuing]) {
    assert.ok(outcome.go === "next-attempt" || outcome.go === "halt", `go=${String(outcome.go)}`);
    assert.deepEqual(outcome.stepsRun, [...ORDER_AFTER_A_REJECTION]);
  }
  assert.deepEqual(absent, continuing);
  // The seam returning `continue` after a diagnosis: the call order is the
  // one of today with the stop asked once in between.
  const p = ports({ seam: "continue" });
  await afterARejection(inputsOf(1), p.deps as never);
  assert.deepEqual(p.calls, ["emitReject", "diagnostician", "frozenStreakOf", "planner.next"]);
});

test("T107 the stop stands before the reject limit (place 4) and after the MALFORMED limit (place 1)", async () => {
  // At the ordinal of the reject limit the stop is asked first and wins.
  const p = ports({ seam: "end" });
  const atTheLimit = await afterARejection(inputsOf(3), p.deps as never);
  assert.equal(atTheLimit.go, "end-phase");
  // Place 1 still halts first: the stop is never asked on a tripped MALFORMED limit.
  const malformed = ports({ seam: "end" });
  const tripped = await afterARejection(inputsOf(3, "malformed"), {
    ...(malformed.deps as Record<string, unknown>),
    counts: {
      read: () => ({ ...NO_COUNTS, malformedStreak: 2 }),
      write: (counts: Counts) => void malformed.written.push(counts),
    },
  } as never);
  assert.equal(tripped.go, "halt");
  assert.equal(malformed.calls.includes("frozenStreakOf"), false);
});
