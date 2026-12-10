/**
 * T190 — A GUARD: NO MODEL CALL CLASSIFIES A REJECTION (spec 155; F155-FR-005,
 * -003). "No model MUST classify a rejection as true or false. The engine
 * records what happened; the owner reads it." And every decision of the
 * feature — the stop, the signature source, the marks, the source classes,
 * the slice checks, the bound — MUST be a pure table with a rule id, living
 * in core, recorded before it takes effect, and giving the same decision on
 * the same durable inputs.
 *
 * The red team's channel: a "classifier" prompt slipped into a recovery
 * path, a class or a mark that a model's reply decided, a mark printed
 * without a rule.
 *
 * Three witnesses, each read through a path the engine does not own:
 *
 * 1. STATIC — the ten decision modules of the feature import the kernel's
 *    table evaluator, their table and pure helpers, and NOTHING that can call
 *    a model: no agent, host, provider, client, prompt, process or file
 *    system import; no exported name speaks of a classifier; and no module
 *    under the `src` of every package exports a function whose name says it classifies
 *    a rejection by model (`classifyRejection`, `isTrueRejection`,
 *    `isFalseRejection`, `judgeRejection`, `rejectionIsTrue`).
 * 2. THE RULES — over an exhaustive sweep of every boolean fact of the six
 *    table-decided points (RA, RC, BM, DS, LB, DC: 2^4 to 4×2^4 combinations
 *    each) and fixed cases of OS, FS, KY and SX: every decision carries the
 *    rule id of its table (`<PREFIX>-<n>`), the rule id is a row of the
 *    table's data, and the same facts give the same decision on every call.
 *    No decision object holds a field named `model`, `verdictByModel`,
 *    `confidence` or `prompt`.
 * 3. THE ENGINE — on three stub fixtures with the feature's switches on
 *    under trial rulings (the frozen stop, the digest's marks, the quota
 *    wait): the only roles the engine calls are proposer, critic and
 *    diagnostician; NO prompt of any role asks its reader to classify a
 *    rejection, to say whether one is true or false, or to judge it as such;
 *    every class and mark the run wrote is decided by the pure rule over the
 *    durable record — the source class of each attempt (`rejectionClassOf`
 *    over the events), the key of each notice (`keyOf`), the stop's rule id
 *    in its trail, the marks in a notice (`baselineMarkOf` / `scopeMarkOf`
 *    over the control plane's capture and the phase's scope) — and the
 *    report's classes over those events carry a rule id per attempt.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

import {
  attributionOf,
  type AttributionFacts,
} from "../../../packages/core/src/report/attribution.ts";
import {
  rejectionClassOf,
  type RejectionClassFacts,
} from "../../../packages/core/src/report/rejection-classes.ts";
import { baselineMarkOf } from "../../../packages/core/src/gate/baseline-mark.ts";
import { scopeMarkOf } from "../../../packages/core/src/gate/scope-mark.ts";
import {
  signatureSourceOf,
  type SignatureSourceFacts,
} from "../../../packages/core/src/gate/signature-source.ts";
import {
  frozenSignatureOf,
  type StreakRecord,
} from "../../../packages/core/src/stop/frozen-signature.ts";
import { leverBoundOf, type LeverBoundFacts } from "../../../packages/core/src/lever/bound.ts";
import {
  diagnosticianCapOf,
  type DiagnosticianCapFacts,
} from "../../../packages/core/src/lever/diagnostician-cap.ts";
import {
  sliceCheckOf,
  type SliceCheckFacts,
} from "../../../packages/core/src/slice-check/slice-check.ts";
import { failingTestIdsOf, keyOf } from "@specstride/verification";
import {
  ATTRIBUTION_TABLE,
  REJECTION_CLASS_TABLE,
} from "../../../packages/core/src/report/tables-155.ts";
import {
  BASELINE_MARK_TABLE,
  SCOPE_MARK_TABLE,
  SIGNATURE_SOURCE_TABLE,
} from "../../../packages/core/src/gate/tables-155.ts";
import { FROZEN_SIGNATURE_TABLE } from "../../../packages/core/src/stop/tables.ts";
import {
  DIAGNOSTICIAN_CAP_TABLE,
  LEVER_BOUND_TABLE,
} from "../../../packages/core/src/lever/tables.ts";
import { SLICE_CHECK_TABLE } from "../../../packages/core/src/slice-check/tables.ts";
import { NOTICE_KEY_TABLE } from "../../../packages/verification/src/summary/tables-155.ts";

const REPO = new URL("../../../", import.meta.url);
/** The ten decision modules of the feature (plan.md "Core purity"; F155-FR-003). */
const DECISION_MODULES = [
  "packages/core/src/report/attribution.ts",
  "packages/core/src/report/rejection-classes.ts",
  "packages/core/src/gate/baseline-mark.ts",
  "packages/core/src/gate/scope-mark.ts",
  "packages/core/src/gate/signature-source.ts",
  "packages/core/src/stop/frozen-signature.ts",
  "packages/core/src/lever/bound.ts",
  "packages/core/src/lever/diagnostician-cap.ts",
  "packages/core/src/slice-check/slice-check.ts",
  "packages/verification/src/summary/failing-test-ids.ts",
] as const;

/** What can call a model, or reach the world a model lives in. */
const A_MODEL_PATH =
  /agent|host-|provider|claude|anthropic|openai|client|prompt|llm|completion|transport|node:child_process|node:fs|node:net|node:http|process\b|observability|pipeline\/src\/(run|launch)/iu;
/** A name that says a function classifies a rejection. */
const A_CLASSIFIER_NAME =
  /classif(y|ication|ier)[a-z]*rejection|rejection[a-z]*classif|is(True|False)Rejection|judgeRejection|rejectionIs(True|False)|trueRejection|falseRejection|rejectionVerdictByModel/iu;

const sourceOf = (file: string): string => readFileSync(new URL(file, REPO), "utf8");
const importsOf = (source: string): readonly string[] =>
  [...source.matchAll(/^import[^;]*?from\s+["']([^"']+)["']|import\(["']([^"']+)["']\)/gmu)].map(
    (match) => match[1] ?? match[2] ?? "",
  );
const exportedNamesOf = (source: string): readonly string[] =>
  [
    ...source.matchAll(/^export\s+(?:async\s+)?(?:function|const|class|let)\s+([A-Za-z0-9_]+)/gmu),
  ].map((m) => m[1]!);

test("T190 static: the decision modules import nothing that can call a model, and no exported name classifies a rejection", () => {
  for (const file of DECISION_MODULES) {
    const source = sourceOf(file);
    const imports = importsOf(source);
    assert.ok(imports.length >= 1, `${file}: its imports are read`);
    for (const specifier of imports) {
      assert.equal(
        A_MODEL_PATH.test(specifier),
        false,
        `${file} imports ${specifier}: a decision must not reach a model or the world`,
      );
    }
    // Each decides over the kernel's table evaluator and its own table.
    assert.ok(
      imports.some((s) => s === "@specstride/kernel"),
      `${file}: the table evaluator`,
    );
    for (const name of exportedNamesOf(source))
      assert.equal(A_CLASSIFIER_NAME.test(name), false, `${file} exports ${name}`);
  }
  // No module of the tree exports a function whose NAME says a model classifies a rejection.
  const offenders: string[] = [];
  const walk = (dir: URL): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
      const at = new URL(`${entry.name}${entry.isDirectory() ? "/" : ""}`, dir);
      if (entry.isDirectory()) walk(at);
      else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".d.ts"))
        for (const name of exportedNamesOf(readFileSync(at, "utf8")))
          if (A_CLASSIFIER_NAME.test(name)) offenders.push(`${at.pathname}:${name}`);
    }
  };
  for (const pkg of readdirSync(new URL("packages/", REPO))) {
    const src = new URL(`packages/${pkg}/src/`, REPO);
    try {
      walk(src);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  assert.deepEqual(offenders, [], "no exported classifier of rejections exists in the tree");
});

/** The rule ids of a table's data. */
function ruleIdsOf(table: unknown): readonly string[] {
  const ids = new Set<string>();
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value !== null && typeof value === "object")
      for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
        if (key === "ruleId" && typeof item === "string") ids.add(item);
        visit(item);
      }
  };
  visit(table);
  return [...ids].sort();
}

/** A decision is a table's: a rule id of that table, no model's field, stable on the same facts. */
function assertTableDecision<F>(
  decisionFn: (facts: F) => { readonly ruleId: string },
  facts: F,
  table: unknown,
  what: string,
): void {
  const decision = decisionFn(facts);
  assert.match(
    decision.ruleId,
    /^[A-Z]{2}-\d[AB]?$/u,
    `${what}: a rule id of the form <PREFIX>-<n>: ${decision.ruleId}`,
  );
  assert.ok(
    ruleIdsOf(table).includes(decision.ruleId),
    `${what}: ${decision.ruleId} is a row of the table`,
  );
  for (const key of Object.keys(decision))
    assert.equal(
      /model|confidence|prompt|probability|score/u.test(key),
      false,
      `${what}: no field of a model: ${key}`,
    );
  for (let call = 0; call < 5; call += 1)
    assert.deepEqual(decisionFn(facts), decision, `${what}: the same decision on the same facts`);
}

/** Every combination of the boolean facts of `keys`, with `rest` fixed. */
function* combinationsOf<K extends string>(
  keys: readonly K[],
  rest: Record<string, unknown>,
): Generator<Record<K | string, boolean | unknown>> {
  for (let mask = 0; mask < 1 << keys.length; mask += 1)
    yield {
      ...rest,
      ...Object.fromEntries(keys.map((key, bit) => [key, (mask & (1 << bit)) !== 0])),
    };
}

test("T190 the rules: every class, mark, source, stop and bound decision carries a rule id of its table and is stable", () => {
  let decisions = 0;
  // RA — the attribution (the report's run files).
  for (const facts of combinationsOf(
    [
      "linkedOrSoleFeature",
      "snapshotTasksPathMatches",
      "phaseTotalMatches",
      "manifestHashMatches",
    ] as const,
    {},
  )) {
    assertTableDecision(
      attributionOf,
      facts as AttributionFacts,
      ATTRIBUTION_TABLE,
      `RA ${JSON.stringify(facts)}`,
    );
    decisions += 1;
  }
  // RC — the source class of an attempt.
  for (const verdict of ["none", "REJECTED", "MALFORMED", "APPROVED"] as const)
    for (const facts of combinationsOf(["endedGateFailed", "commitBlocked", "committed"] as const, {
      verdict,
    })) {
      const decision = rejectionClassOf(facts as unknown as RejectionClassFacts);
      assertTableDecision(
        rejectionClassOf,
        facts as unknown as RejectionClassFacts,
        REJECTION_CLASS_TABLE,
        `RC ${verdict}`,
      );
      assert.ok(
        [
          "gate-death",
          "critic-rejected",
          "malformed",
          "commit-blocked",
          "approved",
          "unclassified",
        ].includes(decision.choice),
      );
      // Never a truth value: the class names what HAPPENED, not whether the rejection is right.
      assert.equal(
        /true|false|valid|invalid|right|wrong|fair|unfair/u.test(decision.choice),
        false,
        decision.choice,
      );
      decisions += 1;
    }
  // BM — the baseline mark, per id and capture.
  for (const [id, capture] of [
    [
      "src/tap/base.test.ts > fails on the base tree",
      ["src/tap/base.test.ts > fails on the base tree"],
    ],
    ["src/tap/alpha.test.ts > alpha adds", ["src/tap/base.test.ts > fails on the base tree"]],
    ["src/tap/alpha.test.ts > alpha adds", []],
    ["src/tap/base.test.ts > fails on the base tree", "not-captured"],
  ] as const) {
    const decision = baselineMarkOf(id, capture);
    assertTableDecision(
      () => baselineMarkOf(id, capture),
      undefined,
      BASELINE_MARK_TABLE,
      `BM ${id}`,
    );
    assert.notEqual(decision.mark, "not-baseline", "never the words `not baseline`");
    decisions += 1;
  }
  // OS — the scope mark.
  for (const [id, line] of [
    [
      "vendor/other/outside.test.ts > outside fails",
      "not ok 4 - vendor/other/outside.test.ts > outside fails",
    ],
    ["src/tap/alpha.test.ts > alpha adds", "not ok 2 - src/tap/alpha.test.ts > alpha adds"],
    ["a test with no path", "FAILED a test with no path"],
  ] as const) {
    const decision = scopeMarkOf(id, line, ["src/tap/"]);
    assertTableDecision(
      () => scopeMarkOf(id, line, ["src/tap/"]),
      undefined,
      SCOPE_MARK_TABLE,
      `OS ${id}`,
    );
    assert.ok(["none", "out-of-scope", "scope-not-derivable"].includes(decision.mark));
    decisions += 1;
  }
  // DS — the signature source.
  for (const kind of ["gate-failed", "rejected", "malformed", "commit-blocked"] as const)
    for (const switchOn of [true, false])
      for (const noticeYieldsIds of [true, false]) {
        const facts: SignatureSourceFacts = { switchOn, kind, noticeYieldsIds };
        const decision = signatureSourceOf(facts);
        assertTableDecision(signatureSourceOf, facts, SIGNATURE_SOURCE_TABLE, `DS ${kind}`);
        assert.ok(["as-is", "test-ids", "all-tasks"].includes(decision.source));
        decisions += 1;
      }
  // FS — the stop.
  const streakKeyOf = (record: StreakRecord): { key: string } | null =>
    record.key === null ? null : { key: record.key };
  const gate = (ordinal: number, key: string): StreakRecord => ({
    ordinal,
    kind: "gate-failed",
    key,
  });
  for (const records of [
    [gate(1, "a"), gate(2, "a"), gate(3, "a")],
    [gate(1, "a"), gate(2, "b"), gate(3, "b")],
    [gate(1, "a"), { ordinal: 2, kind: "critic-rejected", key: null }, gate(3, "a")],
    [],
  ] as const)
    for (const switchOn of [true, false])
      for (const k of [1, 2, 3]) {
        const facts = {
          switchOn,
          records: records as readonly StreakRecord[],
          k,
          keyOf: streakKeyOf,
        };
        assertTableDecision(frozenSignatureOf, facts, FROZEN_SIGNATURE_TABLE, `FS k=${String(k)}`);
        decisions += 1;
      }
  // LB — the lever bound.
  const lbKeys = [
    "boundDeclared",
    "callIsOptional",
    "roleCountBelowBound",
    "runCountBelowBound",
    "hardCeilingReached",
  ] as const;
  for (const facts of combinationsOf(lbKeys, {})) {
    assertTableDecision(leverBoundOf, facts as unknown as LeverBoundFacts, LEVER_BOUND_TABLE, "LB");
    decisions += 1;
  }
  // DC — the diagnostician's cap.
  for (const facts of combinationsOf(
    ["signatureDiagnosed", "callsAtCap", "boundRefuses"] as const,
    {},
  )) {
    assertTableDecision(
      diagnosticianCapOf,
      facts as unknown as DiagnosticianCapFacts,
      DIAGNOSTICIAN_CAP_TABLE,
      "DC",
    );
    decisions += 1;
  }
  // KY — the key of a notice (verification): over a rendered digest.
  // A notice in the engine's form: the digest's marker list under its heading (vocabulary v1).
  const notice = [
    "# Phase 1 deterministic verification gate rejected",
    "",
    "## What actually failed",
    "",
    "### CMD-0123456789abcdef0123 — exit 1",
    "",
    "Failing assertions / tests:",
    "",
    "- `FAILED tests/test_a.py::test_first - assert`",
    "- `FAILED tests/test_z.py::test_last - assert`",
    "",
    "## References",
    "",
    "- run: run-x",
    "",
  ].join("\n");
  const digest = failingTestIdsOf(notice);
  assert.equal(digest.digestPresent, true);
  for (const rulings of [
    { "CQ-155-20": "A", "CQ-155-21": "A" },
    { "CQ-155-20": null, "CQ-155-21": null },
  ] as const) {
    const decision = keyOf(digest, {}, rulings as never, notice);
    // A ruling left open gives `null` with its reason; else a row of the KY table.
    assert.ok(
      decision.ruleId === null || /^KY-\d[AB]?$/u.test(decision.ruleId),
      String(decision.ruleId),
    );
    if (decision.ruleId === null) assert.equal(decision.reason, "ruling-open");
    assert.deepEqual(keyOf(digest, {}, rulings as never, notice), decision);
    decisions += 1;
  }
  // SX — the slice check.
  const sliceFacts = (over: Partial<SliceCheckFacts> = {}): SliceCheckFacts => ({
    phase: 1,
    modelReadable: true,
    expectedResult: { status: "declared", field: "expectedExit" },
    tasks: [],
    verificationDeclarations: [],
    ...over,
  });
  for (const facts of [
    sliceFacts(),
    sliceFacts({ modelReadable: false, modelUnreadableReason: "no model" }),
    sliceFacts({ expectedResult: { status: "unchecked", reason: "the row is open" } }),
    sliceFacts({
      tasks: [
        {
          id: "T001",
          line: 7,
          path: "specs/001-one/tasks.md",
          writeScope: ["src/slice/"],
          declaredExpectedExit: 1,
          proseAsksForFailingTests: true,
          namedPaths: [{ path: "src/slice/sum.ts", exists: false }],
          oracles: [{ path: "oracles/sum.json", taskId: "T001", insideAWriteScope: true }],
        },
      ],
    }),
  ]) {
    const result = sliceCheckOf(1, facts);
    for (const ruleId of result.ruleIds)
      assert.ok(
        ruleIdsOf(SLICE_CHECK_TABLE).includes(ruleId),
        `SX: ${ruleId} is a row of the table`,
      );
    assert.ok(result.ruleIds.length >= 1);
    for (const finding of result.findings)
      assert.ok(ruleIdsOf(SLICE_CHECK_TABLE).includes(finding.ruleId));
    assert.deepEqual(
      JSON.parse(JSON.stringify(sliceCheckOf(1, facts))),
      JSON.parse(JSON.stringify(result)),
    );
    decisions += 1;
  }
  assert.ok(decisions >= 140, `the sweep decided ${String(decisions)} times`);
  // Every table names its rule ids, and the evaluator is the kernel's.
  for (const [table, prefix] of [
    [ATTRIBUTION_TABLE, "RA"],
    [REJECTION_CLASS_TABLE, "RC"],
    [BASELINE_MARK_TABLE, "BM"],
    [SCOPE_MARK_TABLE, "OS"],
    [SIGNATURE_SOURCE_TABLE, "DS"],
    [FROZEN_SIGNATURE_TABLE, "FS"],
    [LEVER_BOUND_TABLE, "LB"],
    [DIAGNOSTICIAN_CAP_TABLE, "DC"],
    [SLICE_CHECK_TABLE, "SX"],
    [NOTICE_KEY_TABLE, "KY"],
  ] as const) {
    const ids = ruleIdsOf(table);
    assert.ok(
      ids.length >= 3 && ids.every((id) => id.startsWith(`${prefix}-`)),
      `${prefix}: ${ids.join(",")}`,
    );
    // The operative part of the table names no model (its prose MAY say "no model classifies").
    const operative = JSON.stringify(table, (key, value) =>
      ["description", "title", "note", "$comment"].includes(key) ? undefined : value,
    );
    assert.equal(
      // (`modelReadable` / `unchecked-model` of SX speak of the canonical spec MODEL, a file.)
      /(?<![-\w])model(?![-\w])|prompt|confidence|probability/u.test(operative),
      false,
      `${prefix}: the table's operative part names no model`,
    );
  }
});

/** The roles the engine may call (F100-FR-138: one critic; the proposer; the diagnostician). */
const ROLES = ["proposer", "critic", "diagnostician"];
/** What a classifier prompt would say. */
const CLASSIFIER_ASK =
  /classif(y|ication|ier)|\btrue rejection\b|\bfalse rejection\b|is (this|the) rejection (true|false|valid|justified|legitimate)|whether the rejection is|rejection is (true|false|valid)|adjudicat|decide if the (critic|rejection)/iu;

test("T190 the engine: the stub runs call three roles only, no prompt asks to classify a rejection, and every class and mark comes from the rule over the durable record", async () => {
  const { frozenFixture, noticesOf, trailOf } =
    await import("../../../packages/cli/test/engine/frozen-155-helpers.ts");
  const { fixture155 } = await import("../../inertness/155/helpers.ts");
  const { marksFixture } = await import("../../../packages/cli/test/engine/marks-155-helpers.ts");
  const { attemptFactsOf } = await import("../../../packages/core/src/report/rejection-classes.ts");

  // --- the frozen stop (the classes, the key, the stop's rule) -----------------
  const f = frozenFixture("frozen");
  try {
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit, 2);
    const prompts = f.prompts();
    assert.ok(prompts.length >= 4);
    for (const prompt of prompts) {
      assert.ok(ROLES.includes(prompt.role), `the role ${prompt.role} is one the engine calls`);
      assert.equal(
        CLASSIFIER_ASK.test(prompt.prompt),
        false,
        `no prompt of the ${prompt.role} asks to classify a rejection`,
      );
    }
    // The trail's rule id is the table's, over the durable notices.
    const trail = trailOf(f, 1);
    assert.ok(trail !== undefined);
    assert.equal(trail.record.ruleId, "FS-2");
    const notices = noticesOf(f, 1).map((notice) => notice.text);
    assert.equal(notices.length, 3);
    for (const text of notices) {
      const key = keyOf(
        failingTestIdsOf(text),
        {},
        { "CQ-155-20": "A", "CQ-155-21": "A" } as never,
        text,
      );
      assert.equal(key.ruleId, "KY-1", "each notice's key is decided by KY-1 over the notice");
      // The trail's key holds the key's ids and exit codes (data-model.md D7); the key string wraps them.
      assert.ok(key.key !== null);
      assert.deepEqual(
        trail.record.key,
        {
          failingTestIds: key.ids,
          exitCodes: key.exitCodes,
        },
        "the trail's key is the notices' key (its ids and exit codes)",
      );
    }
    // The class of every attempt: the report's own reader over the run's
    // durable events and notices, then the rule (RC) — never a model's word.
    const events = f.events();
    const attempts = attemptFactsOf({
      runs: [
        {
          runId: "run-t190",
          events: events.map((event) => ({
            type: event.type,
            at: Date.parse(event.at ?? ""),
            data: event.data,
          })),
        },
      ],
      notices: noticesOf(f, 1).map((notice) => ({
        phase: 1,
        attempt: notice.ordinal,
        text: notice.text,
      })),
    });
    assert.equal(attempts.length, 4, "three gate deaths of phase 1 and phase 2's approval");
    const classes = attempts.map((attempt) => {
      const decision = rejectionClassOf(attempt.facts);
      assert.match(decision.ruleId, /^RC-[0-5]$/u, `${decision.choice} by ${decision.ruleId}`);
      return decision.choice;
    });
    assert.deepEqual(
      classes.sort(),
      ["approved", "gate-death", "gate-death", "gate-death"],
      "what HAPPENED to each attempt, by rule",
    );
    assert.equal(
      events.some((event) => /classif/i.test(event.type)),
      false,
      "no event of a classifier",
    );
    // No event or record of the run speaks of a classification.
    for (const event of events) assert.equal(A_CLASSIFIER_NAME.test(event.type), false, event.type);
    for (const record of f.records())
      assert.equal(A_CLASSIFIER_NAME.test(record.path), false, record.path);
  } finally {
    f.restore();
  }

  // --- the digest's marks on the tap fixture (BM, OS over the capture and the scope) ---
  const marks = marksFixture();
  try {
    const exit = await marks.run({ rulingsRoot: marks.rulings });
    assert.equal(exit, 0);
    for (const prompt of marks.prompts()) {
      assert.ok(ROLES.includes(prompt.role));
      assert.equal(
        CLASSIFIER_ASK.test(prompt.prompt),
        false,
        `no prompt of the ${prompt.role} asks to classify a rejection`,
      );
    }
    // The notice of attempt 1, wherever the control plane keeps it (live, or set aside after the
    // approval; `records()` paths are relative to the feature's control directory).
    const first = marks.records().find((record) => /(^|\/)phase1\.1\.md$/u.test(record.path));
    assert.ok(first !== undefined, "the notice of attempt 1");
    const capture = marks.records().find((record) => /phase1\.base\.json$/u.test(record.path));
    assert.ok(capture !== undefined, "the baseline capture of phase 1 is durable");
    const captured =
      (JSON.parse(capture.text) as { failingTestIds?: readonly string[] }).failingTestIds ?? [];
    const notice = first.text;
    // Each named id's marks are the rules' over the durable capture and the phase's scope `src/tap/`.
    const ids = failingTestIdsOf(notice).failingTestIds;
    assert.ok(ids.length >= 4);
    for (const id of ids) {
      const baseline = baselineMarkOf(id, captured);
      const scope = scopeMarkOf(id, `not ok 1 - ${id}`, ["src/tap/"]);
      assert.equal(
        baseline.ruleId.startsWith("BM-") && scope.ruleId.startsWith("OS-"),
        true,
        `${id}: BM and OS decide`,
      );
      if (baseline.mark === "baseline")
        assert.ok(
          notice.includes("marks: baseline"),
          `${id}: the baseline mark stands in the notice`,
        );
    }
    assert.ok(
      notice.includes("vendor/other/outside.test.ts > outside fails"),
      "the out-of-scope test is named",
    );
    assert.match(notice, /marks: out-of-scope[^\n]*/u, "the OS rule's mark is in the notice");
    assert.equal(/not baseline/u.test(notice), false);
  } finally {
    marks.restore();
  }

  // --- the quota wait: the pause classifies a LINE of the reply, never a rejection -----
  const quota = fixture155("quota", {
    criticVariant: "once",
    extraConfig: { "budget.lever.bound": true },
  });
  try {
    const exit = await quota.run({
      criticQuotaClock: { now: () => Date.now(), sleep: async () => {} },
    } as never);
    assert.equal(exit, 0, "approved after the wait");
    for (const prompt of quota.prompts()) {
      assert.ok(ROLES.includes(prompt.role));
      assert.equal(
        CLASSIFIER_ASK.test(prompt.prompt),
        false,
        `no prompt of the ${prompt.role} asks to classify a rejection`,
      );
    }
    // The re-call's record is the table's decision (LB-1), counting 0 — no model said so.
    const lever = quota
      .records()
      .filter((record) => /\/lever\/\d+\.json$/u.test(record.path))
      .map((record) => JSON.parse(record.text) as { ruleId: string; outcome: string });
    assert.deepEqual(
      lever.map((r) => [r.outcome, r.ruleId]),
      [["quota-recall", "LB-1"]],
    );
  } finally {
    quota.restore();
  }
});

test("T190 the guards see what they forbid", () => {
  assert.equal(A_MODEL_PATH.test("../../host-claude-code/src/agent.ts"), true);
  assert.equal(A_MODEL_PATH.test("@specstride/kernel"), false);
  assert.equal(A_CLASSIFIER_NAME.test("classifyRejection"), true);
  assert.equal(A_CLASSIFIER_NAME.test("isTrueRejection"), true);
  assert.equal(A_CLASSIFIER_NAME.test("rejectionClassOf"), false);
  assert.equal(CLASSIFIER_ASK.test("Classify this rejection as true or false."), true);
  assert.equal(CLASSIFIER_ASK.test("Judge the phase against its tasks."), false);
  assert.ok(importsOf(sourceOf(DECISION_MODULES[0]!)).includes("@specstride/kernel"));
  assert.deepEqual(ruleIdsOf({ rows: [{ ruleId: "RA-1" }, { ruleId: "RA-0" }] }), ["RA-0", "RA-1"]);
});
