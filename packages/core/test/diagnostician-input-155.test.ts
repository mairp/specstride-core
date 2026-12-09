/**
 * T095 — THE DIAGNOSTICIAN'S REDUCED INPUT (spec 155, US3; F155-FR-030,
 * F155-FR-075): `reducedForTheDiagnostician(notice, failingTestIdsOf)`.
 *
 * Under answer A of CQ-155-04 the diagnostician receives the digest of a
 * red-gate notice reduced to its failing test ids and exit codes: one
 * `### <id> — exit <n>` heading per failed command, the failing ids of that
 * command one per line under it; no marker line, no argument line, no tail,
 * no stream text, no mark and no count.
 *
 * `@specstride/core` may not import the verification package (package graph),
 * so the digest reader is handed in: `test/fixtures/digest-reader-155.ts`
 * here, the real `failingTestIdsOf` in the engine (T097, T098) and in the cli
 * tests (T099 to T101).
 */
import assert from "node:assert/strict";
import test from "node:test";

import { STUB_READER } from "./fixtures/digest-reader-155.ts";
import {
  ABSENT_EXIT_CODE,
  REDUCED_INPUT_ABSENT_EXIT,
  reducedForTheDiagnostician,
} from "../src/recovery/diagnostician-input.ts";

/** A notice of two failed commands, in the form the engine writes them. */
const NOTICE = [
  "# Attempt 1 — REJECTED",
  "",
  "The verification gate failed.",
  "",
  "### CMD-aaaaaaaaaaaaaaaaaaaa — exit 1",
  "`node --test src/tap`  (cwd: /w)",
  "Failing assertions / tests:",
  "- `FAILED src/tap/alpha.test.ts > alpha adds`",
  "- `FAILED src/tap/beta.test.ts > beta rounds`",
  "- `not ok 1 - src/tap/flaky.test.ts > fails in a batch, passes alone`",
  "marks: baseline src/tap/beta.test.ts > beta rounds",
  "flaky: [1, 0]",
  "",
  "#### stdout (last 80 lines)",
  "```",
  "STREAM TEXT stdout that must not reach the diagnostician",
  "```",
  "#### stderr (last 40 lines)",
  "```",
  "STREAM TEXT stderr",
  "```",
  "",
  "### CMD-bbbbbbbbbbbbbbbbbbbb — exit None",
  "`npm test`  (cwd: /w)",
  "Failing assertions / tests:",
  "- `FAILED gamma`",
  "- `… 60 more`",
  "",
  "## References",
  "- path: .specstride/features/001-one/gates/GATE1-FEEDBACK.md",
  "",
].join("\n");

test("T095 the reduced input is `### <id> — exit <n>` and the failing ids, one per line", () => {
  const reduced = reducedForTheDiagnostician(NOTICE, STUB_READER);
  assert.notEqual(reduced, null, "a notice with a digest is reduced");
  assert.equal(
    reduced,
    [
      "### CMD-aaaaaaaaaaaaaaaaaaaa — exit 1",
      "src/tap/alpha.test.ts > alpha adds",
      "src/tap/beta.test.ts > beta rounds",
      "src/tap/flaky.test.ts > fails in a batch, passes alone",
      "",
      "### CMD-bbbbbbbbbbbbbbbbbbbb — exit None",
      "gamma",
    ].join("\n"),
  );
});

test("T095 the reduced input holds no marker line, tail or stream text", () => {
  const reduced = reducedForTheDiagnostician(NOTICE, STUB_READER) ?? "";
  for (const [what, pattern] of [
    ["a marker line of the list", /^- `/mu],
    ["a marker prefix", /^FAILED |^ERROR |^not ok /mu],
    ["the markers heading", /Failing assertions \/ tests:/u],
    ["an argument line", /^`node --test/mu],
    ["a tail heading", /stdout \(last|stderr \(last/u],
    ["a fence", /```/u],
    ["stream text", /STREAM TEXT/u],
    ["a TAP stream line", /^not ok /mu],
    ["a mark", /^marks: /mu],
    ["a count", /more/u],
    ["a reference", /References|GATE1-FEEDBACK/u],
    ["the rejection heading", /REJECTED/u],
  ] as const) {
    assert.equal(pattern.test(reduced), false, `the reduced input holds no ${what}`);
  }
  // Every line is a command heading or an id.
  for (const line of reduced.split("\n")) {
    assert.ok(
      /^### \S+ — exit (\d+|None)$/u.test(line) || !/^(FAILED |ERROR |not ok |E {3})/u.test(line),
      `every line is a heading or an id: ${JSON.stringify(line)}`,
    );
  }
});

test("T095 a notice without a digest is not reduced (null): nothing is invented", () => {
  const bare = ["# Attempt 1 — REJECTED", "", "The verification gate failed.", ""].join("\n");
  assert.equal(reducedForTheDiagnostician(bare, STUB_READER), null);
  assert.equal(reducedForTheDiagnostician("", STUB_READER), null);
});

test("T095 a command with no failing id keeps its heading and exit code only", () => {
  const placeholder = ["### CMD-cccccccccccccccccccc — exit 3", "`npm test`  (cwd: /w)"].join("\n");
  assert.equal(
    reducedForTheDiagnostician(placeholder, STUB_READER),
    "### CMD-cccccccccccccccccccc — exit 3",
  );
});

test("T095 the absent exit code is spelled as the notice spells it", () => {
  assert.equal(ABSENT_EXIT_CODE, -1);
  assert.equal(REDUCED_INPUT_ABSENT_EXIT, "None");
});
