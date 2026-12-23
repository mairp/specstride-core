/**
 * F117-FR-031 — a backing path that exists but cannot be read (a directory,
 * a permission) gives `MISSING` in the backing hash, per path: it is not a
 * failure of the pin step (F117-FR-030) and cannot disable the pins of the
 * phase. Seen on feature 014: task T1680 names `conformance/report/`, a
 * directory, and the step's EISDIR skip silenced the pins of every attempt.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { pinStepBeforeCall, updatePinsAfterVerdict } from "../../src/critic-input/pins/block.ts";
import { nodeFileReader } from "../../../runtime/src/ports/critic-input-files.ts";

const findCriterionIds = (text: string): readonly string[] =>
  [...text.matchAll(/\bT\d{1,4}\b/g)].map((m) => m[0]);

test("a directory among the priority paths hashes as MISSING, not as a skip", () => {
  const root = mkdtempSync(join(tmpdir(), "pins-dir-path-"));
  try {
    mkdirSync(join(root, "conformance", "report"), { recursive: true });
    writeFileSync(join(root, "index.css"), "body {}\n");
    const step = pinStepBeforeCall({
      reader: nodeFileReader(),
      phase: 3,
      recordPath: join(root, "phases", "3", "verdict-pins.json"),
      priorityPaths: ["ui/index.css", "conformance/report/"],
      workdir: root,
    });
    assert.equal(step.warning, undefined);
    assert.notEqual(step.hash, "");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("pins survive across attempts while a directory backs one criterion", () => {
  const root = mkdtempSync(join(tmpdir(), "pins-dir-path-"));
  try {
    mkdirSync(join(root, "conformance", "report"), { recursive: true });
    writeFileSync(join(root, "index.css"), "body {}\n");
    const recordPath = join(root, "phases", "3", "verdict-pins.json");
    const input = {
      reader: nodeFileReader(),
      phase: 3,
      recordPath,
      priorityPaths: ["index.css", "conformance/report/"],
      workdir: root,
    };
    const first = pinStepBeforeCall(input);
    assert.equal(first.warning, undefined);
    // The attempt is rejected; every criterion the reply does NOT name unmet
    // is pinned confirmed under the hash of this tree.
    const confirmed = updatePinsAfterVerdict({
      verdict: "REJECTED",
      phase: 3,
      recordPath,
      allIds: new Set(["T1672", "T1680"]),
      reply: "T1672: UNMET diff not shown",
      hash: first.hash,
      reader: input.reader,
      findCriterionIds,
    });
    assert.deepEqual([...confirmed].sort(), ["T1680"]);
    // The next attempt loads the pin block against the unchanged tree.
    const second = pinStepBeforeCall(input);
    assert.equal(second.warning, undefined);
    assert.deepEqual([...second.confirmed].sort(), ["T1680"]);
    assert.ok(second.block.includes("PREVIOUSLY CONFIRMED (W9 verdict pins)"));
    assert.ok(second.block.includes("T1680"));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
