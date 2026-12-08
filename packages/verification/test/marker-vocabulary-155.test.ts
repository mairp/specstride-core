/**
 * T077 of spec 155, US3 — the marker vocabularies of the failure digest
 * (F155-FR-027, -028; CQ-155-05 A).
 *
 * `MARKER_VOCABULARIES` holds `v1` (the three as-is prefixes `FAILED `,
 * `ERROR `, `E   ` — kept as `MARKER_PREFIXES`) and `v2` (`v1` and `not ok `).
 * `renderFailureSummary` takes the vocabulary and defaults to `v1`:
 *
 *  - under `v2`, a `node --test` stream's `not ok ` lines are LISTED under
 *    `Failing assertions / tests:`, at most 40, then `… <n> more`; the
 *    stdout tail is unchanged (the lines still stand there too);
 *  - under `v1` (and by default) the text is the as-is bytes: no marker
 *    section for a `node --test` stream, and a pytest stream gives exactly
 *    the text `MARKER_PREFIXES` gave before.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  MARKERS_HEADING,
  MARKER_PREFIXES,
  MARKER_VOCABULARIES,
  MAX_MARKERS,
  markerLines,
  renderFailureSummary,
} from "../src/summary/failure-summary.ts";

/** A `node --test` record: one failed command, TAP on stdout. */
const TAP_RECORD = {
  commands: [
    {
      commandId: "CMD-eeeeeeeeeeeeeeeeeeee",
      executable: "node",
      args: ["--test"],
      cwd: "/w",
      exitCode: 1,
      passed: false,
      stdout: [
        "TAP version 13",
        "ok 1 - src/tap/gamma.test.ts > gamma holds",
        "not ok 2 - src/tap/alpha.test.ts > alpha adds",
        "not ok 3 - src/tap/beta.test.ts > beta rounds",
        "not ok 4 - vendor/other/outside.test.ts > outside fails",
        "not ok 2 - src/tap/alpha.test.ts > alpha adds",
        "1..4",
      ].join("\n"),
      stderr: "",
    },
  ],
};

/** The section between the argument line and the first tail heading. */
function markerSectionOf(summary: string): string {
  const from = summary.indexOf(MARKERS_HEADING);
  if (from < 0) return "";
  const to = summary.search(/^stdout \(last \d+ lines\):$/mu);
  return summary.slice(from, to < 0 ? undefined : to);
}

test("T077 MARKER_VOCABULARIES: v1 is the three as-is prefixes and MARKER_PREFIXES; v2 is v1 and `not ok `", () => {
  assert.deepEqual(MARKER_PREFIXES, ["FAILED ", "ERROR ", "E   "]);
  assert.equal(MARKER_VOCABULARIES.v1, MARKER_PREFIXES);
  assert.deepEqual(MARKER_VOCABULARIES.v2, ["FAILED ", "ERROR ", "E   ", "not ok "]);
  // v2 begins with v1, in order.
  assert.deepEqual(
    MARKER_VOCABULARIES.v2.slice(0, MARKER_VOCABULARIES.v1.length),
    MARKER_VOCABULARIES.v1,
  );
});

test("T077 v2 lists the `not ok ` lines under the heading, trimmed, in order, with repeats, as printed", () => {
  const summary = renderFailureSummary(TAP_RECORD, undefined, "v2");
  const section = markerSectionOf(summary);
  assert.ok(section !== "", `the marker section exists:\n${summary}`);
  assert.equal(
    section,
    [
      MARKERS_HEADING,
      "",
      "- `not ok 2 - src/tap/alpha.test.ts > alpha adds`",
      "- `not ok 3 - src/tap/beta.test.ts > beta rounds`",
      "- `not ok 4 - vendor/other/outside.test.ts > outside fails`",
      "- `not ok 2 - src/tap/alpha.test.ts > alpha adds`",
      "",
      "",
    ].join("\n"),
  );
  // `markerLines` reads the same lines under the vocabulary.
  assert.deepEqual(markerLines(TAP_RECORD.commands[0]!.stdout, "v2"), [
    "not ok 2 - src/tap/alpha.test.ts > alpha adds",
    "not ok 3 - src/tap/beta.test.ts > beta rounds",
    "not ok 4 - vendor/other/outside.test.ts > outside fails",
    "not ok 2 - src/tap/alpha.test.ts > alpha adds",
  ]);
  // The section stands between the argument line and the stdout tail, whose text is unchanged.
  const argument = summary.indexOf("  (cwd: /w)");
  const tailAt = summary.indexOf("stdout (last 80 lines):");
  assert.ok(
    argument < summary.indexOf(MARKERS_HEADING) && summary.indexOf(MARKERS_HEADING) < tailAt,
  );
  assert.ok(
    summary.includes("```\nTAP version 13\nok 1 - src/tap/gamma.test.ts > gamma holds\nnot ok 2 -"),
  );
});

test("T077 v2 lists at most 40 lines, then `… <n> more`; exactly 40 gives no more line", () => {
  const stdout = Array.from(
    { length: 45 },
    (_, i) => `not ok ${String(i + 1)} - case_${String(i).padStart(2, "0")}`,
  ).join("\n");
  const record = { commands: [{ ...TAP_RECORD.commands[0]!, stdout }] };
  const section = markerSectionOf(renderFailureSummary(record, undefined, "v2"));
  const listed = section.split("\n").filter((line) => line.startsWith("- `not ok"));
  assert.equal(listed.length, MAX_MARKERS);
  assert.ok(section.endsWith(`- … 5 more\n\n`), section);
  assert.equal(listed[0], "- `not ok 1 - case_00`");
  assert.equal(listed[39], "- `not ok 40 - case_39`");
  const forty = markerSectionOf(
    renderFailureSummary(
      {
        commands: [
          { ...TAP_RECORD.commands[0]!, stdout: stdout.split("\n").slice(0, 40).join("\n") },
        ],
      },
      undefined,
      "v2",
    ),
  );
  assert.equal(forty.split("\n").filter((line) => line.startsWith("- `not ok")).length, 40);
  assert.ok(!forty.includes("more"), forty);
});

test("T077 v1 gives the as-is bytes: no marker section for `node --test`, and the default is v1", () => {
  const v1 = renderFailureSummary(TAP_RECORD, undefined, "v1");
  assert.ok(!v1.includes(MARKERS_HEADING), v1);
  assert.deepEqual(markerLines(TAP_RECORD.commands[0]!.stdout), []);
  assert.deepEqual(markerLines(TAP_RECORD.commands[0]!.stdout, "v1"), []);
  assert.equal(renderFailureSummary(TAP_RECORD), v1);
  // The rest of the text — heading, argument line, the tail — is the same under both.
  const v2 = renderFailureSummary(TAP_RECORD, undefined, "v2");
  assert.equal(v2.replace(`${markerSectionOf(v2)}`, ""), v1);
});

test("T077 v2 keeps the v1 prefixes: a pytest stream lists the same lines under v1 and v2", () => {
  const record = {
    commands: [
      {
        ...TAP_RECORD.commands[0]!,
        stdout:
          "E   AssertionError: 1 != 2\nFAILED tests/test_a.py::test_first - KeyError\nok 1 - a line that is no marker\nnotified by mail\n",
      },
    ],
  };
  const v1 = markerSectionOf(renderFailureSummary(record, undefined, "v1"));
  assert.equal(
    v1,
    `${MARKERS_HEADING}\n\n- \`E   AssertionError: 1 != 2\`\n- \`FAILED tests/test_a.py::test_first - KeyError\`\n\n`,
  );
  // `ok ` is no marker and `notified` does not start with `not ok `.
  assert.equal(markerSectionOf(renderFailureSummary(record, undefined, "v2")), v1);
});
