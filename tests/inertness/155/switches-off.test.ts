/**
 * T034 — every switch of spec 155 off (F155-SC-002, F155-FR-001): the event
 * files and the records of the runs of `tests/fixtures/155/frozen/` and
 * `tests/fixtures/155/tap/` are byte-identical to the runs recorded with the
 * feature absent (T033, `tests/fixtures/155/parity-baseline/`), after the one
 * normalisation of `normalise.ts` — except a red-gate notice, which may
 * differ only by its digest (row 126 of the parity profile, a delivery on
 * under `parity`: T070 of spec 155 widens the digest), and no record of
 * data-model.md D2 (lever bound), D3 (lever call), D6 (baseline capture) or
 * D7 (frozen-streak trail) exists.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { fixture155 } from "./helpers.ts";
import {
  NOTICE_PATH,
  baselineOf,
  describe,
  differencesFromTheBaseline,
  recordsOfD2D3D6D7,
  withoutDigest,
} from "./baseline.ts";

for (const name of ["frozen", "tap"] as const) {
  test(`T034 ${name}: every switch off, the events and records are the baseline's (notices: all but the digest)`, async () => {
    const f = fixture155(name);
    try {
      const baseline = baselineOf(name);
      const exit = await f.run();
      assert.equal(exit, baseline.exit, "the run ends as with the feature absent");
      const differences = differencesFromTheBaseline(f, baseline, { noticeDigestMayDiffer: true });
      assert.deepEqual(differences, [], describe(differences));
      assert.deepEqual(
        f.prompts().map((p) => p.role),
        baseline.prompts,
        "the same calls",
      );
      assert.deepEqual(f.commits(), baseline.commits, "the same commits");
      // The runs hold red-gate notices, so the digest allowance is exercised.
      const notices = f.records().filter(({ path }) => NOTICE_PATH.test(path));
      assert.ok(notices.length >= 1, `${name} wrote a red-gate notice`);
      assert.deepEqual(recordsOfD2D3D6D7(f), [], "no record of D2, D3, D6 or D7");
    } finally {
      f.restore();
    }
  });
}

test("T034 the allowance is the digest alone: a notice differing outside it is a difference", () => {
  const notice = [
    "# Phase 1 deterministic verification gate rejected",
    "",
    "## What actually failed",
    "",
    "### CMD-x — exit 1",
    "",
    "## References",
    "",
    "- x",
    "",
  ].join("\n");
  const widened = notice.replace(
    "### CMD-x — exit 1",
    "### CMD-x — exit 1\n\nFailing assertions / tests:\n\n- `not ok 1 - a`",
  );
  assert.equal(withoutDigest(widened), withoutDigest(notice), "the digest may differ");
  assert.notEqual(
    withoutDigest(notice.replace("- x", "- y")),
    withoutDigest(notice),
    "a change outside the digest is not allowed",
  );
});
