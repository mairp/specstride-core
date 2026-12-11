/**
 * T043 — GUARD TEST (spec 155, F155-FR-013): a workspace whose runs are all
 * linked reads the same files, in the same order, as before.
 *
 * The attribution of spec 155 (`attributionOf` over `ATTRIBUTION_TABLE`, called
 * per run file by `engineEventFilesOf`) is a delivery that is on under `parity`.
 * It may change only runs the old rule could not attribute. "Before" is today's
 * rule as `packages/cli/src/inspect/select.ts` held it at HEAD 13f82d3b. It is copied
 * below VERBATIM as `oldEngineEventFilesOf`, the reference, so this guard needs no git.
 *
 * Three workspaces:
 * 1. Two features, every run linked by `features/<slug>/runs/<id>`, ids out of
 *    time order. Each feature reads exactly its own linked files, in the old order.
 * 2. One sole feature whose runs carry no link (RA-1's "sole feature" branch). It
 *    reads every run file, in the old order, and skips nothing. The `--json` document
 *    gains no key and still validates against `specstride.report-rows/1`.
 * 3. The frozen record `fixtures/loop-speed/recorded-153/` (32 run files, sole
 *    feature, F154-SC-009). The same 32 files are read, in the same order.
 */
import test from "node:test";
import assert from "node:assert/strict";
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
import schema153 from "@specstride/contracts/schemas/report-rows.schema.json" with { type: "json" };
import { controlPlaneOf, type ControlPlane } from "../../src/router/guards.ts";
import { engineEventFilesOf } from "../../src/inspect/select.ts";
import { reportHandler } from "../../src/inspect/report.ts";

// ---- The reference: today's rule, verbatim from select.ts @ 13f82d3b ----------------

type OldSelectedFile = { readonly path: string; readonly logicalName: string };

function oldEngineEventFilesOf(cp: ControlPlane, slug: string): readonly OldSelectedFile[] {
  const runsRoot = join(cp.stateDir, "runs");
  const featuresRoot = join(cp.stateDir, "features");
  let runIds: string[];
  let features: string[];
  try {
    runIds = readdirSync(runsRoot);
  } catch {
    return [];
  }
  try {
    features = readdirSync(featuresRoot);
  } catch {
    features = [];
  }
  const sole = features.length === 1 && features[0] === slug;
  const named = (id: string): string | undefined =>
    features.find((f) => existsSync(join(featuresRoot, f, "runs", id)));
  const found: { path: string; id: string; at: number }[] = [];
  for (const id of runIds) {
    const path = join(runsRoot, id, "events.jsonl");
    if (!existsSync(path)) continue;
    const owner = named(id);
    if (owner === undefined ? !sole : owner !== slug) continue;
    found.push({ path, id, at: oldFirstEventTime(path) });
  }
  found.sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return found.map((f) => ({ path: f.path, logicalName: `run:${f.id}:events` }));
}

function oldFirstEventTime(path: string): number {
  try {
    const text = readFileSync(path, "utf8");
    const end = text.indexOf("\n");
    const rec = JSON.parse(end === -1 ? text : text.slice(0, end)) as {
      at?: unknown;
      ts?: unknown;
    };
    const t = Date.parse(String(rec.at ?? rec.ts));
    return Number.isFinite(t) ? t : statSync(path).mtimeMs;
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}

// ---- Fixtures --------------------------------------------------------------------

const line = (type: string, at: string, data: Record<string, unknown>): string =>
  `${JSON.stringify({ type, at, data })}\n`;

/** One run file: `strategy.selected` (a hash), `phase.started` (a total), one attempt. */
function writeRun(
  stateDir: string,
  id: string,
  at: string,
  facts: { total: number; hash: string; tasks?: string },
): void {
  const dir = join(stateDir, "runs", id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "events.jsonl"),
    line("strategy.selected", at, { strategy: "micro", manifestHashes: [facts.hash] }) +
      line("phase.started", at, { phase: 1, title: "t", total: facts.total }) +
      line("attempt.started", at, { phase: 1, attempt: 1 }),
  );
  if (facts.tasks !== undefined) {
    writeFileSync(
      join(dir, "snapshot.json"),
      JSON.stringify({
        schema: "specstride.snapshot/1",
        sourceHashes: { tasks: { path: facts.tasks } },
      }),
    );
  }
}

function link(stateDir: string, slug: string, id: string): void {
  mkdirSync(join(stateDir, "features", slug, "runs", id), { recursive: true });
}

const names = (files: readonly { logicalName: string }[]): string[] =>
  files.map((file) => file.logicalName);

test("GUARD F155-FR-013 two features, every run linked: each reads the same files in the same order as before", () => {
  const root = mkdtempSync(join(tmpdir(), "specstride-guard-155-"));
  const stateDir = join(root, "control");
  try {
    const a = "201-alpha";
    const b = "202-beta";
    // Ids deliberately out of time order; one tie in time broken by id.
    const runsA: [string, string][] = [
      ["run-zz", "2026-11-01T10:00:00.000Z"],
      ["run-aa", "2026-11-03T10:00:00.000Z"],
      ["run-mm", "2026-11-02T10:00:00.000Z"],
      ["run-ab", "2026-11-03T10:00:00.000Z"],
    ];
    const runsB: [string, string][] = [
      ["run-bb", "2026-11-02T12:00:00.000Z"],
      ["run-yy", "2026-11-01T12:00:00.000Z"],
    ];
    for (const [id, at] of runsA) {
      writeRun(stateDir, id, at, { total: 9, hash: "aaa", tasks: `specs/${a}/tasks.md` });
      link(stateDir, a, id);
    }
    for (const [id, at] of runsB) {
      writeRun(stateDir, id, at, { total: 4, hash: "bbb", tasks: `specs/${b}/tasks.md` });
      link(stateDir, b, id);
    }
    const cp = controlPlaneOf(root, stateDir);
    for (const slug of [a, b]) {
      const before = oldEngineEventFilesOf(cp, slug);
      const now = engineEventFilesOf(cp, slug);
      assert.deepEqual(names(now.read), names(before), `${slug}: the same files in the same order`);
      assert.deepEqual(
        now.read.map((file) => file.path),
        before.map((file) => file.path),
        `${slug}: the same physical files`,
      );
      assert.ok(
        now.read.every((file) => file.ruleId === "RA-1"),
        `${slug}: every file read by RA-1, today's rule`,
      );
    }
    assert.deepEqual(names(engineEventFilesOf(cp, a).read), [
      "run:run-zz:events",
      "run:run-mm:events",
      "run:run-aa:events",
      "run:run-ab:events",
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("GUARD F155-FR-013 a sole feature: every run read in the old order, nothing skipped, the --json document unchanged in shape", () => {
  const root = mkdtempSync(join(tmpdir(), "specstride-guard-155-sole-"));
  const stateDir = join(root, "control");
  try {
    const slug = "203-gamma";
    mkdirSync(join(stateDir, "features", slug), { recursive: true });
    writeRun(stateDir, "run-c", "2026-11-05T00:00:00.000Z", { total: 3, hash: "h1" });
    writeRun(stateDir, "run-a", "2026-11-04T00:00:00.000Z", { total: 3, hash: "h2" });
    writeRun(stateDir, "run-b", "2026-11-06T00:00:00.000Z", { total: 7, hash: "h3" });
    const cp = controlPlaneOf(root, stateDir);
    const now = engineEventFilesOf(cp, slug);
    assert.deepEqual(names(now.read), names(oldEngineEventFilesOf(cp, slug)));
    assert.deepEqual(now.skipped, [], "nothing skipped");

    let out = "";
    let err = "";
    const exit = reportHandler({
      verb: "report",
      extras: ["--feature", slug, "--json"],
      workdir: root,
      controlPlane: cp,
      io: { out: (text: string) => (out += text), err: (text: string) => (err += text) },
      mode: "default",
    });
    assert.equal(exit, 0, err);
    const doc = JSON.parse(out) as Record<string, unknown>;
    assert.equal("runFiles" in doc, false, "no new key where the old rule read every file");
    const validate = new Ajv2020({ strict: false }).compile(schema153 as Record<string, unknown>);
    assert.equal(validate(doc), true, JSON.stringify(validate.errors));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("GUARD F155-FR-013 the frozen record of feature 153 (loop-speed/recorded-153, sole feature): the same 32 files in the same order", () => {
  const rec = join(import.meta.dirname, "../fixtures/loop-speed/recorded-153/runs");
  const root = mkdtempSync(join(tmpdir(), "specstride-guard-155-rec-"));
  const stateDir = join(root, "control");
  try {
    const slug = "153-loop-feedback-speed";
    mkdirSync(join(stateDir, "features", slug), { recursive: true });
    for (const id of readdirSync(rec)) {
      mkdirSync(join(stateDir, "runs", id), { recursive: true });
      cpSync(join(rec, id, "events.jsonl"), join(stateDir, "runs", id, "events.jsonl"));
    }
    const cp = controlPlaneOf(root, stateDir);
    const before = oldEngineEventFilesOf(cp, slug);
    const now = engineEventFilesOf(cp, slug);
    assert.equal(before.length, 32);
    assert.deepEqual(names(now.read), names(before), "the same files in the same order");
    assert.deepEqual(now.skipped, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
