/**
 * T083 — the failing test of `baselineMarkOf(id, capture)` (spec 155, US3;
 * F155-FR-032, -003): the baseline mark of one failing test is the pure table
 * `BASELINE_MARK_TABLE` (`packages/core/data/baseline-mark-table.json`, rows
 * BM-1…BM-3).
 *
 *  - BM-1: no capture exists → `not-captured`, whatever the id;
 *  - BM-2: the id is in the capture's failing set → `baseline`;
 *  - BM-3: a capture exists and the id is not in it → `none`.
 *
 * And the invariant of F155-FR-032: the words "not baseline" are never a mark,
 * on any row, for any id.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  BASELINE_MARK_CHOICES,
  BASELINE_MARK_POINT,
  baselineMarkOf,
} from "../src/gate/baseline-mark.ts";
import { BASELINE_MARK_TABLE } from "../src/gate/tables-155.ts";

const CAPTURE: readonly string[] = [
  "src/tap/base.test.ts > fails on the base tree",
  "src/tap/alpha.test.ts > alpha adds",
];

test("BM-1 no capture exists → `not-captured`, whatever the id", () => {
  for (const id of ["src/tap/base.test.ts > fails on the base tree", "anything", ""]) {
    assert.deepEqual(baselineMarkOf(id, "not-captured"), {
      mark: "not-captured",
      ruleId: "BM-1",
    });
  }
  // BM-1 fires before BM-2 looks at the id: the id of a captured failure
  // is still `not-captured` when there is no capture.
  assert.equal(baselineMarkOf(CAPTURE[0]!, "not-captured").ruleId, "BM-1");
});

test("BM-2 the id is in the capture's failing set → `baseline`", () => {
  assert.deepEqual(baselineMarkOf("src/tap/base.test.ts > fails on the base tree", CAPTURE), {
    mark: "baseline",
    ruleId: "BM-2",
  });
  // An empty capture is a capture: nothing is baseline, nothing is `not-captured`.
  assert.deepEqual(baselineMarkOf("src/tap/base.test.ts > fails on the base tree", []), {
    mark: "none",
    ruleId: "BM-3",
  });
});

test("BM-3 a capture exists and the id is not in it → `none` (no mark)", () => {
  assert.deepEqual(baselineMarkOf("vendor/other/outside.test.ts > outside fails", CAPTURE), {
    mark: "none",
    ruleId: "BM-3",
  });
});

test("the mark is one of the table's choices, and never the words `not baseline`", () => {
  const point = BASELINE_MARK_TABLE.points[BASELINE_MARK_POINT];
  assert.ok(point !== undefined, "the table holds the point");
  assert.deepEqual(
    [...point.choices].sort(),
    [...BASELINE_MARK_CHOICES].sort(),
    "the module's choices are the table's",
  );
  const ids = ["a", "src/x.test.ts > x", CAPTURE[0]!, "b"];
  for (const id of ids) {
    for (const capture of ["not-captured", [], CAPTURE] as const) {
      const { mark } = baselineMarkOf(id, capture);
      assert.ok(BASELINE_MARK_CHOICES.includes(mark), `${mark} is a choice`);
      assert.ok(!/not\s+baseline/iu.test(mark), `"${mark}" is never "not baseline"`);
      assert.ok(
        mark !== "baseline" ||
          (capture !== "not-captured" && (capture as readonly string[]).includes(id)),
      );
    }
  }
  // The table itself holds no such choice or row.
  const rowsAndChoices = [
    ...point.choices,
    ...(BASELINE_MARK_TABLE.rows as Record<string, readonly { readonly choice: string }[]>)[
      BASELINE_MARK_POINT
    ]!.map((row) => row.choice),
  ];
  assert.equal(rowsAndChoices.length, 6);
  assert.ok(!rowsAndChoices.some((choice) => /not\s+baseline/iu.test(String(choice))));
});
