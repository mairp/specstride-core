/**
 * T054 — the rows of `loop.rejections.reportRows` on the frozen workspace of feature 153
 * (spec 155, FX-155-REPLAY; F155-SC-015, F155-FR-014…-017).
 *
 * The fixture `recorded-153-workspace/` (T019) is copied into a temporary directory and
 * opened as the control plane through `controlPlaneOf`, as T042 does. The workdir is a
 * temporary directory whose `packages/` and `tools/` are symbolic links to this
 * repository's. The scope share reads the test files of the tree there. The switch is
 * asked on through its environment alias `SPECSTRIDE_LOOP_REJECTIONS_REPORT_ROWS`, with an
 * empty HOME and no XDG configuration so that no user file interferes.
 *
 * What it checks (the ledger's rows T1, T2, M1, M3):
 * - source classes: 227 / 58 / 1 / 4 / 29 and `unclassified` 0, over the attributed run
 *   files, per phase and per run. The same five come again from an independent read of
 *   the notices' headings and of `ledger.json`;
 * - notices: 290 rejection notices, 227 red-gate, 219 of them under 400 bytes, 8 with a
 *   digest (23.20, 24.4, 25.1, 25.3, 27.2, 27.3, 29.1, 29.5); one row per notice with
 *   its bytes (checked against the file's size) and lines;
 * - frozen runs: phase 4 at 92 (1–92) and phase 12 at 50 (1–50), each labelled a count;
 * - shares: 10 of 25 named tests in scope, 15 not in scope, on the sample of 8;
 *   "not derivable" for the bare notices; never "not baseline";
 * - the rows follow the rows of 154, and the report changes no file of the copy.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { SLUG, SWITCH, report155, workspace155 } from "./rows-155-helpers.ts";

/** A digest listing of every file of a tree. */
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

/** The independent read: the five classes from the notices' headings and `ledger.json`. */
function independentClasses(control: string): Record<string, number> {
  const feature = join(control, "features", SLUG);
  const kinds = new Map<string, string>();
  const read = (dir: string, overwrite: boolean): void => {
    for (const name of readdirSync(dir)) {
      const m = /^phase(\d+)\.(\d+)\.md$/.exec(name);
      if (m === null) continue;
      const key = `${m[1]}.${m[2]}`;
      if (!overwrite && kinds.has(key)) continue;
      const text = readFileSync(join(dir, name), "utf8");
      const first = text.split("\n")[0]!;
      kinds.set(
        key,
        first.includes("commit gate blocked")
          ? "commit-blocked"
          : first.includes("deterministic verification gate rejected") ||
              text.includes("so the critic was not called")
            ? "gate-death"
            : first.includes("(MALFORMED)")
              ? "malformed"
              : "critic-rejected",
      );
    }
  };
  for (const dir of readdirSync(join(feature, "set-aside")))
    if (/^phase\d+$/.test(dir)) read(join(feature, "set-aside", dir), true);
  read(join(feature, "feedback"), false);
  const counts: Record<string, number> = {};
  for (const kind of kinds.values()) counts[kind] = (counts[kind] ?? 0) + 1;
  counts.approved = Object.keys(
    JSON.parse(readFileSync(join(feature, "ledger.json"), "utf8")),
  ).length;
  return counts;
}

test("T054 FX-155-REPLAY: the source classes, notice rows, frozen runs and shares of feature 153", () => {
  const ws = workspace155();
  try {
    const before = treeOf(ws.control);
    const { exit, out, err } = report155(ws, { [SWITCH]: "on" });
    assert.equal(exit, 0, err);
    const lines = out.split("\n");

    // F155-FR-014 — the five classes and `unclassified` over the attributed run files.
    assert.ok(
      lines.includes(
        "source classes over the attributed run files (rule RC): gate-death=227, " +
          "critic-rejected=58, malformed=1, commit-blocked=4, approved=29, unclassified=0",
      ),
      out,
    );
    // The same five from an independent read of the records (T1).
    assert.deepEqual(independentClasses(ws.control), {
      "gate-death": 227,
      "critic-rejected": 58,
      malformed: 1,
      "commit-blocked": 4,
      approved: 29,
    });
    // Per phase: phase 4 is 92 gate deaths and one approval; every phase line has `unclassified`.
    const perPhase = lines.filter((line) => line.startsWith("source classes phase "));
    assert.equal(perPhase.length, 29, "one line per phase of the feature");
    for (const line of perPhase) assert.match(line, /, unclassified=\d+$/);
    assert.ok(
      lines.includes(
        "source classes phase 4: gate-death=92, critic-rejected=0, malformed=0, " +
          "commit-blocked=0, approved=1, unclassified=0",
      ),
    );
    // Per run: every line names its run, and the runs add up to the totals.
    const perRun = lines.filter((line) => line.startsWith("source classes run "));
    assert.ok(perRun.length > 0);
    const sum = { gd: 0, cr: 0, ml: 0, cb: 0, ap: 0, un: 0 };
    for (const line of perRun) {
      const m =
        /^source classes run (run-[0-9a-f-]+|none): gate-death=(\d+), critic-rejected=(\d+), malformed=(\d+), commit-blocked=(\d+), approved=(\d+), unclassified=(\d+)$/.exec(
          line,
        );
      assert.ok(m, line);
      sum.gd += Number(m[2]);
      sum.cr += Number(m[3]);
      sum.ml += Number(m[4]);
      sum.cb += Number(m[5]);
      sum.ap += Number(m[6]);
      sum.un += Number(m[7]);
    }
    assert.deepEqual(sum, { gd: 227, cr: 58, ml: 1, cb: 4, ap: 29, un: 0 });

    // F155-FR-015 — the notices (T2).
    assert.ok(
      lines.includes(
        "notices over the attributed run files: notices=290, red-gate=227, " +
          "red-gate under 400 bytes=219, red-gate with a digest=8",
      ),
      out,
    );
    const noticeLines = lines.filter((line) => line.startsWith("notice: "));
    assert.equal(noticeLines.length, 290, "one row per notice");
    const withDigest = noticeLines
      .filter((line) => line.endsWith(" digest=present"))
      .map((line) => /phase=(\d+) attempt=(\d+)/.exec(line)!.slice(1).join("."));
    assert.deepEqual(withDigest, ["23.20", "24.4", "25.1", "25.3", "27.2", "27.3", "29.1", "29.5"]);
    // A row's bytes are the file's size; a bare notice of the record is 7 lines.
    const p41 = noticeLines.find((line) => line.startsWith("notice: phase=4 attempt=1 "))!;
    const size = statSync(join(ws.control, "features", SLUG, "set-aside/phase4/phase4.1.md")).size;
    assert.match(p41, new RegExp(`kind=gate-failed bytes=${size} lines=7 digest=absent$`));
    const p2320 = noticeLines.find((line) => line.startsWith("notice: phase=23 attempt=20 "))!;
    assert.match(p2320, /bytes=2787 lines=64 digest=present$/, "the ledger's M6 maximum");

    // F155-FR-016 — the frozen runs (M1), each labelled a count.
    assert.ok(
      lines.includes("frozen run: phase=4 length=92 first=1 last=92 compared-by=bytes (count)"),
    );
    assert.ok(
      lines.includes("frozen run: phase=12 length=50 first=1 last=50 compared-by=bytes (count)"),
    );
    assert.ok(
      lines.includes("frozen run: phase=1 length=6 first=1 last=6 compared-by=bytes (count)"),
    );
    assert.ok(
      lines.includes("frozen run: phase=16 length=5 first=2 last=6 compared-by=bytes (count)"),
    );
    for (const line of lines.filter((l) => l.startsWith("frozen run: ")))
      assert.ok(line.endsWith("(count)"), line);

    // F155-FR-017 — the shares (M3, M3a).
    assert.ok(
      lines.includes(
        "share: named failing tests in scope, on the 8 digest-bearing notices: 10 of 25",
      ),
      out,
    );
    assert.ok(
      lines.includes(
        "share: named failing tests not in scope, on the 8 digest-bearing notices: 15 of 25",
      ),
    );
    const bare = lines.filter((line) => line.includes("of the bare notices"));
    assert.equal(bare.length, 3);
    for (const line of bare) assert.match(line, /on the 219 bare red-gate notices: not derivable$/);
    assert.ok(
      lines.includes(
        "share: named failing tests baseline, on the 8 digest-bearing notices: not derivable",
      ),
      "no capture of the base tree exists (BM-1)",
    );
    assert.doesNotMatch(out, /not baseline/i);
    // Approvals per attempt started, and right after a hint (T13: 19 of 87) and a critic rejection.
    assert.ok(lines.includes("share: approvals per attempt started: 29 of 336"));
    assert.ok(lines.includes("share: approvals on the attempt right after a hint: 19 of 87"));
    assert.ok(
      lines.some((line) =>
        /^share: approvals on the attempt right after a critic rejection: \d+ of \d+$/.test(line),
      ),
    );

    // T053 — after the rows of 154.
    const last154 = lines.findLastIndex((line) => line.startsWith("concurrent check time: "));
    const first155 = lines.findIndex((line) => line.startsWith("source classes "));
    assert.ok(last154 >= 0 && first155 > last154, "the rows of 155 follow the rows of 154");

    // F155-FR-018 — no forecast, and no file written.
    assert.doesNotMatch(out, /\b(faster|save|saving|speed-up|will)\b/i);
    assert.deepEqual(treeOf(ws.control), before);
  } finally {
    rmSync(ws.root, { recursive: true, force: true });
  }
});
