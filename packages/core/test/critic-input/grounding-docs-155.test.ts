/**
 * T151 of spec 155, US6 — the documentation files a phase's tasks name join
 * the grounding path list (F155-FR-054).
 *
 *  - `namedDocsPaths` reads the paths with a documentation extension that the
 *    texts of the tasks name (as the canonical model holds them), keeps the
 *    ones that are FILES under the workspace, in the order named, without
 *    repeats, under F117-FR-013's cap of 12 (the cap cuts from the end);
 *  - `buildPathList` adds them AFTER today's paths (proofs, carried, evidence,
 *    section, directories), as the source `docs`, priority paths;
 *  - the snapshot gives them an excerpt under the SAME budget: the budget is
 *    unchanged and the bytes used stay under it.
 *
 * The module imports no `node:fs` (F100-FR-012); the test carries the Node
 * adapter of the file-reading port.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { nodeFileReader } from "../../../runtime/src/ports/critic-input-files.ts";
import { CARRIED_PATH_CAP, buildPathList } from "../../src/critic-input/grounding/path-list.ts";
import { DOCS_EXTENSIONS, namedDocsPaths } from "../../src/critic-input/grounding/resolve.ts";
import { buildGroundingSnapshot } from "../../src/critic-input/grounding/snapshot.ts";

const TASKS = [
  "T001 Write `docs/guide.md` and keep `README.md` current",
  "T002 See https://example.com/spec.md and `src/index.ts`; then read `docs/deep/rules.rst`",
  "T003 `docs/missing.md` does not exist; `docs/guide.md` is named twice",
  "T004 The manual: `docs/manual.adoc`, `docs/notes.txt`, `docs/old.md.bak` is not a document",
];

function workspace(): string {
  const root = mkdtempSync(join(tmpdir(), "specstride-155-docs-"));
  for (const file of [
    "docs/guide.md",
    "README.md",
    "docs/deep/rules.rst",
    "src/index.ts",
    "docs/manual.adoc",
    "docs/notes.txt",
    "docs/old.md.bak",
    "src/claimed.ts",
    "proofs/p1.txt",
    "proofs/p2.txt",
  ]) {
    mkdirSync(join(root, file, ".."), { recursive: true });
    writeFileSync(join(root, file), `# ${file}\nbody of ${file}\n`);
  }
  return root;
}

test("T151: namedDocsPaths keeps the documentation files the tasks name, in order, unique, existing, under the cap of 12", () => {
  const workdir = workspace();
  try {
    const io = nodeFileReader();
    assert.deepEqual(namedDocsPaths(TASKS, workdir, io), [
      "docs/guide.md",
      "README.md",
      "docs/deep/rules.rst",
      "docs/manual.adoc",
      "docs/notes.txt",
    ]);
    // The cap of F117-FR-013: 12, and it cuts from the end.
    assert.equal(CARRIED_PATH_CAP, 12);
    mkdirSync(join(workdir, "many"));
    const texts = Array.from(
      { length: 15 },
      (_, i) => `- [ ] T00${String(i)} Write \`many/d${String(i)}.md\``,
    );
    for (let i = 0; i < 15; i++) writeFileSync(join(workdir, "many", `d${i}.md`), "x\n");
    const capped = namedDocsPaths(texts, workdir, io);
    assert.equal(capped.length, 12);
    assert.deepEqual(
      capped,
      texts.slice(0, 12).map((t) => /`([^`]+)`/.exec(t)![1]!),
    );
    // A directory or a file of another kind is never a document; no text, no path.
    assert.deepEqual(namedDocsPaths(["see `docs/` and `docs/old.md.bak`"], workdir, io), []);
    assert.deepEqual(namedDocsPaths([], workdir, io), []);
    for (const ext of DOCS_EXTENSIONS) assert.ok(ext.startsWith("."));
  } finally {
    rmSync(workdir, { recursive: true, force: true });
  }
});

test("T151: the docs files join the path list AFTER today's paths, as `docs`, under the cap", () => {
  const workdir = workspace();
  try {
    const io = nodeFileReader();
    const inputs = {
      phaseEvidence: "Changed `src/claimed.ts`; see `src/index.ts`.",
      sectionText:
        "## Phase 1\n\n- [ ] T001 Write `src/index.ts`\n- [ ] T002 `docs/` names a directory",
      proofsDir: "proofs",
      feedbackText: "NEEDS-GROUNDING: `README.md`\nNEEDS-GROUNDING: `docs/guide.md`",
    };
    const today = buildPathList(inputs, { workdir, io });
    const docs = ["docs/deep/rules.rst", "docs/manual.adoc", "docs/notes.txt"];
    const joined = buildPathList({ ...inputs, docsPaths: docs }, { workdir, io });
    // Today's paths stand first, unchanged and in their order.
    assert.deepEqual(
      joined.slice(0, today.length).map((e) => e.token),
      today.map((e) => e.token),
    );
    assert.deepEqual(
      today.map((e) => e.source),
      today.map((e) => e.source),
    );
    assert.ok(!today.some((e) => e.source === "docs"), "no docs source without docsPaths");
    // The docs follow; one a path list already held is not repeated.
    const added = joined.slice(today.length);
    assert.deepEqual(
      added.map((e) => [e.token, e.source, e.priority]),
      [
        ["docs/deep/rules.rst", "docs", true],
        ["docs/manual.adoc", "docs", true],
        ["docs/notes.txt", "docs", true],
      ],
    );
    // Under the cap: at most 12 docs paths, from the end.
    const many = Array.from({ length: 14 }, (_, i) => `docs/d${String(i)}.md`);
    for (const doc of many) writeFileSync(join(workdir, doc), "x\n");
    const cappedList = buildPathList({ ...inputs, docsPaths: many }, { workdir, io });
    assert.equal(cappedList.filter((e) => e.source === "docs").length, 12);
    assert.ok(!cappedList.some((e) => e.token === "docs/d13.md"));
  } finally {
    rmSync(workdir, { recursive: true, force: true });
  }
});

test("T151: the snapshot excerpts the docs under the SAME budget — the budget is unchanged, the used bytes stay under it", () => {
  const workdir = workspace();
  try {
    const io = nodeFileReader();
    const inputs = {
      phaseEvidence: "Changed `src/claimed.ts`.",
      sectionText: "## Phase 1\n\n- [ ] T001 Write `src/claimed.ts`",
      docsPaths: ["docs/manual.adoc", "docs/notes.txt"],
    };
    const without = buildGroundingSnapshot(
      { phaseEvidence: inputs.phaseEvidence, sectionText: inputs.sectionText },
      { workdir, io },
    );
    const withDocs = buildGroundingSnapshot(inputs, { workdir, io });
    assert.equal(withDocs.budget, without.budget, "the same budget");
    assert.equal(withDocs.budget, 327680);
    assert.ok(withDocs.bytesUsed <= withDocs.budget);
    assert.ok(withDocs.bytesUsed > without.bytesUsed, "the docs drew on it");
    assert.ok(withDocs.text.includes("`docs/manual.adoc`"), withDocs.text);
    assert.ok(withDocs.text.includes("body of docs/manual.adoc"), "the docs excerpt");
    // Today's paths are served first.
    const a = withDocs.text.indexOf("`src/claimed.ts`");
    const b = withDocs.text.indexOf("`docs/manual.adoc`");
    assert.ok(a >= 0 && b > a);
  } finally {
    rmSync(workdir, { recursive: true, force: true });
  }
});
