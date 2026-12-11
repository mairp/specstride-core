/**
 * T147 of spec 155, US6 — the digest in the handoff (F155-FR-053).
 *
 * `buildHandoff` with a digest holds, beside the feedback pointer, the marker
 * lines and the failing ids of the newest red-gate notice, cut to the
 * handoff's existing cap (`carry.handoffMaxBytes`): the marker lines stand
 * first, then the ids; when the cap bites the cut takes the marker lines
 * first, then the ids, and the pointer is always kept.
 *
 * Without a digest nothing changes: the file is byte for byte today's.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { Ajv2020 } from "ajv/dist/2020.js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  carryTheDigest,
  writeHandoff,
  HANDOFF_DIGEST_DATA_NAME,
  HANDOFF_DIGEST_HEADING,
  MAX_BYTES_DEFAULT,
  buildHandoff,
  renderHandoff,
  type HandoffDigest,
  type HandoffInput,
} from "../../src/carry/handoff.ts";

const NO_COUNTS = {
  passIndex: 0,
  yieldIndex: 0,
  errorCount: 0,
  capCount: 0,
  noProgressCount: 0,
  shortPassCount: 0,
  rejectCount: 0,
  phaseAttemptOrdinal: 0,
  malformedStreak: 0,
};

const DIGEST: HandoffDigest = {
  markerLines: [
    "FAILED src/tap/alpha.test.ts > alpha adds",
    "not ok 2 - src/tap/alpha.test.ts > alpha adds",
    "FAILED src/tap/beta.test.ts > beta rounds",
  ],
  failingIds: ["src/tap/alpha.test.ts > alpha adds", "src/tap/beta.test.ts > beta rounds"],
};

const INPUT: HandoffInput = {
  phase: 1,
  phaseAttempt: 2,
  counters: NO_COUNTS,
  records: [],
  plan: [{ id: "T001", title: "make alpha add" }],
  feedbackPointers: ["attempt:1:1:1:feedback"],
  treeFingerprint: "a".repeat(64),
};

function digestSectionOf(text: string): string {
  const from = text.indexOf(HANDOFF_DIGEST_HEADING);
  assert.ok(from >= 0, `the file holds the digest section:\n${text}`);
  return text.slice(from);
}

test("T147: a digest stands beside the pointer — marker lines first, then the ids, as data", () => {
  const record = buildHandoff({ ...INPUT, digest: DIGEST });
  const rendered = renderHandoff(record);
  const text = rendered.text;
  assert.equal(rendered.truncated, false, "a small handoff is not cut");
  assert.ok(text.includes("- attempt:1:1:1:feedback"), "the pointer is kept");
  const section = digestSectionOf(text);
  assert.ok(section.includes(`<data name="${HANDOFF_DIGEST_DATA_NAME}">`));
  const markers = section.indexOf("marker lines:");
  const ids = section.indexOf("failing test ids:");
  assert.ok(markers >= 0 && ids > markers, "marker lines first, then the ids");
  for (const line of DIGEST.markerLines) assert.ok(section.includes(`- ${line}`), line);
  for (const id of DIGEST.failingIds) assert.ok(section.includes(`- ${id}`), id);
  // Beside the pointer: the section follows the pointers and nothing stands between.
  const pointers = text.indexOf("## Feedback files");
  assert.ok(pointers >= 0 && pointers < text.indexOf(HANDOFF_DIGEST_HEADING));
  assert.equal(text.split("\n").filter((l) => l === HANDOFF_DIGEST_HEADING).length, 1);
});

test("T147: a digest never reaches the record as a field — the record stays what `handoff.schema.json` models", () => {
  const schema = JSON.parse(
    readFileSync(
      join(
        dirname(fileURLToPath(import.meta.url)),
        "../../../contracts/schemas/handoff.schema.json",
      ),
      "utf8",
    ),
  ) as Record<string, unknown>;
  const validate = new Ajv2020({ strict: false }).compile(schema);
  assert.equal(
    validate(JSON.parse(JSON.stringify(buildHandoff({ ...INPUT, digest: DIGEST })))),
    true,
  );
});

test("T147: under the cap the cut takes the marker lines first, then the ids; the pointer is always kept", () => {
  // A digest whose marker lines alone overflow the 6 KB cap.
  const long = "FAILED src/tap/very/long/path/".padEnd(180, "x");
  const markerLines = Array.from({ length: 60 }, (_, i) => `${long} #${String(i)}`);
  const record = buildHandoff({ ...INPUT, digest: { markerLines, failingIds: DIGEST.failingIds } });
  const rendered = renderHandoff(record, MAX_BYTES_DEFAULT);
  assert.equal(rendered.truncated, true);
  assert.ok(rendered.bytes <= MAX_BYTES_DEFAULT, `${String(rendered.bytes)} <= cap`);
  assert.ok(rendered.text.endsWith("[cut at carry.handoffMaxBytes]\n"));
  // The cut took marker lines from their end; the ids stay whole, so does the pointer.
  const section = digestSectionOf(rendered.text);
  assert.ok(section.includes(`- ${markerLines[0]!}`), "the first marker line stays");
  assert.ok(!section.includes(`- ${markerLines[59]!}`), "the last marker line is cut");
  assert.ok(section.includes("- (digest cut at carry.handoffMaxBytes)"));
  for (const id of DIGEST.failingIds) assert.ok(section.includes(`- ${id}`), `id kept: ${id}`);
  assert.ok(rendered.text.includes("- attempt:1:1:1:feedback"), "the pointer is kept");

  // Tighter: the ids go too once the marker lines are gone.
  const manyIds = Array.from(
    { length: 80 },
    (_, i) => `src/tap/file${String(i)}.test.ts > case ${String(i)}`,
  );
  const tight = renderHandoff(
    buildHandoff({ ...INPUT, digest: { markerLines: [], failingIds: manyIds } }),
    1400,
  );
  assert.equal(tight.truncated, true);
  assert.ok(tight.bytes <= 1400);
  assert.ok(tight.text.includes("- (digest cut at carry.handoffMaxBytes)"));
  assert.ok(tight.text.includes(`- ${manyIds[0]!}`) && !tight.text.includes(`- ${manyIds[79]!}`));
  assert.ok(tight.text.includes("- attempt:1:1:1:feedback"), "the pointer is kept");
});

test("T147: a cap too small for any digest keeps the pointer and the head, and says it was cut", () => {
  const record = buildHandoff({ ...INPUT, digest: DIGEST });
  const tiny = renderHandoff(record, 600);
  assert.equal(tiny.truncated, true);
  assert.ok(tiny.bytes <= 600, `${String(tiny.bytes)} <= 600`);
  assert.ok(tiny.text.endsWith("[cut at carry.handoffMaxBytes]\n"));
  assert.ok(tiny.text.startsWith("# Handoff\nphase: 1\n"), "the head is kept");
  assert.ok(
    tiny.text.includes("## Feedback files\n- attempt:1:1:1:feedback"),
    "the pointer is kept",
  );
  assert.ok(!tiny.text.includes(HANDOFF_DIGEST_HEADING), "no digest fits: the section is left out");
});

test("T147: without a digest the file is today's, byte for byte", () => {
  const today = renderHandoff(buildHandoff(INPUT));
  assert.ok(!today.text.includes(HANDOFF_DIGEST_HEADING));
  assert.equal(today.truncated, false);
  assert.ok(!today.text.includes("<data"));
  // An empty digest adds nothing either.
  const empty = renderHandoff(
    buildHandoff({ ...INPUT, digest: { markerLines: [], failingIds: [] } }),
  );
  assert.equal(empty.text, today.text);
});

test("T147: the written file carries the digest after the record was stamped, and nothing was appended", () => {
  const writes: { path: string; text: string }[] = [];
  const result = writeHandoff({
    path: "features/001-one/handoff.md",
    record: buildHandoff({ ...INPUT, digest: DIGEST }),
    atomicWrite: (path, contents) => {
      writes.push({ path, text: String(contents) });
    },
  });
  assert.equal(writes.length, 1, "one write of a whole new file");
  assert.ok(writes[0]!.text.includes(HANDOFF_DIGEST_HEADING), "the file holds the digest");
  assert.ok(result.rendered.text.includes("- attempt:1:1:1:feedback"));
  assert.equal(result.record.truncated, false);
  assert.equal(JSON.stringify(result.record).includes("markerLines"), false);
  assert.deepEqual(
    carryTheDigest({ ...result.record }, DIGEST) === undefined ? "lost" : "carried",
    "carried",
  );
});
