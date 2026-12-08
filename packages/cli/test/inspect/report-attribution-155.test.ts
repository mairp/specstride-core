/**
 * T042 — the report attributes every run file of feature 153 (spec 155,
 * F155-SC-014, F155-FR-012, F155-FR-013; FX-155-REPLAY).
 *
 * The fixture `recorded-153-workspace/` (T019) is a copy of the shared workspace
 * of features 153 and 154. It holds 34 run files. Only 7 of them are linked by
 * `features/153-loop-feedback-speed/runs/`, which is all today's rule could read.
 * The test copies the fixture into a temporary directory and opens the copy as the
 * CONTROL PLANE through `controlPlaneOf(workdir, copy)`, because the copy is a
 * control root, not a workdir. It then calls the handler of `report`.
 *
 * What it checks:
 * - 336 attempt records over 319 unique attempts are read. The 319 is counted on
 *   an independent read path, from the run files the report names as read.
 * - Every run file of `runs/` is either read or named as skipped, with
 *   `{ file, reason, ruleId }`. This holds in `--json` and in the terse form.
 * - 0 run files are attributed by hash alone. Every read file is held by a link,
 *   a snapshot tasks path, or the phase total together with the hash. The two files
 *   whose manifest hash alone matches are skipped (RA-4).
 * - The report still answers (exit 0) and changes no file of the copy.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import schema155 from "@specstride/contracts/schemas/155/report-rows-155.schema.json" with { type: "json" };
import { controlPlaneOf } from "../../src/router/guards.ts";
import { reportHandler } from "../../src/inspect/report.ts";
import { engineEventFilesOf, runFactsOf } from "../../src/inspect/select.ts";

const FIXTURE = join(import.meta.dirname, "../fixtures/rejections/recorded-153-workspace");
const SLUG = "153-loop-feedback-speed";

/** The skipped files of FX-155-REPLAY, as the README of the fixture names them. */
const EXPECTED_SKIPPED = [
  {
    file: "run:run-74fe8b5c-c84c-4797-a970-5ba7e6e2f4c5:events",
    reason: "unattributable",
    ruleId: "RA-0",
  },
  // Feature 154's runs: their manifest hash is one a linked run of 153 also
  // records, and that alone never attributes (F155-FR-013, -076).
  {
    file: "run:run-151d7a86-4e53-43c2-803d-2a980ad478fb:events",
    reason: "hash-alone",
    ruleId: "RA-4",
  },
  {
    file: "run:run-dc363608-dfee-43c6-8b16-ea203c482aa4:events",
    reason: "hash-alone",
    ruleId: "RA-4",
  },
] as const;

type Doc = {
  readonly schema: string;
  readonly runId: string | null;
  readonly rows: readonly { row: string; value: unknown; unit?: string }[];
  readonly runFiles?: {
    readonly read: readonly string[];
    readonly skipped: readonly { file: string; reason: string; ruleId: string }[];
  };
};

/** A temporary copy of the fixture: `<tmp>/control` (the control root), `<tmp>/workdir`. */
function copyOfTheFixture(): { root: string; workdir: string; control: string } {
  const root = mkdtempSync(join(tmpdir(), "specstride-report-155-"));
  const control = join(root, "control");
  const workdir = join(root, "workdir");
  cpSync(FIXTURE, control, { recursive: true });
  mkdirSync(workdir);
  return { root, workdir, control };
}

/** A digest listing of every file of a tree: path, size, content hash. */
function treeOf(root: string): readonly string[] {
  const lines: string[] = [];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      const stat = statSync(path);
      if (stat.isDirectory()) walk(path);
      else
        lines.push(
          `${path}:${stat.size}:${createHash("sha256").update(readFileSync(path)).digest("hex")}`,
        );
    }
  };
  walk(root);
  return lines;
}

/** Call `report` with the copy opened as the control plane through `controlPlaneOf`. */
function report(
  workdir: string,
  control: string,
  extra: readonly string[],
): { exit: number; out: string; err: string } {
  let out = "";
  let err = "";
  const exit = reportHandler({
    verb: "report",
    extras: ["--feature", SLUG, ...extra],
    workdir,
    controlPlane: controlPlaneOf(workdir, control),
    io: { out: (text: string) => (out += text), err: (text: string) => (err += text) },
    mode: "default",
  });
  return { exit, out, err };
}

/** The `attempt.started` events of one run file, read straight from the copy. */
function attemptsStartedOf(
  control: string,
  logicalName: string,
): { phase: number; attempt: number }[] {
  const id = logicalName.split(":")[1] ?? "";
  const text = readFileSync(join(control, "runs", id, "events.jsonl"), "utf8");
  const out: { phase: number; attempt: number }[] = [];
  for (const line of text.split("\n")) {
    if (line.trim() === "") continue;
    const record = JSON.parse(line) as {
      type?: string;
      data?: { phase?: number; attempt?: number };
    };
    if (record.type !== "attempt.started") continue;
    out.push({ phase: Number(record.data?.phase), attempt: Number(record.data?.attempt) });
  }
  return out;
}

test("F155-SC-014 on the copy of the 153 workspace: 336 attempt records over 319 unique attempts, every skipped run file named, 0 by hash alone (--json)", () => {
  const { root, workdir, control } = copyOfTheFixture();
  try {
    // The copy is a control root: the workdir holds no control plane of its own.
    assert.equal(existsSync(join(workdir, ".specstride")), false);
    const before = treeOf(root);
    const result = report(workdir, control, ["--json"]);
    assert.equal(result.exit, 0, `the report still answers (stderr: ${result.err})`);
    const doc = JSON.parse(result.out) as Doc;

    // 336 attempt records (the row the report prints).
    const started = doc.rows.find((row) => row.row === "attempts started");
    assert.deepEqual(started?.value, 336, "336 attempt records");

    // The run files, in the shape of `runFiles` of `specstride.report-rows-155/1`.
    assert.notEqual(doc.runFiles, undefined, "the document names the run files");
    const runFiles = doc.runFiles as NonNullable<Doc["runFiles"]>;
    const ajv = new Ajv2020({ strict: false });
    const validate = ajv.compile(
      (schema155 as { properties: { runFiles: Record<string, unknown> } }).properties.runFiles,
    );
    assert.equal(validate(runFiles), true, JSON.stringify(validate.errors));

    // Every run file of `runs/` is read or skipped by name, never both, never silently dropped.
    const all = readdirSync(join(control, "runs"))
      .filter((id) => existsSync(join(control, "runs", id, "events.jsonl")))
      .map((id) => `run:${id}:events`)
      .sort();
    assert.equal(all.length, 34, "34 run files in the workspace");
    const skippedNames = runFiles.skipped.map((entry) => entry.file);
    assert.deepEqual(
      [...runFiles.read, ...skippedNames].sort(),
      all,
      "read ∪ skipped = every run file",
    );
    assert.equal(
      runFiles.read.filter((name) => skippedNames.includes(name)).length,
      0,
      "no file both read and skipped",
    );
    assert.equal(runFiles.read.length, 31, "31 run files attributed to 153 (7 linked before)");
    assert.deepEqual(
      [...runFiles.skipped].sort((a, b) => a.file.localeCompare(b.file)),
      [...EXPECTED_SKIPPED].sort((a, b) => a.file.localeCompare(b.file)),
      "every skipped file named with its reason and rule",
    );

    // 336 records over 319 unique attempts, re-counted from the files the report
    // names as read (an independent read of the copy, not the report's rows).
    const attempts = runFiles.read.flatMap((name) => attemptsStartedOf(control, name));
    assert.equal(attempts.length, 336, "336 attempt.started records in the read files");
    const unique = new Set(attempts.map((a) => `${a.phase}.${a.attempt}`));
    assert.equal(unique.size, 319, "319 unique attempts");

    // 0 attributed by hash alone: every read file is held by a durable record
    // other than the hash. A link, a snapshot naming the feature's tasks path,
    // or the phase total (29) together with the hash.
    const cp = controlPlaneOf(workdir, control);
    const linked = new Set(readdirSync(join(control, "features", SLUG, "runs")));
    const engine = engineEventFilesOf(cp, SLUG);
    assert.deepEqual(
      engine.read.map((file) => file.logicalName),
      runFiles.read,
      "the report prints what the reader read",
    );
    let byHashAlone = 0;
    for (const file of engine.read) {
      const id = file.logicalName.split(":")[1] ?? "";
      const facts = runFactsOf(cp, id);
      const durable =
        linked.has(id) ||
        facts.tasksPath === `specs/${SLUG}/tasks.md` ||
        (facts.phaseTotal === 29 && facts.manifestHash !== null);
      if (!durable) byHashAlone += 1;
      assert.ok(["RA-1", "RA-2", "RA-3"].includes(file.ruleId), `${id} read by ${file.ruleId}`);
      if (file.ruleId === "RA-1") assert.ok(linked.has(id), `${id}: RA-1 only for a linked run`);
    }
    assert.equal(byHashAlone, 0, "0 run files attributed by hash alone");
    assert.equal(
      engine.read.filter((file) => file.ruleId === "RA-1").length,
      7,
      "RA-1 (today's rule) still reads exactly the 7 linked files",
    );

    // Read only: the copy and the workdir are unchanged.
    assert.deepEqual(treeOf(root), before, "the report changed no file");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("F155-FR-013 the terse form names every skipped run file with its reason and still answers", () => {
  const { root, workdir, control } = copyOfTheFixture();
  try {
    const result = report(workdir, control, []);
    assert.equal(result.exit, 0, result.err);
    const lines = result.out.split("\n").filter((line) => line !== "");
    for (const skipped of EXPECTED_SKIPPED) {
      assert.ok(
        lines.includes(
          `run file skipped: ${skipped.file} reason=${skipped.reason} rule=${skipped.ruleId}`,
        ),
        `the terse form names ${skipped.file}`,
      );
    }
    assert.ok(
      lines.includes(`totals counted over: 31 attributed run files of ${SLUG}, 3 skipped`),
      "the label of the totals",
    );
    assert.ok(lines.includes("attempts started: 336"), "336 attempt records, terse");
    assert.equal(
      lines.filter((line) => line.startsWith("run file counted: ")).length,
      31,
      "each counted run file named",
    );
    assert.ok(
      lines
        .filter((line) => line.startsWith("run file counted: "))
        .every((line) => !/rule=RA-4|rule=RA-0/.test(line)),
      "no counted file by RA-4 or RA-0",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("F155-FR-007 runFactsOf: a missing or unreadable part is null, never a throw", () => {
  const { root, workdir, control } = copyOfTheFixture();
  try {
    const cp = controlPlaneOf(workdir, control);
    // A run with a snapshot and a phase.started.
    assert.deepEqual(runFactsOf(cp, "run-134d235f-a678-4237-9125-ac2651ca5442"), {
      tasksPath: `specs/${SLUG}/tasks.md`,
      phaseTotal: 29,
      manifestHash: "c7af5f8fdc4ce2a064ec647ce29196cc53764dc7de7d84dcc262a81ecaf85e99",
    });
    // The run of neither feature: no snapshot, no phase.started, no strategy.selected.
    assert.deepEqual(runFactsOf(cp, "run-74fe8b5c-c84c-4797-a970-5ba7e6e2f4c5"), {
      tasksPath: null,
      phaseTotal: null,
      manifestHash: null,
    });
    // An unreadable snapshot and torn event lines: null, never a throw.
    const torn = join(control, "runs", "run-torn");
    mkdirSync(torn, { recursive: true });
    writeFileSync(join(torn, "snapshot.json"), "{ not json");
    writeFileSync(
      join(torn, "events.jsonl"),
      '{"type":"phase.started","at":"2026-01-01T00:00:00Z","data":{"total":"x"}}\n{torn\n',
    );
    assert.deepEqual(runFactsOf(cp, "run-torn"), {
      tasksPath: null,
      phaseTotal: null,
      manifestHash: null,
    });
    // A run that does not exist at all.
    assert.deepEqual(runFactsOf(cp, "run-does-not-exist"), {
      tasksPath: null,
      phaseTotal: null,
      manifestHash: null,
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
