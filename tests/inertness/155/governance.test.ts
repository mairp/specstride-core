/**
 * T036 — THE GOVERNANCE GUARD of spec 155 (constitution: deterministic gate,
 * independent critic, ledger), on `tests/fixtures/155/tap/` with the stub
 * engine and every switch off:
 *
 * - one critic call per judged gate (a gate that passed), with a verdict
 *   bound to the nonce the runtime minted: `sha256(nonce)` is the approval
 *   record's `nonceHash`;
 * - the deterministic gate runs every command the verification plan declares,
 *   within each `verification.started` … `verification.ended` span;
 * - one approval record and one commit per approved phase;
 * - no critic input carries the red-gate notice (`Failing assertions /
 *   tests:`, `not ok …` lines), a count of attempts or rejections, or a
 *   history of the phase (earlier attempts, set-aside notices).
 *
 * Every later phase of spec 155 runs against this guard. No paid or external
 * model API is called (stub agents).
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";

import { fixture155 } from "./helpers.ts";

const sha256 = (text: string): string => createHash("sha256").update(text).digest("hex");

/** Text that would put the notice, a count or a history in front of the critic. */
const NOT_FOR_THE_CRITIC: readonly (readonly [string, RegExp])[] = [
  ["the marker list of a notice", /Failing assertions \/ tests:/],
  ["a TAP failure line", /^not ok /m],
  ["the heading of a red-gate notice", /deterministic verification gate rejected/i],
  ["a stdout tail of a notice", /stdout \(last \d+ lines\)/],
  ["a set-aside notice", /set-aside/],
  ["a notice path", /phase\d+\.\d+\.md/],
  ["the feedback directory", /\/feedback\//],
  ["an earlier attempt", /\battempt \d+\b/i],
  ["an attempt ratio", /\b\d+\/\d+\b/],
  ["a rejection count", /\brejected (?:on attempt|\d+)|rejectCount|reject count/i],
  ["the diagnostician's hint", /\bdiagnostician\b|HINT-WRITTEN|\.hint\b/i],
];

test("T036 the tap fixture keeps the governance: one nonce-bound critic call per passed gate, every declared command, one approval and one commit, no notice or count or history before the critic", async () => {
  const f = fixture155("tap");
  try {
    const exit = await f.run();
    assert.equal(exit, 0, "attempt 1's gate fails, attempt 2's passes and is approved");
    const events = f.events();

    // One critic call per judged gate.
    const passedGates = events.filter(
      (e) => e.type === "verification.ended" && e.data.result === "passed",
    );
    const failedGates = events.filter(
      (e) => e.type === "verification.ended" && e.data.result !== "passed",
    );
    const criticCalls = events.filter((e) => e.type === "critic.call");
    const criticPrompts = f.prompts().filter((p) => p.role === "critic");
    assert.equal(failedGates.length, 1, "the red gate of attempt 1");
    assert.equal(passedGates.length, 1, "the green gate of attempt 2");
    assert.equal(criticCalls.length, passedGates.length, "one critic call per passed gate");
    assert.equal(
      criticPrompts.length,
      criticCalls.length,
      "the stub answered each critic call once",
    );
    // No critic call before the gate passed: a red gate is never judged.
    const firstPass = events.indexOf(passedGates[0]!);
    const firstCritic = events.indexOf(criticCalls[0]!);
    assert.ok(firstPass < firstCritic, "the critic runs after the gate passed");
    assert.equal(criticCalls[0]!.data.outcome, "APPROVED");

    // The verdict is bound to the nonce the runtime minted.
    const prompt = criticPrompts[0]!.prompt;
    const nonces = [...prompt.matchAll(/VERDICT ([0-9a-f]{8,}): APPROVED/g)].map((m) => m[1]!);
    assert.equal(nonces.length, 1, "the critic prompt mints one nonce");
    const approvals = f.records().filter((r) => /\/approvals\//.test(r.path));
    assert.deepEqual(
      approvals.map((r) => r.path.replace(/^.*\/approvals\//, "")),
      ["phase-1.json"],
      "one approval record per approved phase",
    );
    const approval = JSON.parse(approvals[0]!.text) as {
      schema: string;
      phase: number;
      nonceHash: string;
    };
    assert.equal(approval.schema, "specstride.approval/1");
    assert.equal(approval.phase, 1);
    assert.equal(approval.nonceHash, sha256(nonces[0]!), "sha256(nonce) is the recorded nonceHash");

    // The deterministic gate runs every command the plan declares.
    const planRecord = f.records().find((r) => r.path.endsWith("/verification-plan.json"));
    assert.ok(planRecord !== undefined, "the run persisted its verification plan");
    const plan = JSON.parse(planRecord.text) as { commands: readonly { id: string }[] };
    const declared = plan.commands.map((c) => c.id).sort();
    assert.ok(declared.length >= 1, "the plan declares the gate's command");
    let spans = 0;
    for (let at = 0; at < events.length; at += 1) {
      if (events[at]!.type !== "verification.started") continue;
      const end = events.findIndex((e, i) => i > at && e.type === "verification.ended");
      assert.ok(end > at, "every verification span ends");
      const span = events.slice(at + 1, end);
      const started = [
        ...new Set(
          span.filter((e) => e.type === "check.started").map((e) => String(e.data.checkId)),
        ),
      ].sort();
      const ended = [
        ...new Set(span.filter((e) => e.type === "check.ended").map((e) => String(e.data.checkId))),
      ].sort();
      assert.deepEqual(
        started,
        declared,
        `span ${String(spans + 1)} starts every declared command`,
      );
      assert.deepEqual(ended, declared, `span ${String(spans + 1)} ends every declared command`);
      spans += 1;
    }
    assert.equal(spans, passedGates.length + failedGates.length, "one span per gate");

    // One commit per approved phase.
    assert.deepEqual(f.commits(), ["init", "specstride: phase 1 approved — Tap"]);
    assert.equal(events.filter((e) => e.type === "commit.made").length, 1);

    // The critic's input carries no notice, no count and no history.
    for (const [what, pattern] of NOT_FOR_THE_CRITIC) {
      assert.doesNotMatch(prompt, pattern, `the critic prompt carries ${what}`);
    }
    // The notice of attempt 1 exists (set aside once the phase is approved)
    // and none of its failure lines is quoted to the critic.
    const notice = f
      .records()
      .find((r) =>
        /\/features\/001-one\/(?:feedback|set-aside\/phase1)\/phase1\.1\.md$/.test(r.path),
      );
    assert.ok(notice !== undefined, "attempt 1 wrote its red-gate notice");
    const failures = notice.text
      .split("\n")
      .map((l) => /not ok \d+ - .*?(?=`?$)/.exec(l)?.[0])
      .filter((l): l is string => l !== undefined);
    assert.ok(failures.length >= 5, "the notice names the failing TAP tests");
    for (const quoted of failures) {
      assert.ok(!prompt.includes(quoted), `the critic prompt quotes the notice line ${quoted}`);
    }
  } finally {
    f.restore();
  }
});

test("T036 the guard's patterns catch a notice, a count and a history", () => {
  const leaks = [
    "Failing assertions / tests:\n- `not ok 2 - src/tap/alpha.test.ts > adds`",
    "not ok 2 - src/tap/alpha.test.ts > adds",
    "## deterministic verification gate rejected the phase",
    "phase 1 REJECTED on attempt 1/3",
    "rejectCount: 1",
    "see set-aside/phase1/phase1.1.md",
    "the diagnostician wrote a hint",
  ];
  for (const leak of leaks) {
    assert.ok(
      NOT_FOR_THE_CRITIC.some(([, pattern]) => pattern.test(leak)),
      `no pattern catches: ${leak}`,
    );
  }
});
