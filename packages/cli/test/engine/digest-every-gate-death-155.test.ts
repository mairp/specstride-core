/**
 * T069 of spec 155, US3 — the digest on EVERY gate death (F155-FR-025,
 * F155-SC-004). A guard test over the three gate-death paths of the engine,
 * each run on the stub engine from attempt 1:
 *
 *  - a declared command FAILS (gate code 10): the notice of attempt 1 holds
 *    `### <id> — exit <n>` for the failed command and its failing line;
 *  - the gate COULD NOT RUN (code 3, a plan made unreadable): no command
 *    ran, so the notice of attempt 1 holds F153-FR-016's placeholder, and
 *    the frame stays;
 *  - the gate of an ACCELERATED attempt: the diagnosis after the gate death
 *    of attempt 1 makes attempt 2 run accelerated (`accelerator_start`), and
 *    its notice holds the digest as well.
 *
 * In every case the notice is the engine's, written from attempt 1, and the
 * next attempt's prompt is not what is read here (T075 reads it).
 *
 * No paid or external model API is called (F153-FR-060).
 */
import assert from "node:assert/strict";
import test from "node:test";

import { SUMMARY_UNAVAILABLE } from "../../../verification/src/gate/feedback.ts";
import { WHAT_FAILED_HEADING } from "../../../verification/src/gate/feedback.ts";

import { runFeature } from "../../src/engine/run-feature.ts";
import { declared, gateDeathFixture, SABOTAGE_PLAN } from "./gate-death-155-helpers.ts";

test("T069 a failed command: the notice of attempt 1 holds its digest", async () => {
  const g = gateDeathFixture({
    verdicts: "APPROVED",
    commands: (work) => [declared("verify-one", "tap-fail.cjs", [], work)],
  });
  try {
    const exit = await runFeature({ argv: [], workdir: g.work });
    assert.notEqual(exit, 0, "a failed gate command is a red gate");
    const notice = g.notice(1);
    assert.match(notice, /^### verify-one — exit 1$/mu, `the digest heading: ${notice}`);
    assert.ok(notice.includes(WHAT_FAILED_HEADING), "the digest stands under the frame's heading");
    assert.ok(notice.includes("not ok 1 - T001 adds"), "the failing line is in the tail");
    assert.match(notice, /stdout \(last 80 lines\):/u, "the tail is named by its line count");
    assert.ok(!notice.includes(SUMMARY_UNAVAILABLE), "no placeholder where a digest exists");
    // Every later gate death of the run carries the digest too.
    const deaths = g.events().filter((event) => event.type === "attempt.ended");
    assert.ok(deaths.length >= 2, "the run went past the first attempt");
    for (const attempt of [2, deaths.length]) {
      assert.match(g.notice(attempt), /^### verify-one — exit 1$/mu, `attempt ${attempt}: digest`);
    }
  } finally {
    g.restore();
  }
});

test("T069 a gate that could not run: the notice of attempt 1 holds the placeholder and the frame", async () => {
  const g = gateDeathFixture({
    verdicts: "APPROVED",
    env: { SPECSTRIDE_TEST_SABOTAGE_PLAN: "1" },
    proposerExtra: SABOTAGE_PLAN,
    commands: (work) => [declared("verify-one", "echo-arg.cjs", ["never.txt", "x"], work)],
  });
  try {
    const exit = await runFeature({ argv: [], workdir: g.work });
    assert.notEqual(exit, 0, "a gate that could not run is a red gate");
    const closes = g.events().filter((event) => event.type === "verification.ended");
    assert.equal(closes[0]?.data.rc, 3, "the gate answered code 3");
    const notice = g.notice(1);
    assert.ok(notice.includes(SUMMARY_UNAVAILABLE), `the placeholder: ${notice}`);
    assert.ok(notice.includes(WHAT_FAILED_HEADING), "the frame's heading stays");
    assert.ok(
      notice
        .trimEnd()
        .endsWith("The phase cannot be approved solely from the proposer or critic claim."),
      `the frame's last line stays: ${notice}`,
    );
    assert.ok(!/^### /mu.test(notice), "no command is named: none ran");
  } finally {
    g.restore();
  }
});

test("T069 the gate of an accelerated attempt carries the digest", async () => {
  const g = gateDeathFixture({
    verdicts: "APPROVED",
    commands: (work) => [declared("verify-one", "tap-fail.cjs", [], work)],
  });
  try {
    await runFeature({ argv: [], workdir: g.work });
    const types = g.events().map((event) => event.type);
    const diagnosis = types.indexOf("recovery.diagnosis_done");
    const acceleration = types.indexOf("accelerator_start");
    assert.ok(diagnosis > 0, "the gate death of attempt 1 was diagnosed");
    assert.ok(acceleration > diagnosis, "the attempt after the diagnosis ran accelerated");
    const notices = g
      .events()
      .filter((event) => event.type === "attempt.ended")
      .map((event) => event.data.endCause);
    assert.equal(notices[0], "verification-failed", "attempt 1 died at the gate");
    const prompts = g.prompts().map((p) => p.role);
    assert.equal(prompts.filter((role) => role !== "critic").length >= 3, true);
    // Attempt 2 — the accelerated attempt — died at the gate too and its
    // notice holds the digest from its own failed command.
    const notice = g.notice(2);
    assert.match(notice, /^### verify-one — exit 1$/mu, `attempt 2 (accelerated): ${notice}`);
    assert.ok(notice.includes("not ok 1 - T001 adds"), "its failing line is in the tail");
    assert.ok(!notice.includes(SUMMARY_UNAVAILABLE), "no placeholder where a digest exists");
  } finally {
    g.restore();
  }
});
