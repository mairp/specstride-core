// The per-task evidence of the critic reads each path a task names. Spec Kit
// tasks name the feature's records relative to the feature directory
// (`runs/setup.md`), so a path absent at the workspace root is read from the
// feature directory before it is called MISSING.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { contentOfATaskNamedPathIn } from "../../src/engine/run-feature.ts";

function workspace(): { root: string; feature: string } {
  const root = mkdtempSync(join(tmpdir(), "task-paths-"));
  const feature = join(root, "specs", "014-x");
  mkdirSync(join(feature, "runs"), { recursive: true });
  return { root, feature };
}

test("a feature-relative record a task names is read from the feature directory", () => {
  const { root, feature } = workspace();
  try {
    writeFileSync(join(feature, "runs", "setup.md"), "setup record\n");
    assert.equal(contentOfATaskNamedPathIn(root, feature, "runs/setup.md"), "setup record\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a path present at the workspace root keeps its root reading", () => {
  const { root, feature } = workspace();
  try {
    mkdirSync(join(root, "runs"), { recursive: true });
    writeFileSync(join(root, "runs", "setup.md"), "root\n");
    writeFileSync(join(feature, "runs", "setup.md"), "feature\n");
    assert.equal(contentOfATaskNamedPathIn(root, feature, "runs/setup.md"), "root\n");
    writeFileSync(join(feature, "spec.md"), "spec\n");
    assert.equal(contentOfATaskNamedPathIn(root, feature, "specs/014-x/spec.md"), "spec\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a path found in neither place, or a directory, stays MISSING", () => {
  const { root, feature } = workspace();
  try {
    assert.equal(contentOfATaskNamedPathIn(root, feature, "runs/absent.md"), undefined);
    assert.equal(contentOfATaskNamedPathIn(root, feature, "runs"), undefined);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
