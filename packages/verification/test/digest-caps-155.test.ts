/**
 * T071 of spec 155, US3 — a GUARD TEST that the caps of the digest hold
 * (F155-FR-026), on `renderFailureSummary` of
 * `packages/verification/src/summary/failure-summary.ts`: at most 40 marker
 * lines, then `… <n> more`; the last 80 lines of stdout and the last 40 of
 * stderr; and NO byte cap — a long line survives whole. The caps are
 * F153-FR-016's and do not move.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_TAIL_ERR_LINES,
  DEFAULT_TAIL_LINES,
  MARKERS_HEADING,
  MAX_MARKERS,
  renderFailureSummary,
} from "../src/summary/failure-summary.ts";

const lines = (count: number, text: (n: number) => string): string =>
  Array.from({ length: count }, (_, i) => text(i + 1)).join("\n");

const command = (over: Record<string, unknown>): Record<string, unknown> => ({
  commandId: "cmd-1",
  executable: "node",
  args: ["--test"],
  cwd: "/w",
  exitCode: 1,
  stdout: "",
  stderr: "",
  passed: false,
  ...over,
});

/** The body of a fenced stream block of the summary. */
function streamBody(text: string, stream: "stdout" | "stderr", count: number): string {
  const heading = `${stream} (last ${count} lines):\n\n\`\`\`\n`;
  const start = text.indexOf(heading);
  assert.ok(start >= 0, `the ${stream} heading of ${count} lines: ${text}`);
  const from = start + heading.length;
  const end = text.indexOf("\n```", from);
  return text.slice(from, end);
}

test("T071 at most 40 marker lines, then `… <n> more`", () => {
  const stdout = lines(100, (n) => `FAILED test/${n}.ts::case`);
  const text = renderFailureSummary({ commands: [command({ stdout })] });
  const listed = text.split("\n").filter((line) => line.startsWith("- `FAILED "));
  assert.equal(MAX_MARKERS, 40);
  assert.equal(listed.length, MAX_MARKERS, `exactly the cap is listed: ${listed.length}`);
  assert.ok(text.includes(MARKERS_HEADING), "the heading stands");
  assert.ok(text.includes(`- … ${100 - MAX_MARKERS} more`), `the rest is counted: ${text}`);
  // (the stdout tail quotes every line, so the MARKER LIST is what is read here)
  assert.ok(
    listed.some((line) => line.includes("FAILED test/40.ts")),
    "the 40th marker is listed",
  );
  assert.ok(
    !listed.some((line) => line.includes("FAILED test/41.ts")),
    `the 41st marker is not listed: ${listed[39]}`,
  );
  // Exactly the cap: no `more` line.
  const exact = renderFailureSummary({
    commands: [command({ stdout: lines(40, (n) => `FAILED t/${n}`) })],
  });
  assert.ok(!exact.includes(" more"), `no count line at exactly the cap: ${exact}`);
});

test("T071 the last 80 lines of stdout and the last 40 of stderr", () => {
  const text = renderFailureSummary({
    commands: [
      command({
        stdout: lines(200, (n) => `out ${n}`),
        stderr: lines(100, (n) => `err ${n}`),
      }),
    ],
  });
  assert.equal(DEFAULT_TAIL_LINES, 80);
  assert.equal(DEFAULT_TAIL_ERR_LINES, 40);
  const out = streamBody(text, "stdout", DEFAULT_TAIL_LINES).split("\n");
  const err = streamBody(text, "stderr", DEFAULT_TAIL_ERR_LINES).split("\n");
  assert.equal(out.length, 80, `80 lines of stdout: ${out.length}`);
  assert.equal(out[0], "out 121", "the tail starts at the 80th line from the end");
  assert.equal(out[79], "out 200", "the tail ends at the last line");
  assert.equal(err.length, 40, `40 lines of stderr: ${err.length}`);
  assert.equal(err[0], "err 61");
  assert.equal(err[39], "err 100");
  assert.ok(!text.includes("out 120\n"), "an older stdout line is gone");
  assert.ok(!text.includes("err 60\n"), "an older stderr line is gone");
});

test("T071 no byte cap: a long line and a long digest survive whole", () => {
  const longLine = `FAILED ${"x".repeat(500_000)}`;
  const manyMarkers = lines(MAX_MARKERS, (n) => `ERROR m/${n} ${"y".repeat(10_000)}`);
  const text = renderFailureSummary({
    commands: [
      command({
        stdout: `${manyMarkers}\n${longLine}`,
        stderr: `E   ${"z".repeat(200_000)}`,
      }),
    ],
  });
  assert.ok(text.includes(longLine), "a marker line of 500 kB is not cut");
  assert.ok(text.includes(`E   ${"z".repeat(200_000)}`), "a stderr line of 200 kB is not cut");
  assert.ok(text.includes(`ERROR m/40 ${"y".repeat(10_000)}`), "the 40th marker is whole");
  // The text is longer than any byte cap a summary could be said to have.
  assert.ok(Buffer.byteLength(text, "utf8") > 1_000_000, "over a megabyte, uncapped");
});
