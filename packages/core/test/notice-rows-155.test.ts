/**
 * T048 — the test of `noticeRowsOf(notices)` and `frozenRunsOf(notices)` (spec 155,
 * F155-FR-015, -016).
 *
 * - `noticeRowsOf`: per notice its size in bytes (UTF-8) and in lines, and whether
 *   it carried a digest. The counts per phase, per run and over the attributed run files
 *   are: notices, red-gate notices, red-gate notices under 400 bytes, red-gate notices
 *   with a digest.
 * - `frozenRunsOf`: per phase, the longest run of consecutive attempts whose rejected
 *   notices have equal keys, with its first and last ordinal, labelled `count`. A
 *   digest-bearing notice is keyed by its failing-test ids and exit codes (through
 *   `failingTestIdsOf`). A bare notice is keyed by its bytes. A gap in the ordinals
 *   ends a run.
 *
 * `@specstride/core` may not import the verification package (package graph), so the
 * digest reader is handed in. This test hands in a small reader of the same shape.
 * The real reader is wired by the cli, and `packages/cli/test/inspect/report-rows-155.test.ts`
 * tests it on the recorded workspace.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { NOTICE_SIZE_LIMIT_BYTES, frozenRunsOf, noticeRowsOf } from "../src/report/notice-rows.ts";
import { STUB_READER } from "./fixtures/digest-reader-155.ts";

const BARE = (phase: number): string =>
  `# Phase ${phase} — critic feedback (REJECTED)\n\n> The verification gate failed in mode \`required\`, so the critic was not called.\n\nThe following must be addressed before re-writing GATE${phase}-EVIDENCE.md:\n\n- npm test FAILED\n`;
const CRITIC = (phase: number, unmet: string): string =>
  `# Phase ${phase} — critic feedback (REJECTED)\n\n${unmet}: UNMET\n`;
const DIGEST = (phase: number, names: readonly string[], exit = 1): string =>
  [
    `# Phase ${phase} deterministic verification gate rejected`,
    "",
    "## What actually failed",
    "",
    `### CMD-1 — exit ${exit}`,
    "",
    "`npm run test`  (cwd: /repo)",
    "",
    "stdout (last 80 lines):",
    "",
    "```",
    "packages/cli: 88 files, exit 1",
    ...names.map((name, index) => `  not ok ${index + 1} - ${name}`),
    "```",
    "",
    "## References",
    "",
  ].join("\n");

test("T048 noticeRowsOf: bytes, lines and digest present per notice", () => {
  const bare = BARE(4);
  // A digest-bearing notice of the record is ~2 KB (M6): over the 400-byte limit.
  const digest = DIGEST(
    23,
    Array.from({ length: 8 }, (_, i) => `CT-153-61: FX-${i}/scenario — under the parity profile`),
  );
  assert.ok(Buffer.byteLength(digest, "utf8") >= 400);
  const unicode = CRITIC(12, "T162 — é");
  const report = noticeRowsOf(
    [
      { phase: 4, attempt: 1, text: bare, run: "run-a" },
      { phase: 23, attempt: 20, text: digest, run: "run-b" },
      { phase: 12, attempt: 1, text: unicode, run: "run-a" },
    ],
    STUB_READER,
  );
  assert.deepEqual(
    report.rows.map((row) => [row.phase, row.attempt, row.kind, row.digestPresent]),
    [
      [4, 1, "gate-failed", false],
      [12, 1, "critic-rejected", false],
      [23, 20, "gate-failed", true],
    ],
    "sorted by phase, then ordinal",
  );
  const byPhase = new Map(report.rows.map((row) => [row.phase, row]));
  // Bytes are UTF-8 bytes, not UTF-16 code units: "—" is 3 bytes and "é" 2.
  assert.equal(byPhase.get(4)!.bytes, Buffer.byteLength(bare, "utf8"));
  assert.equal(byPhase.get(12)!.bytes, Buffer.byteLength(unicode, "utf8"));
  assert.notEqual(byPhase.get(12)!.bytes, unicode.length);
  // Lines: the bare notice of the record is 7 lines.
  assert.equal(byPhase.get(4)!.lines, 7);
  assert.equal(byPhase.get(23)!.lines, digest.split("\n").length - 1);
  // An unterminated last line still counts.
  assert.equal(
    noticeRowsOf([{ phase: 1, attempt: 1, text: "a\nb" }], STUB_READER).rows[0]!.lines,
    2,
  );

  assert.deepEqual(report.total, {
    notices: 3,
    redGate: 2,
    redGateUnderLimit: 1,
    redGateWithDigest: 1,
  });
  assert.equal(NOTICE_SIZE_LIMIT_BYTES, 400);
  assert.deepEqual(
    report.perPhase.map((row) => [row.phase, row.counts.notices, row.counts.redGate]),
    [
      [4, 1, 1],
      [12, 1, 0],
      [23, 1, 1],
    ],
  );
  assert.deepEqual(
    report.perRun.map((row) => [row.run, row.counts.notices]),
    [
      ["run-a", 2],
      ["run-b", 1],
    ],
  );
});

test("T048 frozenRunsOf: the longest run of equal bare notices per phase, compared by bytes", () => {
  // Phase 4: 5 identical bare notices, then a different one: run 1..5.
  // Phase 12: 3 identical bare notices, a critic notice at 4, then 4 identical bare
  // again (5..8): the critic notice CUTS the run, so the longest is 4 (5..8), not 7.
  const notices = [
    ...[1, 2, 3, 4, 5].map((attempt) => ({ phase: 4, attempt, text: BARE(4) })),
    { phase: 4, attempt: 6, text: `${BARE(4)}- other FAILED\n` },
    ...[1, 2, 3].map((attempt) => ({ phase: 12, attempt, text: BARE(12) })),
    { phase: 12, attempt: 4, text: CRITIC(12, "T162") },
    ...[5, 6, 7, 8].map((attempt) => ({ phase: 12, attempt, text: BARE(12) })),
    { phase: 7, attempt: 1, text: CRITIC(7, "T1") },
  ];
  const runs = frozenRunsOf(notices, STUB_READER);
  assert.deepEqual(
    runs.map((run) => [run.phase, run.length, run.firstOrdinal, run.lastOrdinal, run.label]),
    [
      [4, 5, 1, 5, "count"],
      [7, 1, 1, 1, "count"],
      [12, 4, 5, 8, "count"],
    ],
  );
  assert.ok(runs.every((run) => run.keyKind === "bytes"));
  // One byte of difference is a different key.
  const tiny = frozenRunsOf(
    [
      { phase: 1, attempt: 1, text: BARE(1) },
      { phase: 1, attempt: 2, text: `${BARE(1)} ` },
    ],
    STUB_READER,
  );
  assert.equal(tiny[0]!.length, 1);
});

test("T048 frozenRunsOf: digest-bearing notices are keyed by failing-test ids and exit codes", () => {
  // Same failing tests in a different order and with other stream text: same key.
  const a = DIGEST(25, ["CT-1 a", "CT-2 b"]);
  const b = DIGEST(25, ["CT-2 b", "CT-1 a"]).replace(
    "packages/cli: 88 files",
    "packages/cli: 89 files",
  );
  const c = DIGEST(25, ["CT-2 b", "CT-1 a"], 2);
  const d = DIGEST(25, ["CT-3 c"]);
  const runs = frozenRunsOf(
    [
      { phase: 25, attempt: 1, text: a },
      { phase: 25, attempt: 2, text: b },
      { phase: 25, attempt: 3, text: c }, // another exit code: another key
      { phase: 25, attempt: 4, text: d },
    ],
    STUB_READER,
  );
  assert.deepEqual(
    runs.map((run) => [run.phase, run.length, run.firstOrdinal, run.lastOrdinal, run.keyKind]),
    [[25, 2, 1, 2, "ids"]],
  );
});

test("T048 frozenRunsOf: a gap in the ordinals ends a run; the earliest of equal runs is kept", () => {
  const runs = frozenRunsOf(
    [
      { phase: 3, attempt: 1, text: BARE(3) },
      { phase: 3, attempt: 2, text: BARE(3) },
      // attempt 3 has no notice (an approval or an unrecorded attempt): not consecutive
      { phase: 3, attempt: 4, text: BARE(3) },
      { phase: 3, attempt: 5, text: BARE(3) },
    ],
    STUB_READER,
  );
  assert.deepEqual(
    runs.map((run) => [run.length, run.firstOrdinal, run.lastOrdinal]),
    [[2, 1, 2]],
  );
});

test("T048 the rows are pure: the same notices give the same rows, in any input order", () => {
  const notices = [
    { phase: 2, attempt: 2, text: BARE(2) },
    { phase: 2, attempt: 1, text: BARE(2) },
    { phase: 1, attempt: 1, text: DIGEST(1, ["x"]) },
  ];
  const first = [noticeRowsOf(notices, STUB_READER), frozenRunsOf(notices, STUB_READER)];
  const reversed = [...notices].reverse();
  assert.deepEqual(
    [noticeRowsOf(reversed, STUB_READER), frozenRunsOf(reversed, STUB_READER)],
    first,
  );
});
