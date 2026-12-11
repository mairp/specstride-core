/**
 * T183 — US9, THE CRITIC PANEL IS NOT BUILT (spec 155; F155-FR-069, -070;
 * F155-FR-004): in EVERY configuration of this feature's switches, ONE critic
 * call exists per judged gate and no second critic-class call record exists
 * for a gate.
 *
 * The configurations, each a real run of the stub engine:
 *
 *  - every switch off (the default);
 *  - every switch asked on with every ruling row answered A in a copy of the
 *    ruling record (the `rulingsRoot` seam), so each of the 13 switches truly
 *    reads ON — the configuration in which a panel would show;
 *  - each switch alone, asked on (13 runs);
 *  - the `parity` profile with every switch asked on (they read off).
 *
 * over the two stub suites: `tap` (one red gate, one judged gate) and — for
 * the configurations that turn the bound or the wait on — `quota` (a critic
 * re-call after the quota wait: two calls of the stub for ONE judged gate).
 *
 * Read from the run's own durable output (never from what a call returned):
 *
 *  1. `critic.call` events: exactly one per gate that passed, each after its
 *     `verification.ended`, none before; the stub answered as many critic
 *     prompts; the approval records are one per approved phase and each
 *     binds the nonce of ITS call;
 *  2. no second critic-class call record for a gate: over every record of the
 *     control plane and every event, the records that count a critic-class
 *     call for one (phase, attempt) are at most ONE (`lever/*.json` with
 *     `role: critic` and a count above 0); a quota re-call's record counts 0
 *     (F155-FR-066, -071); no event type of a panel or of a second critic
 *     (`critic.*` beyond the as-is `critic.started` / `critic.call` /
 *     `critic.malformed`, `panel.*`, a numbered member) exists;
 *  3. every switch is off: no switch of the feature names a panel, a second
 *     critic or a K of critics (the configuration rows of T016).
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import {
  rejectionsConfigurationOf,
  SWITCHES_155,
  type Switch155Key,
} from "../../../packages/cli/src/engine/loop-config.ts";
import { fixture155, SWITCH_KEYS_155, type Fixture155 } from "./helpers.ts";

/** The event types the as-is engine emits about the critic (F100-FR-138). */
const AS_IS_CRITIC_EVENTS: readonly string[] = [
  "critic.started",
  "critic.call",
  "critic.malformed",
];

/** The sha256 of a text. */
const sha256 = (text: string): string => createHash("sha256").update(text).digest("hex");

/** A copy of the shipped ruling record with EVERY row answered A (trial rulings; the shipped record is not written). */
function allAnsweredRoot(f: Fixture155): string {
  // A fresh directory per call: the copy is written for the run and again for
  // the reading of the configuration, so a fixed path would be made twice.
  const dir = mkdtempSync(join(f.root, "rulings-all-a-"));
  const shipped = JSON.parse(
    readFileSync(
      new URL("../../../packages/contracts/data/rulings-155.json", import.meta.url),
      "utf8",
    ),
  ) as { rows: Record<string, { answer: string | null; ruledOn: string | null }> };
  writeFileSync(
    join(dir, "rulings-155.json"),
    JSON.stringify({
      ...shipped,
      rows: Object.fromEntries(
        Object.keys(shipped.rows).map((row) => [row, { answer: "A", ruledOn: "2026-12-09" }]),
      ),
    }),
  );
  return dir;
}

type RunEvent = ReturnType<Fixture155["events"]>[number];

/** Every judgement a gate got, read from the events: one row per (phase, attempt) that was judged. */
function judgementsOf(events: readonly RunEvent[]): {
  readonly passedGates: readonly { phase: number; attempt: number; at: number }[];
  readonly criticCalls: readonly { phase: number; attempt: number; at: number; outcome: string }[];
} {
  // In time order: the event files of two runs sort by path, not by time.
  const inTime = events
    .map((event, at) => ({ event, at, when: event.at ?? String(at).padStart(8, "9") }))
    .sort((left, right) => left.when.localeCompare(right.when))
    .map((entry, at) => ({ event: entry.event, at }));
  const passedGates = inTime
    // `passed` in the default layout; `pass` under `parity` (the as-is engine's spelling).
    .filter(
      ({ event }) =>
        event.type === "verification.ended" &&
        ["passed", "pass"].includes(String(event.data.result)),
    )
    .map(({ event, at }) => ({
      phase: Number(event.data.phase),
      attempt: Number(event.data.attempt),
      at,
    }));
  // `critic.call` (F153-FR-035) carries no phase or attempt: only the logical
  // name of the prompt, `gate:<phase>:<ordinal>`. Each call is tied to the
  // gate it judges by that name and by time: the newest passed gate of the
  // phase at or before it.
  const criticCalls = inTime
    .filter(({ event }) => event.type === "critic.call")
    .map(({ event, at }) => {
      const named = /^gate:(\d+):(\d+):prompt$/u.exec(String(event.data.promptRef));
      assert.ok(named !== null, `a critic.call names its gate: ${JSON.stringify(event.data)}`);
      const phase = Number(named[1]);
      const gate = [...passedGates].reverse().find((g) => g.phase === phase && g.at <= at);
      assert.ok(
        gate !== undefined,
        `a critic.call follows the gate it judges: ${String(event.data.promptRef)}`,
      );
      return { phase, attempt: gate.attempt, at, outcome: String(event.data.outcome) };
    });
  return { passedGates, criticCalls };
}

/** The one assertion of the guard, over the durable output of one run. */
function assertOneCriticPerGate(f: Fixture155, what: string): void {
  const events = f.events();
  const { passedGates, criticCalls } = judgementsOf(events);
  assert.ok(passedGates.length >= 1, `${what}: a gate was judged`);
  assert.equal(
    criticCalls.length,
    passedGates.length,
    `${what}: one critic call per passed gate (${String(criticCalls.length)} for ${String(passedGates.length)})`,
  );
  for (const gate of passedGates) {
    const calls = criticCalls.filter(
      (call) => call.phase === gate.phase && call.attempt === gate.attempt,
    );
    assert.equal(
      calls.length,
      1,
      `${what}: exactly one critic call judges phase ${String(gate.phase)} attempt ${String(gate.attempt)}`,
    );
    assert.ok(calls[0]!.at > gate.at, `${what}: the critic runs after the gate passed`);
    assert.equal(calls[0]!.outcome, "APPROVED", `${what}: the stub's verdict is bound and taken`);
  }

  // The stub answered exactly the calls the engine records: no call was made
  // beside them (a panel would answer K per gate).
  const criticPrompts = f.prompts().filter((p) => p.role === "critic");
  const quotaRecall = criticPrompts.length - criticCalls.length;
  assert.ok(
    quotaRecall === 0 || quotaRecall === criticCalls.length,
    `${what}: the critic calls the stub answered are the engine's (${String(criticPrompts.length)} for ${String(criticCalls.length)}); only a quota re-call doubles one`,
  );

  // No critic-class event beyond the as-is three: no panel, no member.
  const criticTypes = [
    ...new Set(
      events
        .filter((e) => /^critic\.|^panel\.|critic-\d|critic\.\d/.test(e.type))
        .map((e) => e.type),
    ),
  ];
  for (const type of criticTypes)
    assert.ok(AS_IS_CRITIC_EVENTS.includes(type), `${what}: no critic-class event ${type} exists`);
  assert.equal(
    events.filter((e) => e.type === "critic.call").length,
    criticCalls.length,
    `${what}: one critic.call event per judged gate`,
  );

  // The records: one approval per approved phase, bound to ITS call's nonce.
  const approvals = f.records().filter((r) => /\/approvals\/phase-\d+\.json$/.test(r.path));
  const approvedPhases = new Set(
    events
      .filter((e) => e.type === "phase.ended" && e.data.outcome === "approved")
      .map((e) => Number(e.data.phase)),
  );
  assert.equal(
    approvals.length,
    approvedPhases.size,
    `${what}: one approval record per approved phase`,
  );
  const nonceHashes = new Set(
    approvals.map((r) => (JSON.parse(r.text) as { nonceHash: string }).nonceHash),
  );
  assert.equal(nonceHashes.size, approvals.length, `${what}: each approval binds its own nonce`);
  const promptHashes = new Set(
    criticPrompts
      .filter((p) => /VERDICT [0-9a-f]+: APPROVED/.test(p.prompt))
      .map((p) => sha256(/VERDICT ([0-9a-f]+):/.exec(p.prompt)![1]!)),
  );
  for (const hash of nonceHashes)
    assert.ok(promptHashes.has(hash), `${what}: the approval's nonce is one critic prompt's`);

  // No second critic-class call RECORD counts for a gate.
  const lever = f
    .records()
    .filter((r) => /\/features\/001-one\/lever\/\d+\.json$/.test(r.path))
    .map(
      (r) =>
        JSON.parse(r.text) as {
          role: string;
          phase: number;
          attempt: number;
          outcome: string;
          countsAgainst: { cap: number | null; bound: number | null };
        },
    );
  const counting = lever.filter(
    (r) =>
      r.role === "critic" && ((r.countsAgainst.cap ?? 0) > 0 || (r.countsAgainst.bound ?? 0) > 0),
  );
  const keys = counting.map((r) => `${String(r.phase)}:${String(r.attempt)}`);
  assert.equal(
    new Set(keys).size,
    keys.length,
    `${what}: at most one counting critic record per gate: ${JSON.stringify(counting)}`,
  );
  for (const record of lever.filter((r) => r.role === "critic" && r.outcome === "quota-recall"))
    assert.deepEqual(
      record.countsAgainst,
      { cap: 0, bound: 0 },
      `${what}: a quota re-call counts 0`,
    );
  // No record of the control plane is a second critic's (a member, a vote, a panel).
  const secondCritic = f
    .records()
    .filter(
      (r) =>
        /panel|\/critic[2-9]|\/critic-\d|majority|vote/i.test(r.path) ||
        /specstride\.critic-(panel|member)/.test(r.text),
    )
    .map((r) => r.path);
  assert.deepEqual(secondCritic, [], `${what}: no panel, member or vote record`);
}

/** No switch of the feature is a panel's or a second critic's. */
test("T183 the configuration of the feature names no panel and no second critic (F155-FR-069)", () => {
  const text = JSON.stringify(SWITCHES_155);
  assert.equal(
    /panel|critics?\b.*\b[2-9]\b|majority|quorum/i.test(
      text.replace(/criticQuota|critic-quota/g, ""),
    ),
    false,
    text,
  );
  assert.equal(SWITCHES_155.length, 13);
  assert.equal(
    SWITCHES_155.some((row) => /critic/i.test(row.key) && !/quota/i.test(row.key)),
    false,
    "no switch turns a critic lever on",
  );
});

for (const [label, options, seamsOf] of [
  ["every switch off", {}, () => ({})],
  [
    "every switch on under trial rulings",
    { everySwitchOn: true },
    (f: Fixture155) => ({ rulingsRoot: allAnsweredRoot(f) }),
  ],
  [
    "parity with every switch asked on",
    { everySwitchOn: true, profile: "parity" as const },
    () => ({}),
  ],
  ...SWITCH_KEYS_155.map(
    (key) =>
      [`only ${key} on`, { extraConfig: { [key]: true } }, () => ({})] as [
        string,
        Parameters<typeof fixture155>[1],
        (f: Fixture155) => Record<string, unknown>,
      ],
  ),
] as const) {
  test(`T183 ${label}: one critic call per judged gate, no second critic-class record (tap)`, async () => {
    const f = fixture155("tap", options);
    try {
      const exit = await f.run(seamsOf(f) as never);
      assert.equal(exit, 0, "the phase is approved on attempt 2");
      if (label.startsWith("every switch on")) {
        const config = rejectionsConfigurationOf({
          home: f.home,
          workdir: f.work,
          environment: {},
          rulingsRoot: (seamsOf(f) as { rulingsRoot: string }).rulingsRoot,
        });
        for (const key of SWITCH_KEYS_155)
          assert.equal(config.switches[key as Switch155Key].on, true, `${key} truly reads on`);
      }
      assertOneCriticPerGate(f, label);
    } finally {
      f.restore();
    }
  });
}

// The quota wait sleeps for its window; the clock seam (phase 18, not in
// `DEFAULT_SEAMS_155`, read by no switch) makes the sleep return at once.
const QUOTA_CLOCK = { now: () => Date.now(), sleep: async () => {} };

for (const [label, options, seamsOf] of [
  ["every switch off", {}, () => ({ criticQuotaClock: QUOTA_CLOCK })],
  [
    "every switch on under trial rulings",
    { everySwitchOn: true },
    (f: Fixture155) => ({
      rulingsRoot: allAnsweredRoot(f),
      criticQuotaClock: QUOTA_CLOCK,
    }),
  ],
  [
    "the bound on",
    { extraConfig: { "budget.lever.bound": true } },
    () => ({ criticQuotaClock: QUOTA_CLOCK }),
  ],
  [
    "parity with every switch asked on",
    { everySwitchOn: true, profile: "parity" as const },
    () => ({ criticQuotaClock: QUOTA_CLOCK }),
  ],
] as const) {
  test(`T183 ${label}: the quota re-call is one call of one critic, counting 0 (quota)`, async () => {
    const f = fixture155("quota", { criticVariant: "once", ...options });
    try {
      const exit = await f.run(seamsOf(f) as never);
      assert.equal(exit, 0, f.output === undefined ? "" : "approved on the first attempt");
      assert.equal(f.events().filter((e) => e.type === "critic.call").length, 1, "ONE judged call");
      assert.equal(
        f.prompts().filter((p) => p.role === "critic").length,
        2,
        "the quota call and its re-call",
      );
      assertOneCriticPerGate(f, `${label} (quota)`);
    } finally {
      f.restore();
    }
  });
}
