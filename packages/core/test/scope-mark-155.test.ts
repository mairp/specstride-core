/**
 * T085 — the failing test of `scopeMarkOf(id, markerLine, writeScopes)` (spec
 * 155, US3; F155-FR-033, -003): the out-of-scope mark of one failing test is
 * the pure table `SCOPE_MARK_TABLE` (`packages/core/data/scope-mark-table.json`,
 * rows OS-1…OS-3), read over the write scopes of the phase's tasks.
 *
 *  - OS-1: the test's path lies outside every write scope → `out-of-scope`;
 *  - OS-2: the path lies inside a write scope → `none`;
 *  - OS-3: no path is derivable from the id and its marker line →
 *    `scope-not-derivable` (the notice's text says "scope not derivable").
 *
 * The path is read from the id or from the marker line, as the runner printed
 * them: TAP (`not ok <n> - <file> > <name>`), pytest (`FAILED <file>::<test> -
 * <message>`), never from the proposer's claim.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  SCOPE_MARK_CHOICES,
  SCOPE_MARK_POINT,
  scopeMarkOf,
  testPathOf,
} from "../src/gate/scope-mark.ts";
import { SCOPE_MARK_TABLE } from "../src/gate/tables-155.ts";

const SCOPES: readonly string[] = ["src/tap/", "tests/tap"];

test("OS-1 a path outside every write scope → `out-of-scope`", () => {
  assert.deepEqual(
    scopeMarkOf(
      "vendor/other/outside.test.ts > outside fails",
      "not ok 4 - vendor/other/outside.test.ts > outside fails",
      SCOPES,
    ),
    { mark: "out-of-scope", ruleId: "OS-1", path: "vendor/other/outside.test.ts" },
  );
  // A sibling whose name starts with a scope's name is still outside it.
  assert.equal(
    scopeMarkOf("src/tap-other/x.test.ts > x", "not ok 1 - src/tap-other/x.test.ts > x", [
      "src/tap/",
    ]).mark,
    "out-of-scope",
  );
  // A file scope covers that file only.
  assert.equal(
    scopeMarkOf("tests/tap/a.test.ts > a", "FAILED tests/tap/a.test.ts::a - assert", ["tests/tap"])
      .mark,
    "none",
  );
  assert.equal(
    scopeMarkOf("tests/tap/b.test.ts > b", "FAILED tests/tap/b.test.ts::b - assert", [
      "tests/tap/a.test.ts",
    ]).mark,
    "out-of-scope",
  );
  // No write scope declared at all: every derivable path is outside.
  assert.equal(
    scopeMarkOf("src/tap/alpha.test.ts > alpha adds", "not ok 2 - src/tap/alpha.test.ts > a", [])
      .mark,
    "out-of-scope",
  );
});

test("OS-2 a path inside a write scope → `none` (no mark)", () => {
  assert.deepEqual(
    scopeMarkOf(
      "src/tap/alpha.test.ts > alpha adds",
      "not ok 2 - src/tap/alpha.test.ts > alpha adds",
      SCOPES,
    ),
    { mark: "none", ruleId: "OS-2", path: "src/tap/alpha.test.ts" },
  );
  // A leading `./` and a trailing slash on the scope change nothing.
  assert.equal(scopeMarkOf("src/tap/beta.test.ts > beta rounds", "", ["./src/tap//"]).mark, "none");
  // The id alone holds no path, the marker line does.
  assert.equal(
    scopeMarkOf("alpha adds", "FAILED src/tap/alpha.test.ts::test_alpha - assert 1 == 2", SCOPES)
      .mark,
    "none",
  );
});

test("OS-3 no path in the id and none in its marker line → `scope-not-derivable`", () => {
  assert.deepEqual(scopeMarkOf("alpha adds", "", SCOPES), {
    mark: "scope-not-derivable",
    ruleId: "OS-3",
    path: null,
  });
  // OS-3 fires before OS-1: an underivable path is never called out of scope.
  assert.equal(scopeMarkOf("it rounds", "not ok 3 - it rounds", []).ruleId, "OS-3");
  assert.equal(scopeMarkOf("beta rounds", "E   assert 1 == 2", SCOPES).mark, "scope-not-derivable");
  assert.equal(testPathOf("fails on the base tree"), null);
  assert.equal(testPathOf("not ok 6 - fails on the base tree"), null);
});

test("the path is read from the id or the marker line as the runner printed it", () => {
  assert.equal(testPathOf("src/tap/base.test.ts > fails on the base tree"), "src/tap/base.test.ts");
  assert.equal(testPathOf("tests/test_x.py::test_y"), "tests/test_x.py");
  assert.equal(testPathOf("FAILED tests/test_x.py::test_y - AssertionError"), "tests/test_x.py");
  assert.equal(
    testPathOf("not ok 7 - src/tap/flaky.test.ts > fails in a batch"),
    "src/tap/flaky.test.ts",
  );
  assert.equal(testPathOf("ERROR tests/test_z.py::test_z - boom"), "tests/test_z.py");
  assert.equal(testPathOf("a b c"), null);
  assert.equal(testPathOf("E   <xyz> is not 4"), null);
});

test("the mark is one of the table's choices, and the table names the three rows", () => {
  const point = SCOPE_MARK_TABLE.points[SCOPE_MARK_POINT];
  assert.ok(point !== undefined, "the table holds the point");
  assert.deepEqual(
    [...point.choices].sort(),
    [...SCOPE_MARK_CHOICES].sort(),
    "the module's choices are the table's",
  );
  const ruleIds = SCOPE_MARK_TABLE.rows[SCOPE_MARK_POINT]?.map((row) => row.ruleId) ?? [];
  assert.deepEqual([...ruleIds].sort(), ["OS-1", "OS-2", "OS-3"]);
});
