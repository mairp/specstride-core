/**
 * T088 — THE BASELINE CAPTURE on FX-155-TAP (spec 155, US3; F155-FR-032, -007;
 * T087 `captureTheBaseline`), driven on the fixture's own tree through
 * `fixture155("tap")` (the stub harness of `tests/inertness/155/helpers.ts`),
 * read from the control plane and the file system, never from what the
 * function says alone.
 *
 *  - a capture of phase 1's declared command on the fixture's base tree
 *    writes `features/001-one/verification/phase1.base.json`: the record
 *    VALIDATES against `specstride.baseline-capture/1`, holds the command's
 *    exit code, and holds the base-tree failure (`fails on the base tree`)
 *    among its failing ids — taken BEFORE any attempt, so the whole fixed
 *    failing set of `fake-tap.mjs` is in it; the WORKSPACE is untouched (its
 *    git status and its working-tree fingerprint are the same before and
 *    after) and the temporary TREE is removed;
 *  - a capture that fails — a directory that is no repository; a command the
 *    runner cannot start — writes NOTHING, answers `not-captured` with its
 *    reason, and leaves no tree;
 *  - inside the run: with the marks on and the capture made to fail (the
 *    worker root cannot be made), the run goes on to its baseline's exit and
 *    the attempt's notice prints `baseline: not captured`.
 *
 * No model is called (stub agents).
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { Ajv2020 } from "ajv/dist/2020.js";
import schema from "@specstride/contracts/schemas/155/baseline-capture.schema.json" with { type: "json" };
import {
  BASELINE_CAPTURE_SCHEMA_ID,
  baselineCapturePathOf,
  captureTheBaseline,
} from "../../src/engine/baseline-capture.ts";
import { workingTreeFingerprint } from "../../src/engine/run-feature.ts";
import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { NOTICE_PATH } from "../../../../tests/inertness/155/baseline.ts";
/** The two failing tests of `fake-tap.mjs` the marks read (its TAP titles, verbatim). */
const OUTSIDE = "vendor/other/outside.test.ts > outside fails";
const BASE = "src/tap/base.test.ts > fails on the base tree";

const validate = new Ajv2020({ allErrors: true, validateFormats: false }).compile(schema);

/** The fixture's declared gate (`stub.json` → `package.json` `test`), as a plan holds it: an absolute executable. */
const TAP_COMMAND = {
  id: "CMD-tap",
  executable: process.execPath,
  args: ["fake-tap.mjs", "--pass-from-pass", "2"],
} as const;
const SEARCH_PATH = process.env.PATH ?? "";

/** The git status of a directory, as text. */
const statusOf = (dir: string): string =>
  spawnSync("git", ["-C", dir, "status", "--porcelain"], { encoding: "utf8" }).stdout;

/** Whether no tree (no directory) lies under the worker root; its own index file may remain. */
const nothingUnder = (dir: string): boolean =>
  !existsSync(dir) ||
  readdirSync(dir, { withFileTypes: true }).every((entry) => !entry.isDirectory());

/** The worker root of a run id under the fixture's private HOME. */
const workerRootOf = (f: ReturnType<typeof fixture155>, runId: string): string =>
  join(f.home, ".specstride", "worker-roots", runId);

test("T088 a capture on FX-155-TAP: the record validates, holds the base-tree failure, leaves the workspace untouched and removes its tree", async () => {
  const f = fixture155("tap");
  try {
    const statusBefore = statusOf(f.work);
    const fingerprintBefore = workingTreeFingerprint(f.work);
    const recordPath = baselineCapturePathOf(f.control, "001-one", 1);
    const outcome = await captureTheBaseline(1, {
      feature: "001-one",
      workdir: f.work,
      controlRoot: f.control,
      runId: "run-t088",
      commands: [{ ...TAP_COMMAND, cwd: f.work }],
      profile: "default",
      searchPath: SEARCH_PATH,
    });
    assert.equal(outcome.captured, "captured", JSON.stringify(outcome));

    // Read back from the control plane, independently.
    assert.ok(existsSync(recordPath), `the record is written: ${recordPath}`);
    const record = JSON.parse(readFileSync(recordPath, "utf8"));
    assert.equal(validate(record), true, JSON.stringify(validate.errors));
    assert.equal(record.schema, BASELINE_CAPTURE_SCHEMA_ID);
    assert.equal(record.phase, 1);
    assert.match(record.baseFingerprint, /^[0-9a-f]{40}$/u);
    assert.ok(!Number.isNaN(Date.parse(record.capturedAt)));
    assert.equal(record.commands.length, 1);
    assert.deepEqual(record.commands[0].commandId, "CMD-tap");
    assert.equal(record.commands[0].exitCode, 1, "the base tree fails the gate");
    // Taken BEFORE any attempt: `.stub/pass` is absent on the base tree, so the
    // whole fixed failing set is the base tree's, the base-tree failure with it.
    assert.deepEqual(record.commands[0].failingTestIds, [
      "src/tap/alpha.test.ts > alpha adds",
      "src/tap/beta.test.ts > beta rounds",
      OUTSIDE,
      BASE,
      "src/tap/flaky.test.ts > fails in a batch, passes alone",
    ]);
    assert.ok(record.commands[0].failingTestIds.includes(BASE), "the base-tree failure is in it");
    assert.equal(outcome.captured === "captured" && outcome.path, recordPath);

    // The workspace is untouched.
    assert.equal(statusOf(f.work), statusBefore, "git status is the same before and after");
    assert.equal(workingTreeFingerprint(f.work), fingerprintBefore, "the tree fingerprint too");
    // The tree is removed; nothing of the worker root remains.
    assert.ok(nothingUnder(workerRootOf(f, "run-t088")), "the worker root holds no tree");
  } finally {
    f.restore();
  }
});

test("T088 a failing capture writes nothing, answers `not-captured`, and leaves no tree", async () => {
  // A directory that is no repository: the snapshot cannot be taken.
  const plain = mkdtempSync(join(tmpdir(), "specstride-t088-plain-"));
  const control = mkdtempSync(join(tmpdir(), "specstride-t088-control-"));
  try {
    const outcome = await captureTheBaseline(1, {
      feature: "001-one",
      workdir: plain,
      controlRoot: control,
      runId: "run-plain",
      commands: [{ ...TAP_COMMAND, cwd: plain }],
      profile: "default",
      searchPath: SEARCH_PATH,
    });
    assert.equal(outcome.captured, "not-captured");
    assert.ok(outcome.captured === "not-captured" && outcome.reason !== "");
    assert.ok(!existsSync(baselineCapturePathOf(control, "001-one", 1)), "no record is written");
  } finally {
    rmSync(plain, { recursive: true, force: true });
    rmSync(control, { recursive: true, force: true });
  }

  // A command the runner cannot start: a one-string argument list only a shell could run.
  const f = fixture155("tap");
  try {
    const outcome = await captureTheBaseline(2, {
      feature: "001-one",
      workdir: f.work,
      controlRoot: f.control,
      runId: "run-t088-nostart",
      commands: [{ id: "CMD-shell", executable: "node fake-tap.mjs", args: [], cwd: f.work }],
      profile: "default",
      searchPath: SEARCH_PATH,
    });
    assert.equal(outcome.captured, "not-captured");
    assert.ok(outcome.captured === "not-captured" && /CMD-shell/u.test(outcome.reason));
    assert.ok(!existsSync(baselineCapturePathOf(f.control, "001-one", 2)), "no record is written");
    assert.ok(nothingUnder(workerRootOf(f, "run-t088-nostart")), "the tree is removed");
    assert.equal(statusOf(f.work), "", "the workspace is untouched");
  } finally {
    f.restore();
  }
});

test("T088 inside the run: a capture that fails gives `not-captured` and the run goes on", async () => {
  const f = fixture155("tap", {
    extraConfig: { "loop.digest.marks": true },
  });
  try {
    // The rulings copy CQ-155-26 answered A (once per base), read by the
    // engine through the harness's seam; without it the switch reads off.
    const rulings = join(f.root, "rulings");
    mkdirSync(rulings);
    const shipped = JSON.parse(
      readFileSync(new URL("../../../contracts/data/rulings-155.json", import.meta.url), "utf8"),
    ) as { rows: Record<string, { answer: string | null; ruledOn: string | null }> };
    writeFileSync(
      join(rulings, "rulings-155.json"),
      JSON.stringify({
        ...shipped,
        rows: { ...shipped.rows, "CQ-155-26": { answer: "A", ruledOn: "2026-12-08" } },
      }),
    );
    // The capture is made to fail: its worker root cannot be made (a file stands there).
    mkdirSync(join(f.home, ".specstride"), { recursive: true });
    writeFileSync(join(f.home, ".specstride", "worker-roots"), "not a directory\n");

    const exit = await f.run({ rulingsRoot: rulings });
    assert.equal(exit, 0, "the run ends as its baseline: attempt 1 red, attempt 2 approved");
    const notices = f.records().filter((record) => NOTICE_PATH.test(record.path));
    const first = notices.find((record) => /phase1\.1\.md$/u.test(record.path));
    assert.ok(first !== undefined, "attempt 1's red-gate notice exists");
    assert.ok(first.text.includes("baseline: not captured"), first.text);
    assert.ok(!first.text.includes("marks: baseline"), "no capture, no baseline mark");
    assert.ok(!/not\s+baseline/iu.test(first.text));
    assert.ok(
      !f.records().some((record) => /phase1\.base\.json$/u.test(record.path)),
      "a failed capture writes no record",
    );
  } finally {
    f.restore();
  }
});
