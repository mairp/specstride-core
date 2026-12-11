/**
 * T021 — the digest tables of the two recorded workspaces of spec 155
 * (F155-SC-014): every line `<path> <bytes> <sha256>` of the README of
 * `recorded-153-workspace/` (T019) and of `recorded-152-workspace/` (T020)
 * names a file of the copy with exactly those bytes and that SHA-256, and no
 * file of the copy is missing from its table. The copies are read-only
 * records: a test that changed one byte of them fails here.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const HERE = import.meta.dirname;

type Row = { readonly path: string; readonly bytes: number; readonly sha256: string };

/** The rows of the README's fenced `digest` block. */
function digestTableOf(readme: string): readonly Row[] {
  const match = /```digest\n([\s\S]*?)\n```/.exec(readme);
  assert.ok(match !== null, "the README holds a fenced `digest` block");
  return match[1]!.split("\n").map((line) => {
    const parts = /^(\S+) (\d+) ([0-9a-f]{64})$/.exec(line);
    assert.ok(parts !== null, `a digest line is \`<path> <bytes> <sha256>\`: ${line}`);
    return { path: parts[1]!, bytes: Number(parts[2]), sha256: parts[3]! };
  });
}

/** Every file under a directory, relative to it, sorted. */
function filesUnder(root: string): readonly string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else out.push(relative(root, path));
    }
  };
  walk(root);
  return out.sort();
}

for (const name of ["recorded-153-workspace", "recorded-152-workspace"] as const) {
  test(`T021 ${name}: the digest table of the README matches the files (F155-SC-014)`, () => {
    const root = join(HERE, name);
    const rows = digestTableOf(readFileSync(join(root, "README.md"), "utf8"));
    assert.ok(rows.length > 0, "the table is not empty");
    const sorted = [...rows.map((row) => row.path)].sort();
    assert.deepEqual(
      rows.map((row) => row.path),
      sorted,
      "the table is sorted by path",
    );
    assert.equal(new Set(sorted).size, sorted.length, "no path is listed twice");
    for (const row of rows) {
      const file = join(root, row.path);
      assert.ok(existsSync(file), `${row.path} exists`);
      const bytes = readFileSync(file);
      assert.equal(bytes.length, row.bytes, `${row.path}: bytes`);
      assert.equal(
        createHash("sha256").update(bytes).digest("hex"),
        row.sha256,
        `${row.path}: sha256`,
      );
    }
    // Nothing of the copy is outside its table, apart from the README itself.
    assert.deepEqual(
      filesUnder(root).filter((path) => path !== "README.md"),
      sorted,
      "every file of the copy is a row of the table",
    );
  });
}

test("T021 recorded-153-workspace: the README names the run directory attributable to neither feature (F155-SC-015)", () => {
  const root = join(HERE, "recorded-153-workspace");
  const readme = readFileSync(join(root, "README.md"), "utf8");
  const unattributable = "run-74fe8b5c-c84c-4797-a970-5ba7e6e2f4c5";
  assert.match(
    readme,
    new RegExp(
      `${unattributable}[\\s\\S]*attributable to \\*\\*neither\\*\\*|attributable to \\*\\*neither\\*\\*[\\s\\S]*${unattributable}`,
    ),
  );
  // The named run is in the copy, has no snapshot and no feature link.
  assert.ok(existsSync(join(root, "runs", unattributable, "events.jsonl")));
  assert.equal(existsSync(join(root, "runs", unattributable, "snapshot.json")), false);
  for (const feature of readdirSync(join(root, "features"))) {
    assert.equal(existsSync(join(root, "features", feature, "runs", unattributable)), false);
  }
  // Both features' links are kept: the workspace is shared (153 and 154).
  assert.ok(existsSync(join(root, "features", "153-loop-feedback-speed", "runs")));
  assert.ok(existsSync(join(root, "features", "154-concurrency-and-parallelism", "runs")));
  assert.ok(existsSync(join(root, "features", "153-loop-feedback-speed", "tasks.md")));
});

test("T021 recorded-153-workspace: the 290 rejection files and 227 red-gate notices of the record (T2)", () => {
  const root = join(HERE, "recorded-153-workspace", "features", "153-loop-feedback-speed");
  const notices = [
    ...readdirSync(join(root, "feedback")).map((name) => join(root, "feedback", name)),
    ...readdirSync(join(root, "set-aside")).flatMap((dir) =>
      readdirSync(join(root, "set-aside", dir))
        .filter((name) => /^phase\d+\.\d+\.md$/.test(name))
        .map((name) => join(root, "set-aside", dir, name)),
    ),
  ];
  // set-aside holds 290 rejection files; feedback/ holds the 2 live ones.
  const setAside = notices.filter((path) => path.includes("/set-aside/"));
  assert.equal(setAside.length, 290, "290 rejection files under set-aside/ (T2)");
  const redGate = setAside.filter((path) => {
    const text = readFileSync(path, "utf8");
    return (
      text.includes("so the critic was not called") ||
      text.includes("deterministic verification gate rejected")
    );
  });
  assert.equal(redGate.length, 227, "227 red-gate notices (T2)");
  const bare = redGate.filter((path) => readFileSync(path).length < 400);
  assert.equal(bare.length, 219, "219 of them under 400 bytes (T2)");
});
