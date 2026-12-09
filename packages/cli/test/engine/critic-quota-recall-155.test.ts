/**
 * T178 (feature 155, US8; F155-FR-067) — EVERY re-call of the critic after a
 * quota wait is a FRESH session with a FRESH nonce, and carries the prompt
 * REBUILT for that nonce.
 *
 * Two readings:
 *
 *  1. `callTheCriticThroughQuota` (`critic-quota.ts`) with fixed minters: the
 *     first call is handed `null`; the re-call is handed a `CriticRecall`
 *     whose session id and nonce are the minters' SECOND draws, and no mint
 *     is made where no re-call happens;
 *  2. the engine on FX-155-QUOTA (`criticVariant: "once"`: the stub critic
 *     answers the quota line once, then the verdict): the two critic calls
 *     the stub answered carry different session ids and different nonces, the
 *     second prompt is the first one with the nonce replaced everywhere it
 *     stood, and the approval record binds the verdict to the hash of the
 *     SECOND nonce — never the first.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { callTheCriticThroughQuota } from "../../src/engine/critic-quota.ts";
import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import {
  asleepAtOnce,
  criticCallsOf,
  eventsOf,
  nonceHashOf,
  withoutTheNonce,
} from "./critic-quota-155-helpers.ts";

const LINE = "You've hit your limit · resets 3pm (UTC)";
const NOW = Date.parse("2026-12-09T12:00:00Z");

test("T178 the re-call after a quota wait is handed a new session id and a new nonce, and only a re-call mints", async () => {
  const minted: string[] = [];
  let sessions = 0;
  let nonces = 0;
  const { clock, slept } = asleepAtOnce();
  const handed: unknown[] = [];
  let calls = 0;
  const outcome = await callTheCriticThroughQuota(
    async (recall) => {
      handed.push(recall);
      calls += 1;
      return calls === 1 ? LINE : "Judged.\nVERDICT <nonce>: APPROVED";
    },
    (reply) => reply,
    {
      now: () => NOW,
      sleep: clock.sleep,
      say: () => undefined,
      maxWaits: 3,
      mintSessionId: () => {
        minted.push("session");
        sessions += 1;
        return `session-${String(sessions)}`;
      },
      mintNonce: () => {
        minted.push("nonce");
        nonces += 1;
        return `nonce-${String(nonces)}`;
      },
    },
  );
  assert.equal(outcome.startsWith("Judged."), true);
  assert.deepEqual(slept, [1_800_000]);
  // The first call is no re-call; the second is handed what was minted for it.
  assert.equal(handed.length, 2);
  assert.equal(handed[0], null);
  const recall = handed[1] as { recall: number; sessionId: string; nonce: string };
  assert.equal(recall.recall, 1);
  assert.equal(recall.sessionId, "session-1");
  assert.equal(recall.nonce, "nonce-1");
  assert.equal(minted.length, 2, "one session id and one nonce were minted, for the re-call only");
});

test("T178 no quota line, no re-call: nothing is minted and the reply is returned at once", async () => {
  const { clock, slept } = asleepAtOnce();
  const minted: string[] = [];
  const outcome = await callTheCriticThroughQuota(
    async () => "Judged.\nVERDICT <nonce>: APPROVED",
    (reply) => reply,
    {
      now: () => NOW,
      sleep: clock.sleep,
      say: () => undefined,
      maxWaits: 3,
      mintSessionId: () => {
        minted.push("session");
        return "session-2";
      },
      mintNonce: () => {
        minted.push("nonce");
        return "nonce-2";
      },
    },
  );
  assert.equal(outcome.startsWith("Judged."), true);
  assert.deepEqual(slept, []);
  assert.deepEqual(minted, []);
});

test("T178 on FX-155-QUOTA the re-call carries a new session id, a new nonce and the prompt rebuilt for that nonce", async () => {
  const f = fixture155("quota", { criticVariant: "once", captureOutput: true });
  const { clock, slept } = asleepAtOnce();
  try {
    const exit = await f.run({ criticQuotaClock: clock });
    assert.equal(exit, 0, f.output());

    // The harness answered exactly two critic calls: the one the quota line
    // answered, and the re-call after the wait.
    const calls = criticCallsOf(f);
    assert.equal(calls.length, 2);
    assert.deepEqual(slept, [1_800_000]);

    // A new session id (annex E §E.1: every completion is a fresh session).
    assert.match(calls[0]?.session ?? "", /^[0-9a-f-]{36}$/);
    assert.match(calls[1]?.session ?? "", /^[0-9a-f-]{36}$/);
    assert.notEqual(calls[1]?.session, calls[0]?.session);

    // A new nonce.
    assert.match(calls[0]?.nonce ?? "", /^[0-9a-f]{16}$/);
    assert.match(calls[1]?.nonce ?? "", /^[0-9a-f]{16}$/);
    assert.notEqual(calls[1]?.nonce, calls[0]?.nonce);

    // The prompt rebuilt for THAT nonce: the same text with the nonce
    // replaced everywhere it stood (the verdict contract names it three
    // times), and the first call's nonce nowhere in the re-call's prompt.
    assert.equal(withoutTheNonce(calls[1]?.prompt ?? ""), withoutTheNonce(calls[0]?.prompt ?? ""));
    assert.equal((calls[1]?.prompt ?? "").includes(calls[0]?.nonce ?? "x"), false);
    assert.equal((calls[0]?.prompt ?? "").includes(calls[1]?.nonce ?? "x"), false);

    // The verdict is bound to the re-call's nonce: the approval record holds
    // the hash of the SECOND nonce and not of the first.
    const approvals = f
      .records()
      .filter((record) => /\/approvals\/phase-1\.json$/.test(record.path));
    assert.equal(approvals.length, 1);
    assert.equal(approvals[0]?.text.includes(nonceHashOf(calls[1]?.nonce ?? "")), true);
    assert.equal(approvals[0]?.text.includes(nonceHashOf(calls[0]?.nonce ?? "")), false);

    // One judged call, approved, on the first attempt; no MALFORMED anywhere.
    assert.deepEqual(
      eventsOf(f, "critic.call").map((event) => event.data.outcome),
      ["APPROVED"],
    );
    assert.deepEqual(eventsOf(f, "critic.malformed"), []);
    assert.deepEqual(
      eventsOf(f, "attempt.ended").map((event) => [event.data.attempt, event.data.endCause]),
      [[1, "approved"]],
    );
    assert.match(f.output(), /critic not reached: quota_window; waiting 1800s \(attempt 1\/3\)/);
  } finally {
    f.restore();
  }
});
