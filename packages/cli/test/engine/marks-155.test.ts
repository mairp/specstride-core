/**
 * T092 — THE MARKS IN THE NOTICE on FX-155-TAP (spec 155, US3; F155-FR-032,
 * -033; data-model.md D4's text form), driven in-process through `runFeature`
 * on `tests/fixtures/155/tap/` with `loop.digest.marks` and
 * `loop.digest.markerNotOk` on, and read from the engine's own control plane.
 *
 * The switch `loop.digest.marks` refuses `on` while CQ-155-26 is open, so the
 * harness hands the engine a copy of the ruling record with the row answered
 * A (once per base) through the `rulingsRoot` seam — the shipped record is
 * never touched.
 *
 *  - the marks ON: attempt 1's red-gate notice holds
 *    `marks: baseline <ids>` naming the base-tree failure
 *    (`fails on the base tree`), `marks: out-of-scope <id>` naming the test
 *    outside the phase's write scope `src/tap/` and no other, each after the
 *    marker lines and before the tails, outside every fence; the capture
 *    record stands on the control plane; the words "not baseline" never do;
 *  - where NO capture exists (the capture is made to fail), the notice holds
 *    `baseline: not captured` once, no `marks: baseline` line, and the
 *    out-of-scope mark still stands (OS reads no capture).
 *
 * No model is called (stub agents).
 */
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { Ajv2020 } from "ajv/dist/2020.js";
import schema from "@specstride/contracts/schemas/155/baseline-capture.schema.json" with { type: "json" };
import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { NOTICE_PATH, baselineOf } from "../../../../tests/inertness/155/baseline.ts";
import { marksFixture } from "./marks-155-helpers.ts";

/** The failing set of `fake-tap.mjs`, as TAP titles. */
const OUTSIDE = "vendor/other/outside.test.ts > outside fails";
const BASE = "src/tap/base.test.ts > fails on the base tree";
const IN_SCOPE = ["src/tap/alpha.test.ts > alpha adds", "src/tap/beta.test.ts > beta rounds"];
const FLAKY = "src/tap/flaky.test.ts > fails in a batch, passes alone";
const validate = new Ajv2020({ allErrors: true, validateFormats: false }).compile(schema);

/** The red-gate notice of phase 1's attempt 1, from the control plane. */
function firstNoticeOf(f: ReturnType<typeof fixture155>): string {
  const notice = f
    .records()
    .find((record) => NOTICE_PATH.test(record.path) && /phase1\.1\.md$/u.test(record.path));
  assert.ok(notice !== undefined, "attempt 1's red-gate notice exists");
  return notice.text;
}

/** The digest of a notice: from the first command heading to `## References`. */
function digestOf(notice: string): string {
  const from = notice.indexOf("### CMD-");
  const to = notice.indexOf("## References");
  assert.ok(from > 0 && to > from, `the notice holds its digest:\n${notice}`);
  return notice.slice(from, to);
}

/** The lines of a text that stand outside every fence. */
function outsideFences(text: string): readonly string[] {
  const out: string[] = [];
  let fenced = false;
  for (const line of text.split("\n")) {
    if (line.startsWith("```")) fenced = !fenced;
    else if (!fenced) out.push(line);
  }
  return out;
}

test("T092 marks ON: the notice marks the base-tree failure `baseline` and the outside test out of scope", async () => {
  const f = marksFixture();
  try {
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit, baselineOf("tap", "default").exit, "the run ends as its baseline");
    const notice = firstNoticeOf(f);
    const digest = digestOf(notice);
    const lines = outsideFences(digest);

    // The capture record stands on the control plane and validates.
    const record = f.records().find((r) => /verification\/phase1\.base\.json$/u.test(r.path));
    assert.ok(
      record !== undefined,
      `the capture record exists: ${f
        .records()
        .map((r) => r.path)
        .join(", ")}`,
    );
    assert.equal(validate(JSON.parse(record.text)), true);
    assert.ok(
      JSON.parse(record.text).commands.some((c: { failingTestIds: readonly string[] }) =>
        c.failingTestIds.includes(BASE),
      ),
    );

    // The baseline mark names the base-tree failure.
    const baselineLines = lines.filter((line) => line.startsWith("marks: baseline "));
    assert.equal(baselineLines.length, 1, digest);
    assert.ok(baselineLines[0]!.includes(BASE), baselineLines[0]);
    // The out-of-scope mark names the outside test, and no other.
    const outOfScopeLines = lines.filter((line) => line.startsWith("marks: out-of-scope "));
    assert.equal(outOfScopeLines.length, 1, digest);
    assert.equal(outOfScopeLines[0], `marks: out-of-scope ${OUTSIDE}`);
    // In-scope tests are never marked out of scope; no scope is underivable here.
    for (const id of IN_SCOPE) assert.ok(!outOfScopeLines[0]!.includes(id));
    assert.ok(!lines.some((line) => line.startsWith("marks: scope not derivable")), digest);
    // The notice says nothing of a capture it holds, and never "not baseline".
    assert.ok(!notice.includes("baseline: not captured"));
    assert.ok(!/not\s+baseline/iu.test(notice));

    // Where the marks stand: after the command's marker lines, before its
    // tails — on the notice's own lines, outside every fence.
    const markers = lines.findIndex((line) => line === "Failing assertions / tests:");
    const lastMarker = lines
      .map((line, i) => (line.startsWith("- `") ? i : -1))
      .filter((i) => i >= 0)
      .pop()!;
    const baselineAt = lines.indexOf(baselineLines[0]!);
    const outAt = lines.indexOf(outOfScopeLines[0]!);
    assert.ok(markers > 0 && lastMarker > markers, "the marker list stands");
    assert.ok(baselineAt > lastMarker, "the baseline mark follows the marker lines");
    assert.ok(outAt > baselineAt, "the out-of-scope mark follows the baseline mark");
    assert.ok(
      lines.slice(outAt + 1).some((line) => line.startsWith("stdout (last")),
      "the tails follow",
    );
    assert.ok(
      !lines.slice(markers, outAt + 1).some((line) => line.startsWith("```")),
      "no fence between",
    );
  } finally {
    f.restore();
  }
});

test("T092 where no capture exists: the notice holds `baseline: not captured`, and the out-of-scope mark still stands", async () => {
  const f = marksFixture();
  try {
    // The capture is made to fail: its worker root cannot be made (a file stands there).
    mkdirSync(join(f.home, ".specstride"), { recursive: true });
    writeFileSync(join(f.home, ".specstride", "worker-roots"), "not a directory\n");
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(
      exit,
      baselineOf("tap", "default").exit,
      "the run goes on and ends as its baseline",
    );
    const notice = firstNoticeOf(f);
    const lines = outsideFences(digestOf(notice));
    assert.equal(lines.filter((line) => line === "baseline: not captured").length, 1, notice);
    assert.ok(!lines.some((line) => line.startsWith("marks: baseline")), notice);
    assert.deepEqual(
      lines.filter((line) => line.startsWith("marks: out-of-scope ")),
      [`marks: out-of-scope ${OUTSIDE}`],
      "OS reads no capture",
    );
    assert.ok(!/not\s+baseline/iu.test(notice));
    assert.ok(!f.records().some((r) => /phase1\.base\.json$/u.test(r.path)), "no record");
    // The notice still names every failure of the gate: the marks select nothing.
    for (const id of [...IN_SCOPE, OUTSIDE, BASE, FLAKY]) assert.ok(notice.includes(id), id);
  } finally {
    f.restore();
  }
});
