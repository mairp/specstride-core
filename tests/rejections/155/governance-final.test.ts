/**
 * T201 — THE GOVERNANCE GUARD, RE-RUN WITH THE SWITCHES ON (spec 155;
 * F155-FR-004, -006; F155-FR-070; F155-SC-008): "Governance MUST stay as it
 * is: the phase gate with the critic strategy seam is the only source of a
 * verdict … the full verification gate runs before the critic, executes in
 * full on every attempt and selects nothing; the critic sees no digest, no
 * count and no history …; one approval and one commit per approved phase."
 *
 * `tests/inertness/155/governance.test.ts` (T036) is the guard with every
 * switch OFF. This file holds the SAME assertions — one nonce-bound critic
 * call per judged gate, every declared command in every verification span,
 * one approval record and one commit per approved phase, and the twelve
 * patterns of a notice, a count and a history before the critic, copied
 * verbatim — and runs them with:
 *
 *  - every switch of TIERS A AND B on under trial rulings (12 switches: P1 to
 *    P7), the configuration in which a digest, a mark, a bound, a cap and a
 *    signature source all exist beside the gate;
 *  - all 13 switches on (tier C's exemption added);
 *  - every switch off (the guard's own configuration, as the control);
 *  - the `parity` profile with every switch asked on (they read off).
 *
 * Each is a real run of the stub engine on `tests/fixtures/155/tap/` (one red
 * gate, one judged gate, one approved phase). A notice MUST name a failure
 * (F155-FR-006): with the digest on, attempt 1's notice names the failing
 * tests AND the gate's argv, order and exit code equal the control run's —
 * the notice never chooses what the gate runs. No second critic exists in
 * any record (F155-FR-070: the panel is not built).
 *
 * The guard's pattern list is not duplicated by hand alone: the source of
 * `governance.test.ts` is read and its `NOT_FOR_THE_CRITIC` patterns must
 * equal the ones here, so a change there is a change here.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";

import {
  rejectionsConfigurationOf,
  type Switch155Key,
} from "../../../packages/cli/src/engine/loop-config.ts";
import { fixture155, SWITCH_KEYS_155, type Fixture155 } from "../../inertness/155/helpers.ts";
import { TIERS_A_AND_B, allAnsweredRoot, readText } from "./phase-20-helpers.ts";

const sha256 = (text: string): string => createHash("sha256").update(text).digest("hex");

/** Text that would put the notice, a count or a history in front of the critic (governance.test.ts, verbatim). */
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

type GateRun = {
  readonly declared: readonly string[];
  /** The plan's commands as `[executable, …args]`, the fixture's own paths normalised. */
  readonly argvOf: readonly string[];
  /** The gate's own exit code per attempt (`verification/phase<N>.<k>.json`), in file order. */
  readonly exitCodes: readonly number[];
  /** The status of every command of every attempt's roster. */
  readonly rosters: readonly string[];
};

const normalise = (text: string): string =>
  text
    .replaceAll(/specstride-inert-155-[A-Za-z0-9]{6}/gu, "<fixture>")
    .replaceAll(/CMD-[0-9a-f]{20}/gu, "CMD-<id>");

/** The gate of a run, as the plan record and the gate result records state it. */
function gateOf(f: Fixture155): GateRun {
  const planRecord = f.records().find((r) => r.path.endsWith("/verification-plan.json"));
  assert.ok(planRecord !== undefined, "the run persisted its verification plan");
  const raw = JSON.parse(planRecord.text) as {
    commands: readonly { id: string; executable: string; args: readonly string[] }[];
  };
  const plan = JSON.parse(normalise(planRecord.text)) as typeof raw;
  const results = f
    .records()
    .filter((r) => /\/verification\/phase\d+\.\d+\.json$/u.test(r.path))
    .sort((x, y) => (x.path < y.path ? -1 : 1))
    .map((r) => JSON.parse(r.text) as { exit_code: number; roster: readonly { status: string }[] });
  return {
    declared: raw.commands.map((c) => c.id).sort(),
    argvOf: plan.commands.flatMap((c) => [c.executable, ...c.args]),
    exitCodes: results.map((r) => r.exit_code),
    rosters: results.flatMap((r) => r.roster.map((one) => one.status)),
  };
}

/** The assertions of governance.test.ts, over the durable output of one run. */
function assertGovernance(f: Fixture155, what: string): GateRun {
  const events = f.events();
  // `passed` in the default layout; `pass` under `parity` (the as-is engine's spelling).
  const isPassed = (e: { type: string; data: Record<string, unknown> }): boolean =>
    e.type === "verification.ended" && ["passed", "pass"].includes(String(e.data.result));
  const passedGates = events.filter(isPassed);
  const failedGates = events.filter((e) => e.type === "verification.ended" && !isPassed(e));
  const criticCalls = events.filter((e) => e.type === "critic.call");
  const criticPrompts = f.prompts().filter((p) => p.role === "critic");
  assert.equal(failedGates.length, 1, `${what}: the red gate of attempt 1`);
  assert.equal(passedGates.length, 1, `${what}: the green gate of attempt 2`);
  // THE CRITIC IS THE ONLY SOURCE OF A VERDICT: one call per judged gate, after the gate passed.
  assert.equal(criticCalls.length, passedGates.length, `${what}: one critic call per passed gate`);
  assert.equal(
    criticPrompts.length,
    criticCalls.length,
    `${what}: the stub answered each critic call once`,
  );
  assert.ok(
    events.indexOf(passedGates[0]!) < events.indexOf(criticCalls[0]!),
    `${what}: the critic runs after the gate passed`,
  );
  assert.equal(criticCalls[0]!.data.outcome, "APPROVED");
  const approvalsBefore = events.filter(
    (e, at) =>
      e.type === "commit.made" &&
      at < events.findIndex((x) => x.type === "critic.call" && x === criticCalls[0]),
  );
  assert.deepEqual(approvalsBefore, [], `${what}: nothing is committed before the verdict`);

  // The verdict is bound to the nonce the runtime minted.
  const prompt = criticPrompts[0]!.prompt;
  const nonces = [...prompt.matchAll(/VERDICT ([0-9a-f]{8,}): APPROVED/g)].map((m) => m[1]!);
  assert.ok(nonces.length >= 1, `${what}: the critic prompt mints a nonce`);
  const approvals = f.records().filter((r) => /\/approvals\//.test(r.path));
  assert.deepEqual(
    approvals.map((r) => r.path.replace(/^.*\/approvals\//, "")),
    ["phase-1.json"],
    `${what}: one approval record per approved phase`,
  );
  const approval = JSON.parse(approvals[0]!.text) as {
    schema: string;
    phase: number;
    nonceHash: string;
  };
  assert.equal(approval.schema, "specstride.approval/1");
  assert.equal(approval.phase, 1);
  assert.ok(
    nonces.some((nonce) => sha256(nonce) === approval.nonceHash),
    `${what}: sha256(a nonce the prompt minted) is the recorded nonceHash`,
  );

  // THE GATE RUNS IN FULL: every command the plan declares, in every span.
  const gate = gateOf(f);
  assert.ok(gate.declared.length >= 1, `${what}: the plan declares the gate's command`);
  assert.ok(gate.exitCodes.length >= 1, `${what}: the gate result records exist`);
  let spans = 0;
  for (let at = 0; at < events.length; at += 1) {
    if (events[at]!.type !== "verification.started") continue;
    const end = events.findIndex((e, i) => i > at && e.type === "verification.ended");
    assert.ok(end > at, `${what}: every verification span ends`);
    const span = events.slice(at + 1, end);
    const started = [
      ...new Set(span.filter((e) => e.type === "check.started").map((e) => String(e.data.checkId))),
    ].sort();
    const ended = [
      ...new Set(span.filter((e) => e.type === "check.ended").map((e) => String(e.data.checkId))),
    ].sort();
    assert.deepEqual(
      started,
      gate.declared,
      `${what}: span ${String(spans + 1)} starts every declared command`,
    );
    assert.deepEqual(
      ended,
      gate.declared,
      `${what}: span ${String(spans + 1)} ends every declared command`,
    );
    spans += 1;
  }
  assert.equal(spans, passedGates.length + failedGates.length, `${what}: one span per gate`);

  // ONE APPROVAL AND ONE COMMIT PER APPROVED PHASE.
  // Under `parity` the as-is engine makes NO approval commit on this stub
  // suite: the baseline of T033 (`tests/fixtures/155/parity-baseline/tap.parity.json`)
  // holds no `commit.made`; the guard reads the same there.
  const commitsMade = events.filter((e) => e.type === "commit.made").length;
  if (/parity/u.test(what)) {
    assert.equal(commitsMade, 0, `${what}: the as-is engine's record, as its baseline holds`);
    assert.deepEqual(f.commits(), ["init"]);
  } else {
    assert.equal(commitsMade, 1, `${what}: one commit`);
    assert.deepEqual(f.commits(), ["init", "specstride: phase 1 approved — Tap"]);
  }
  assert.equal(
    events.filter((e) => e.type === "phase.ended" && e.data.outcome === "approved").length,
    1,
    `${what}: one approved phase`,
  );

  // THE CRITIC SEES NO DIGEST, NO COUNT AND NO HISTORY.
  for (const [whatPattern, pattern] of NOT_FOR_THE_CRITIC)
    assert.doesNotMatch(prompt, pattern, `${what}: the critic prompt carries ${whatPattern}`);
  const notice = f
    .records()
    .find((r) =>
      /\/features\/001-one\/(?:feedback|set-aside\/phase1)\/phase1\.1\.md$/.test(r.path),
    );
  assert.ok(notice !== undefined, `${what}: attempt 1 wrote its red-gate notice`);
  const failures = notice.text
    .split("\n")
    .map((l) => /not ok \d+ - .*?(?=`?$)/.exec(l)?.[0])
    .filter((l): l is string => l !== undefined);
  assert.ok(failures.length >= 5, `${what}: the notice names the failing TAP tests (F155-FR-006)`);
  for (const quoted of failures)
    assert.ok(
      !prompt.includes(quoted),
      `${what}: the critic prompt quotes the notice line ${quoted}`,
    );

  // No second critic, no panel, in any record (F155-FR-070: not built).
  const criticTypes = [
    ...new Set(events.filter((e) => /^critic\.|^panel\./.test(e.type)).map((e) => e.type)),
  ];
  for (const type of criticTypes)
    assert.ok(
      ["critic.started", "critic.call", "critic.malformed"].includes(type),
      `${what}: no critic-class event ${type}`,
    );
  assert.deepEqual(
    f
      .records()
      .filter((r) => /panel|\/critic[2-9]|majority|vote/i.test(r.path))
      .map((r) => r.path),
    [],
    `${what}: no panel, member or vote record`,
  );
  return gate;
}

test("T201 the patterns of this guard are the patterns of tests/inertness/155/governance.test.ts", () => {
  const source = readText("tests/inertness/155/governance.test.ts");
  for (const [what, pattern] of NOT_FOR_THE_CRITIC) {
    assert.ok(
      source.includes(`["${what}", ${String(pattern).replaceAll("/", "\\/")}]`) ||
        source.includes(`["${what}", /${pattern.source}/${pattern.flags}]`),
      `governance.test.ts holds the pattern "${what}" as this file does`,
    );
  }
  assert.match(source, /const NOT_FOR_THE_CRITIC/u);
  assert.equal(NOT_FOR_THE_CRITIC.length, 11);
});

const TIERS_A_AND_B_ON = Object.fromEntries(TIERS_A_AND_B.map((key) => [key, true]));

/** The four configurations: the control first (its gate is the one the others equal). */
const CONFIGURATIONS = [
  {
    label: "every switch off",
    options: {},
    switches: [] as readonly string[],
    seams: () => ({}),
  },
  {
    label: "every switch of tiers A and B on under trial rulings",
    options: { extraConfig: TIERS_A_AND_B_ON },
    switches: TIERS_A_AND_B,
    seams: (f: Fixture155) => ({ rulingsRoot: allAnsweredRoot(f) }),
  },
  {
    label: "all 13 switches on under trial rulings",
    options: { everySwitchOn: true },
    switches: SWITCH_KEYS_155 as readonly string[],
    seams: (f: Fixture155) => ({ rulingsRoot: allAnsweredRoot(f) }),
  },
  {
    label: "parity with every switch asked on",
    options: { everySwitchOn: true, profile: "parity" as const },
    switches: [] as readonly string[],
    seams: () => ({}),
    environment: { SPECSTRIDE_PROFILE: "parity" },
  },
];

let control: GateRun | undefined;

for (const configuration of CONFIGURATIONS) {
  test(`T201 ${configuration.label}: the critic is the only source of a verdict, the gate runs in full, one approval and one commit`, async () => {
    const f = fixture155("tap", configuration.options);
    try {
      const exit = await f.run(configuration.seams(f) as never);
      assert.equal(exit, 0, "attempt 1's gate fails, attempt 2's passes and is approved");
      // The switches this configuration turns on truly read on; the rest read off.
      const config = rejectionsConfigurationOf({
        home: f.home,
        workdir: f.work,
        environment: "environment" in configuration ? { ...configuration.environment } : {},
        rulingsRoot: (configuration.seams(f) as { rulingsRoot?: string }).rulingsRoot,
      });
      for (const key of SWITCH_KEYS_155) {
        const expected = configuration.switches.includes(key);
        assert.equal(
          config.switches[key as Switch155Key].on,
          expected,
          `${key} reads ${expected ? "on" : "off"}`,
        );
      }
      const gate = assertGovernance(f, configuration.label);
      if (configuration.label === "every switch off") control = gate;
      else {
        assert.ok(control !== undefined, "the control run was taken first");
        // The notice never chooses what the gate runs: same declared commands, same argv, same code.
        // Command ids are per-run hashes; the COUNT of declared commands is the comparable.
        assert.equal(
          gate.declared.length,
          control.declared.length,
          "as many declared commands as the control's",
        );
        assert.deepEqual(
          gate.argvOf,
          control.argvOf,
          "the gate's argv and order equal the control's",
        );
        assert.deepEqual(
          gate.exitCodes,
          control.exitCodes,
          "the gate's exit codes per attempt equal the control's",
        );
        assert.deepEqual(
          gate.rosters,
          control.rosters,
          "the status of every command equals the control's",
        );
      }
    } finally {
      f.restore();
    }
  });
}
