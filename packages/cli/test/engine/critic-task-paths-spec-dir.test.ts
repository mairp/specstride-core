// The per-task evidence of the critic reads each path a task names. Spec Kit
// tasks name the feature's records relative to the feature directory
// (`runs/setup.md`), so a path absent at the workspace root is read from the
// feature directory before it is called MISSING.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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

test("a path found in neither place stays MISSING", () => {
  const { root, feature } = workspace();
  try {
    assert.equal(contentOfATaskNamedPathIn(root, feature, "runs/absent.md"), undefined);
    assert.equal(contentOfATaskNamedPathIn(root, feature, "ui/node_modules"), undefined);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a directory a task names is present, with its entries", () => {
  const { root, feature } = workspace();
  try {
    writeFileSync(join(feature, "runs", "a.md"), "a\n");
    writeFileSync(join(feature, "runs", "b.md"), "b\n");
    assert.equal(
      contentOfATaskNamedPathIn(root, feature, "runs"),
      "directory, 2 entries: a.md, b.md",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a symbolic link to a directory a task names is present, with its target", () => {
  const { root, feature } = workspace();
  try {
    const other = join(root, "other-checkout", "node_modules");
    mkdirSync(join(other, "react"), { recursive: true });
    mkdirSync(join(root, "ui"), { recursive: true });
    symlinkSync(other, join(root, "ui", "node_modules"));
    assert.equal(
      contentOfATaskNamedPathIn(root, feature, "ui/node_modules"),
      `directory (symbolic link -> ${other}), 1 entry: react`,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a binary file a task names is one line, its size, and never its bytes", () => {
  const { root, feature } = workspace();
  try {
    mkdirSync(join(root, ".venv", "bin"), { recursive: true });
    const elf = Buffer.concat([
      Buffer.from([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1, 0, 0, 0]),
      Buffer.alloc(90, 0x41),
    ]);
    writeFileSync(join(root, ".venv", "bin", "python"), elf);
    const content = contentOfATaskNamedPathIn(root, feature, ".venv/bin/python");
    assert.equal(content, "binary file, 100 bytes");
    assert.equal(content?.includes("\0"), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
