/**
 * T024 (extended by T026 and T027) — the canonical failing-test-id list of a
 * red-gate notice and the key of the frozen-signature stop (F155-FR-035,
 * -037, -017; data-model.md D4; plan.md "Rule-id sets", KY).
 *
 * - `failingTestIdsOf(notice)`: the ids from the marker lines of each
 *   `### <id> — exit <n>` section, sorted, without repeats, as printed; the
 *   exit code per command; a bare notice gives `digestPresent: false`.
 * - `namedFailingTestsOf(notice)` (T026): the marker-section ids, or for a
 *   `v1` notice whose marker section is empty the `not ok` lines of its
 *   stdout tail — checked on a recorded `node --test` notice of feature 153.
 * - `keyOf(digest, marks, rulings)` (T027): each row KY-1, KY-2, KY-3A,
 *   KY-3B, KY-4, the flaky ids by CQ-155-21, and `ruling-open`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { renderFailureSummary } from "../src/summary/failure-summary.ts";
import {
  ABSENT_EXIT_CODE,
  NOTICE_DIGEST_SCHEMA_ID,
  failingTestIdsOf,
  idOfMarkerLine,
  keyOf,
  namedFailingTestsOf,
  type NoticeDigest,
  type NoticeKeyRulings,
} from "../src/summary/failing-test-ids.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const SCHEMA = JSON.parse(
  readFileSync(join(HERE, "../../contracts/schemas/155/notice-digest.schema.json"), "utf8"),
) as {
  required: string[];
  properties: Record<string, { items?: { required: string[]; properties: object } }>;
};
const RECORDED = join(
  HERE,
  "../../cli/test/fixtures/rejections/recorded-153-workspace/features/153-loop-feedback-speed/set-aside",
);

/** The frame of a red-gate notice around a failure summary (F105-FR-006). */
function noticeAround(summary: string): string {
  return [
    "# Phase 3 deterministic verification gate rejected",
    "",
    "The fixed-argv verification gate failed (exit 10).",
    "",
    "## What actually failed",
    "",
    summary,
    "## References",
    "",
    "- Verification evidence: `attempt:3:1:3:verification`",
    "",
  ].join("\n");
}

/** A record with two failed commands and one passed (F105-FR-037's input). */
const RECORD = {
  commands: [
    {
      commandId: "CMD-aaaaaaaaaaaaaaaaaaaa",
      executable: "pytest",
      args: ["-q", "tests/"],
      cwd: "/w",
      exitCode: 1,
      passed: false,
      stdout: [
        "collected 9 items",
        "FAILED tests/test_z.py::test_last - AssertionError: 1 != 2",
        "E   AssertionError: 1 != 2",
        "FAILED tests/test_a.py::test_first - KeyError",
        "FAILED tests/test_z.py::test_last - AssertionError: 1 != 2",
        "3 failed, 6 passed",
      ].join("\n"),
      stderr: "",
    },
    {
      commandId: "CMD-bbbbbbbbbbbbbbbbbbbb",
      executable: "true",
      args: [],
      cwd: "/w",
      exitCode: 0,
      passed: true,
    },
    {
      commandId: "CMD-cccccccccccccccccccc",
      executable: "pytest",
      args: ["tests/test_m.py"],
      cwd: "/w",
      exitCode: 2,
      passed: false,
      stdout: "ERROR tests/test_m.py::test_mid - ImportError\n",
      stderr: "boom\n",
    },
  ],
};

const OPEN: NoticeKeyRulings = { "CQ-155-20": null, "CQ-155-21": null };
const BOTH_A: NoticeKeyRulings = { "CQ-155-20": "A", "CQ-155-21": "A" };
const BOTH_B: NoticeKeyRulings = { "CQ-155-20": "B", "CQ-155-21": "B" };

/** The derived structure holds only the fields of `notice-digest.schema.json`. */
function assertTheSchemaShape(digest: NoticeDigest): void {
  for (const key of SCHEMA.required) assert.ok(key in digest, `required ${key}`);
  for (const key of Object.keys(digest)) assert.ok(key in SCHEMA.properties, `no extra ${key}`);
  const command = SCHEMA.properties.commands!.items!;
  for (const entry of digest.commands) {
    for (const key of command.required) assert.ok(key in entry, `command requires ${key}`);
    for (const key of Object.keys(entry)) assert.ok(key in command.properties, `no extra ${key}`);
    assert.ok(Number.isInteger(entry.exitCode));
    assert.ok(entry.markerLines.length <= 40);
  }
  assert.equal(digest.schema, NOTICE_DIGEST_SCHEMA_ID);
}

test("T024 failingTestIdsOf: ids from the marker lines of each section, sorted, without repeats, as printed", () => {
  const notice = noticeAround(renderFailureSummary(RECORD));
  const digest = failingTestIdsOf(notice);
  assert.equal(digest.digestPresent, true);
  assert.deepEqual(digest.failingTestIds, [
    "tests/test_a.py::test_first",
    "tests/test_m.py::test_mid",
    "tests/test_z.py::test_last",
  ]);
  assert.equal(digest.markerVocabulary, "v1");
  assertTheSchemaShape(digest);
});

test("T024 failingTestIdsOf: the exit code and the marker lines per failed command", () => {
  const digest = failingTestIdsOf(noticeAround(renderFailureSummary(RECORD)));
  assert.deepEqual(
    digest.commands.map((command) => [command.commandId, command.exitCode]),
    [
      ["CMD-aaaaaaaaaaaaaaaaaaaa", 1],
      ["CMD-cccccccccccccccccccc", 2],
    ],
  );
  assert.deepEqual(digest.commands[0]!.argv, ["pytest", "-q", "tests/"]);
  assert.deepEqual(digest.commands[0]!.markerLines, [
    "FAILED tests/test_z.py::test_last - AssertionError: 1 != 2",
    "E   AssertionError: 1 != 2",
    "FAILED tests/test_a.py::test_first - KeyError",
    "FAILED tests/test_z.py::test_last - AssertionError: 1 != 2",
  ]);
  assert.equal(digest.commands[0]!.markerMore, 0);
  assert.equal(digest.commands[0]!.flaky, null);
});

test("T024 failingTestIdsOf: the 40-line cap and `… <n> more`; an absent exit code", () => {
  const stdout = Array.from(
    { length: 45 },
    (_, i) => `FAILED t.py::case_${String(i).padStart(2, "0")}`,
  ).join("\n");
  const notice = noticeAround(
    renderFailureSummary({
      commands: [
        {
          commandId: "CMD-dddddddddddddddddddd",
          executable: "pytest",
          args: [],
          cwd: "/w",
          exitCode: null,
          passed: false,
          stdout,
        },
      ],
    }),
  );
  const digest = failingTestIdsOf(notice);
  assert.equal(digest.commands[0]!.markerLines.length, 40);
  assert.equal(digest.commands[0]!.markerMore, 5);
  // Only the ids the notice prints: the 40 listed, never the 5 it cut.
  assert.equal(digest.failingTestIds.length, 40);
  assert.equal(digest.commands[0]!.exitCode, ABSENT_EXIT_CODE);
  assertTheSchemaShape(digest);
});

test("T024 failingTestIdsOf: a bare notice gives digestPresent false, no command, no id", () => {
  const bare = [
    "# Phase 4 — critic feedback (REJECTED)",
    "",
    "> The verification gate failed in mode `required`, so the critic was not called.",
    "",
    "The following must be addressed before re-writing GATE4-EVIDENCE.md:",
    "",
    "- npm test FAILED",
    "",
  ].join("\n");
  const digest = failingTestIdsOf(bare);
  assert.equal(digest.digestPresent, false);
  assert.deepEqual(digest.commands, []);
  assert.deepEqual(digest.failingTestIds, []);
  assertTheSchemaShape(digest);
  // The recorded bare notice of 153 phase 4 gives the same.
  const recorded = failingTestIdsOf(readFileSync(join(RECORDED, "phase4/phase4.10.md"), "utf8"));
  assert.equal(recorded.digestPresent, false);
});

test("T024 failingTestIdsOf: the same notice gives the same structure on every derivation (F155-SC-003)", () => {
  const notice = noticeAround(renderFailureSummary(RECORD));
  const first = JSON.stringify(failingTestIdsOf(notice));
  for (let i = 0; i < 20; i += 1) assert.equal(JSON.stringify(failingTestIdsOf(notice)), first);
});

test("T024 idOfMarkerLine: FAILED / ERROR give the node id, `not ok <n> - <name>` the name, `E   ` none", () => {
  assert.equal(idOfMarkerLine("FAILED a.py::b - msg - more"), "a.py::b");
  assert.equal(idOfMarkerLine("ERROR a.py::c"), "a.py::c");
  assert.equal(idOfMarkerLine("not ok 45 - CT-152-3 a retry"), "CT-152-3 a retry");
  assert.equal(idOfMarkerLine("  not ok 7 - T164 the retry # TODO later"), "T164 the retry");
  assert.equal(idOfMarkerLine("E   assert 1 == 2"), null);
});

test("T024 a `v2` notice lists `not ok` lines as markers: ids from them, vocabulary v2", () => {
  const summary = [
    "### CMD-eeeeeeeeeeeeeeeeeeee — exit 1",
    "",
    "`node --test`  (cwd: /w)",
    "",
    "Failing assertions / tests:",
    "",
    "- `not ok 9 - b test`",
    "- `not ok 2 - a test`",
    "- `not ok 11 - b test`",
    "",
  ].join("\n");
  const digest = failingTestIdsOf(noticeAround(summary));
  assert.equal(digest.markerVocabulary, "v2");
  assert.deepEqual(digest.failingTestIds, ["a test", "b test"]);
  // The caller's vocabulary stands where it is given.
  assert.equal(
    failingTestIdsOf(noticeAround(summary), { markerVocabulary: "v1" }).markerVocabulary,
    "v1",
  );
});

test("T026 namedFailingTestsOf: a v1 `node --test` notice — the `not ok` lines of its stdout tail (L-5)", () => {
  // Recorded notice 23.20 of feature 153 (grounding ledger M3): no marker
  // section; six CT-153-61 cases and CT-141-104 in the tail.
  const notice = readFileSync(join(RECORDED, "phase23/phase23.20.md"), "utf8");
  const digest = failingTestIdsOf(notice);
  assert.equal(digest.digestPresent, true);
  assert.equal(digest.markerVocabulary, "v1");
  assert.deepEqual(digest.failingTestIds, [], "v1: `not ok` is not a marker prefix");
  assert.deepEqual(
    digest.commands.map((command) => command.exitCode),
    [1],
  );
  const named = namedFailingTestsOf(notice);
  assert.equal(named.source, "stdout-tail");
  assert.equal(named.ids.length, 7);
  assert.ok(
    named.ids.includes(
      "CT-141-104: the product offers nothing for the oracle alone in this repository",
    ),
  );
  assert.equal(named.ids.filter((id) => id.startsWith("CT-153-61")).length, 6);
  assert.deepEqual([...named.ids], [...named.ids].sort(), "sorted");
});

test("T026 namedFailingTestsOf: the marker-section ids where there are any; none for a bare notice", () => {
  const named = namedFailingTestsOf(noticeAround(renderFailureSummary(RECORD)));
  assert.equal(named.source, "marker-section");
  assert.deepEqual(
    named.ids,
    failingTestIdsOf(noticeAround(renderFailureSummary(RECORD))).failingTestIds,
  );
  assert.deepEqual(namedFailingTestsOf("# Phase 1\n\n- npm test FAILED\n"), {
    source: "none",
    ids: [],
  });
});

test("T027 keyOf KY-1: the ids neither baseline nor (CQ-155-21 A) flaky, with the exit codes", () => {
  const digest = failingTestIdsOf(noticeAround(renderFailureSummary(RECORD)));
  const key = keyOf(digest, { "tests/test_m.py::test_mid": ["baseline"] }, BOTH_A);
  assert.equal(key.ruleId, "KY-1");
  assert.ok(key.key !== null);
  if (key.key !== null && key.ruleId === "KY-1") {
    assert.deepEqual(key.ids, ["tests/test_a.py::test_first", "tests/test_z.py::test_last"]);
    assert.deepEqual(key.exitCodes, [1, 2]);
  }
  // Flaky under A is left out; under B it stays in the key.
  const marks = { "tests/test_a.py::test_first": ["flaky"] } as const;
  const a = keyOf(digest, marks, BOTH_A);
  const b = keyOf(digest, marks, BOTH_B);
  assert.equal(a.ruleId, "KY-1");
  assert.equal(b.ruleId, "KY-1");
  if (a.key !== null && a.ruleId === "KY-1")
    assert.equal(a.ids.includes("tests/test_a.py::test_first"), false);
  if (b.key !== null && b.ruleId === "KY-1")
    assert.equal(b.ids.includes("tests/test_a.py::test_first"), true);
  assert.notEqual(a.key, b.key);
});

test("T027 keyOf KY-2: a digest with no failing id — the empty list with the exit codes; equal lists and codes are equal keys", () => {
  const notice = readFileSync(join(RECORDED, "phase23/phase23.20.md"), "utf8");
  const key = keyOf(failingTestIdsOf(notice), {}, OPEN);
  assert.equal(key.ruleId, "KY-2");
  if (key.key !== null && key.ruleId === "KY-2") {
    assert.deepEqual(key.ids, []);
    assert.deepEqual(key.exitCodes, [1]);
  }
  // Another v1 digest with exit 1 and no marker: the same key (F155-FR-037 read literally).
  const other = readFileSync(join(RECORDED, "phase25/phase25.3.md"), "utf8");
  assert.equal(keyOf(failingTestIdsOf(other), {}, OPEN).key, key.key);
});

test("T027 keyOf KY-3A / KY-3B: a bare notice — its bytes' content hash under CQ-155-20 A, no key under B", () => {
  const bare = readFileSync(join(RECORDED, "phase4/phase4.10.md"), "utf8");
  const digest = failingTestIdsOf(bare);
  const a = keyOf(digest, {}, BOTH_A, bare);
  assert.equal(a.ruleId, "KY-3A");
  assert.match(String(a.key), /^bytes:/);
  // The same bytes, the same key; other bytes, another key.
  assert.equal(keyOf(digest, {}, BOTH_A, bare).key, a.key);
  assert.notEqual(keyOf(digest, {}, BOTH_A, `${bare} `).key, a.key);
  const b = keyOf(digest, {}, BOTH_B, bare);
  assert.deepEqual(b, { key: null, ruleId: "KY-3B", reason: "no-key" });
});

test("T027 keyOf KY-4: every failing id marked baseline — no key (a baseline failure never freezes)", () => {
  const digest = failingTestIdsOf(noticeAround(renderFailureSummary(RECORD)));
  const marks = Object.fromEntries(digest.failingTestIds.map((id) => [id, ["baseline"] as const]));
  assert.deepEqual(keyOf(digest, marks, BOTH_A), { key: null, ruleId: "KY-4", reason: "no-key" });
});

test("T027 keyOf with a ruling null: { key: null, reason: 'ruling-open' }", () => {
  const bare = readFileSync(join(RECORDED, "phase4/phase4.10.md"), "utf8");
  // CQ-155-20 open: a bare notice has no key yet.
  assert.deepEqual(keyOf(failingTestIdsOf(bare), {}, OPEN, bare), {
    key: null,
    ruleId: null,
    reason: "ruling-open",
  });
  // CQ-155-21 open: a digest with a flaky-marked id has no key yet.
  const digest = failingTestIdsOf(noticeAround(renderFailureSummary(RECORD)));
  assert.deepEqual(
    keyOf(
      digest,
      { "tests/test_a.py::test_first": ["flaky"] },
      { "CQ-155-20": "A", "CQ-155-21": null },
    ),
    { key: null, ruleId: null, reason: "ruling-open" },
  );
  // A digest that needs neither ruling is keyed with both open.
  assert.equal(keyOf(digest, {}, OPEN).ruleId, "KY-1");
});

test("T082 on a v2 notice failingTestIdsOf returns the TAP titles as printed, vocabulary v2", () => {
  // The digest of the engine's notice under `loop.digest.markerNotOk` (spec 155, T081):
  // `renderFailureSummary` under `v2` on the TAP stream of FX-155-TAP's fake `node --test`.
  const stdout = [
    "TAP version 13",
    "ok 1 - src/tap/gamma.test.ts > gamma holds",
    "not ok 2 - src/tap/alpha.test.ts > alpha adds",
    "not ok 3 - src/tap/beta.test.ts > beta rounds",
    "not ok 4 - vendor/other/outside.test.ts > outside fails",
    "ok 5 - src/tap/delta.test.ts > delta holds",
    "not ok 6 - src/tap/base.test.ts > fails on the base tree",
    "not ok 7 - src/tap/flaky.test.ts > fails in a batch, passes alone",
    "1..7",
  ].join("\n");
  const record = {
    commands: [
      {
        commandId: "CMD-9d2c0152f0971da2df7e",
        executable: "npm",
        args: ["run", "test"],
        cwd: "/w",
        exitCode: 1,
        passed: false,
        stdout,
        stderr: "",
      },
    ],
  };
  // The same notice bytes under the default renderer and under v2: the ids differ only by the vocabulary.
  const v1 = failingTestIdsOf(noticeAround(renderFailureSummary(record)));
  const v2Notice = noticeAround(renderFailureSummary(record, undefined, "v2"));
  const v2 = failingTestIdsOf(v2Notice);
  assert.equal(v1.markerVocabulary, "v1");
  assert.deepEqual(v1.failingTestIds, [], "v1: the names stand in the tail only");
  assert.equal(v2.markerVocabulary, "v2", "inferred from the `not ok ` marker lines");
  // The TAP titles, as printed (after `not ok <n> - `), sorted, without repeats.
  assert.deepEqual(v2.failingTestIds, [
    "src/tap/alpha.test.ts > alpha adds",
    "src/tap/base.test.ts > fails on the base tree",
    "src/tap/beta.test.ts > beta rounds",
    "src/tap/flaky.test.ts > fails in a batch, passes alone",
    "vendor/other/outside.test.ts > outside fails",
  ]);
  assert.equal(v2.digestPresent, true);
  assert.deepEqual(v2.commands[0]!.markerLines, [
    "not ok 2 - src/tap/alpha.test.ts > alpha adds",
    "not ok 3 - src/tap/beta.test.ts > beta rounds",
    "not ok 4 - vendor/other/outside.test.ts > outside fails",
    "not ok 6 - src/tap/base.test.ts > fails on the base tree",
    "not ok 7 - src/tap/flaky.test.ts > fails in a batch, passes alone",
  ]);
  assert.equal(v2.commands[0]!.markerMore, 0);
  assert.deepEqual(
    v2.commands.map((command) => command.exitCode),
    [1],
  );
  assertTheSchemaShape(v2);
  // Under v2 the named tests come from the marker section, never the tail.
  assert.deepEqual(namedFailingTestsOf(v2Notice), {
    source: "marker-section",
    ids: v2.failingTestIds,
  });
  // More than 40 failing TAP lines: the 40 printed titles, never the cut ones.
  const many = Array.from(
    { length: 50 },
    (_, i) => `not ok ${String(i + 1)} - t.test.ts > case ${String(i).padStart(2, "0")}`,
  ).join("\n");
  const cut = failingTestIdsOf(
    noticeAround(
      renderFailureSummary(
        { commands: [{ ...record.commands[0]!, stdout: many }] },
        undefined,
        "v2",
      ),
    ),
  );
  assert.equal(cut.markerVocabulary, "v2");
  assert.equal(cut.failingTestIds.length, 40);
  assert.equal(cut.commands[0]!.markerMore, 10);
  assert.ok(!cut.failingTestIds.includes("t.test.ts > case 49"));
});
