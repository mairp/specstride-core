/**
 * T020 of spec 159 — the attribution of a failed command of a phase gate
 * (`verification.gate.attribution`, on by default, off under parity).
 *
 * - `attributionOfTheFailingIds`: the three attributions over the failing
 *   ids, the task-named path set and the changed-path set — every id with a
 *   file in neither set → `outside-the-phase`; every id in at least one set
 *   (or without a location) → `in-scope`; otherwise `mixed`; and the bare
 *   case — no attributable id at all → `in-scope`.
 * - `fileOfTestId`: the file the common recorded TAP id shapes name.
 * - `changedPathsSince`: the changed paths since a commit, from
 *   `git diff --name-only <commit>` plus the untracked paths.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  attributionOfTheFailingIds,
  changedPathsSince,
  fileOfTestId,
  type FailingTestIdLocation,
} from "../src/summary/failing-test-ids.ts";

const id = (idText: string, file: string | null): FailingTestIdLocation => ({ id: idText, file });

test("T020: every failing file in the task-named set — in-scope", () => {
  assert.equal(
    attributionOfTheFailingIds(
      [
        id("tests/test_a.py::test_one", "tests/test_a.py"),
        id("tests/test_b.py::test_two", "tests/test_b.py"),
      ],
      ["tests/test_a.py", "tests/test_b.py"],
      [],
      true,
    ),
    "in-scope",
  );
});

test("T020: every failing file in the changed set only (not task-named) — in-scope", () => {
  // A file in the changed set is NOT outside: outside takes both sets missing it.
  assert.equal(
    attributionOfTheFailingIds(
      [id("src/changed.test.ts > the case", "src/changed.test.ts")],
      [],
      ["src/changed.test.ts"],
      true,
    ),
    "in-scope",
  );
});

test("T020: every failing file in neither set — outside-the-phase", () => {
  assert.equal(
    attributionOfTheFailingIds(
      [
        id("tests/stranger_a.test.ts > case", "tests/stranger_a.test.ts"),
        id("tests/stranger_b.test.ts", "tests/stranger_b.test.ts"),
      ],
      ["tests/mine.test.ts"],
      ["tests/mine.test.ts"],
      true,
    ),
    "outside-the-phase",
  );
});

test("T020: a mix of inside and outside files — mixed", () => {
  assert.equal(
    attributionOfTheFailingIds(
      [
        id("tests/mine.test.ts > case", "tests/mine.test.ts"),
        id("tests/stranger.test.ts", "tests/stranger.test.ts"),
      ],
      ["tests/mine.test.ts"],
      [],
      true,
    ),
    "mixed",
  );
});

test("T020: the bare case — no ids at all, in-scope", () => {
  assert.equal(attributionOfTheFailingIds([], ["tests/a.py"], ["tests/b.py"], true), "in-scope");
});

test("T020: ids without a recorded location are in phase — in-scope", () => {
  assert.equal(
    attributionOfTheFailingIds([id("a bare description with no file", null)], [], [], true),
    "in-scope",
  );
});

test("T020: the key off (under parity) — in-scope, the sets unread", () => {
  assert.equal(
    attributionOfTheFailingIds(
      [id("tests/stranger.test.ts", "tests/stranger.test.ts")],
      ["nothing"],
      ["nothing"],
      false,
    ),
    "in-scope",
  );
});

test("T020: a file in at least one set is inside even with an unlocated id beside it", () => {
  assert.equal(
    attributionOfTheFailingIds(
      [id("a description without a file", null), id("tests/mine.py::x", "tests/mine.py")],
      [],
      ["tests/mine.py"],
      true,
    ),
    "in-scope",
  );
});

test("T020: fileOfTestId reads the shapes the runners record", () => {
  assert.equal(fileOfTestId("tests/test_a.py::test_x"), "tests/test_a.py");
  assert.equal(fileOfTestId("tests/test_a.py::TestX::test_y"), "tests/test_a.py");
  assert.equal(fileOfTestId("tests/a.test.ts > the case"), "tests/a.test.ts");
  assert.equal(fileOfTestId("src/x.ts"), "src/x.ts");
  assert.equal(fileOfTestId("a bare name"), null);
  assert.equal(fileOfTestId(""), null);
});

test("T020: changedPathsSince holds the diff names and the untracked paths", () => {
  const workdir = mkdtempSync(join(tmpdir(), "specstride-t020-"));
  const git = (args: readonly string[]) =>
    spawnSync("git", args, { cwd: workdir, encoding: "utf8" });
  git(["init", "-q"]);
  git(["config", "user.email", "t020@example.invalid"]);
  git(["config", "user.name", "T020"]);
  writeFileSync(join(workdir, "tracked.txt"), "before\n");
  git(["add", "tracked.txt"]);
  git(["commit", "-q", "-m", "phase entry"]);
  const commit = git(["rev-parse", "HEAD"]).stdout.trim();
  writeFileSync(join(workdir, "tracked.txt"), "after\n");
  writeFileSync(join(workdir, "untracked.txt"), "new\n");

  const changed = changedPathsSince(commit, workdir);
  assert.ok(changed instanceof Set);
  assert.deepEqual([...changed].sort(), ["tracked.txt", "untracked.txt"]);
});
