/**
 * T198 — DEGRADE (spec 155, F155-FR-007: "A failed part of this feature (a
 * digest that cannot be built, a baseline not captured, a report row that
 * cannot be derived, a check that cannot read the model) MUST degrade: the
 * as-is output is kept and the reason recorded, and a run is never stopped
 * by it"; anchors V, F153-FR-016, F154-FR-004).
 *
 * Four parts, each made to fail, each read from what it left:
 *
 *  1. A DIGEST THAT CANNOT BE BUILT keeps the frame and the placeholder: the
 *     notice builder over failed commands whose streams cannot be read
 *     (the summary throws) gives `undefined`, and the notice keeps its
 *     heading, `## What actually failed`, B-1145's placeholder
 *     `(failure digest unavailable — read the evidence document below)`, the
 *     references and the closing sentence; the gate that could not run
 *     (code 3) gives the same.
 *  2. A BASELINE NOT CAPTURED prints `not captured`: inside a real run of
 *     the stub engine on `tests/fixtures/155/tap/` with `loop.digest.marks`
 *     on, the capture is made to fail (its worker root cannot be made); the
 *     notice prints `baseline: not captured`, no record is written, and THE
 *     RUN GOES ON to its baseline end (attempt 1 red, attempt 2 approved,
 *     exit 0).
 *  3. A REPORT ROW THAT CANNOT BE DERIVED prints "not derivable": the shares
 *     of the bare notices of the frozen copy of feature 153 (no digest), in
 *     the report's `--json` document and its terse lines; never "not baseline".
 *  4. A SLICE CHECK THAT CANNOT READ THE MODEL records `unchecked`: SX-6 with
 *     its reason, no finding, nothing refused.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  SUMMARY_UNAVAILABLE,
  WHAT_FAILED_HEADING,
} from "../../../packages/verification/src/gate/feedback.ts";
import {
  REDACTOR_UNAVAILABLE_MARK,
  checkOutputPortOf,
  redGateFeedbackOf,
  type FailedGateCommand,
} from "../../../packages/cli/src/engine/gate-feedback.ts";
import { failingTestIdsOf } from "../../../packages/verification/src/summary/failing-test-ids.ts";
import { sliceCheckOf } from "../../../packages/core/src/slice-check/slice-check.ts";
import { fixture155 } from "../../inertness/155/helpers.ts";
import {
  report155,
  SWITCH,
  workspace155,
} from "../../../packages/cli/test/inspect/rows-155-helpers.ts";
import { REPO } from "./phase-20-helpers.ts";

const NOTICE_PATH = /\/features\/001-one\/(?:feedback|set-aside\/phase\d+)\/phase\d+\.\d+\.md$/u;

/** A failed command whose streams are unreadable: every read throws. */
const UNREADABLE: FailedGateCommand = {
  commandId: "CMD-unreadable",
  exitCode: 1,
  signal: null,
  passed: false,
  stdout: () => {
    throw new Error("EIO: the stream cannot be read");
  },
  stderr: () => {
    throw new Error("EIO: the stream cannot be read");
  },
} as unknown as FailedGateCommand;

test("T198 a digest that cannot be built keeps the frame and the placeholder", () => {
  const base = {
    phase: 1,
    plan: "plan",
    record: "record",
    ingress: checkOutputPortOf({ out: () => {}, err: () => {} } as never, 1_000_000),
  } as const;
  // The summary cannot be produced: the streams throw.
  const broken = redGateFeedbackOf({
    ...base,
    gateResultCode: 10,
    commands: () => [UNREADABLE],
    markerVocabulary: "v2",
    marks: { baseline: "not-captured", writeScopes: ["src/tap/"] },
  });
  assert.ok(broken.includes(WHAT_FAILED_HEADING), "the section's heading stands");
  assert.ok(broken.includes(SUMMARY_UNAVAILABLE), "B-1145's placeholder stands");
  assert.ok(broken.includes("## References"), "the references stand");
  assert.ok(
    broken.includes("The phase cannot be approved solely from the proposer or critic claim."),
    "the closing sentence stands",
  );
  assert.ok(
    /What actually failed[\s\S]*## References/u.test(broken),
    "in order: section, then references",
  );
  // The digest of such a notice names no test and says so.
  const digest = failingTestIdsOf(broken);
  assert.equal(digest.digestPresent, false);
  // The gate that could not run (code 3): the same frame, the same placeholder.
  const couldNotRun = redGateFeedbackOf({
    ...base,
    gateResultCode: 3,
    commands: () => [],
  });
  assert.ok(couldNotRun.includes(SUMMARY_UNAVAILABLE));
  assert.ok(couldNotRun.includes(WHAT_FAILED_HEADING));
  // A dropping ingress is not a stop either: the mark stands and the frame stays (T074's path).
  const dropped = redGateFeedbackOf({
    ...base,
    gateResultCode: 10,
    ingress: checkOutputPortOf(
      {
        out: () => {
          throw new Error("redactor unavailable");
        },
        err: () => {
          throw new Error("redactor unavailable");
        },
      } as never,
      1_000_000,
    ),
    commands: () => [
      {
        commandId: "CMD-dropped",
        exitCode: 1,
        signal: null,
        passed: false,
        stdout: () => "FAILED src/tap/alpha.test.ts > adds\n",
        stderr: () => "",
      } as unknown as FailedGateCommand,
    ],
  });
  assert.ok(dropped.includes(WHAT_FAILED_HEADING));
  assert.ok(dropped.includes(SUMMARY_UNAVAILABLE) || dropped.includes(REDACTOR_UNAVAILABLE_MARK));
});

test("T198 a baseline not captured prints `not captured`, and the run is not stopped by it", async () => {
  const f = fixture155("tap", { extraConfig: { "loop.digest.marks": true } });
  try {
    // The ruling copy CQ-155-26 answered A, read through the harness's seam.
    const rulings = join(f.root, "rulings");
    mkdirSync(rulings);
    const shipped = JSON.parse(
      readFileSync(join(REPO, "packages/contracts/data/rulings-155.json"), "utf8"),
    ) as { schema: string; rows: Record<string, unknown> };
    writeFileSync(
      join(rulings, "rulings-155.json"),
      JSON.stringify({
        ...shipped,
        rows: { ...shipped.rows, "CQ-155-26": { answer: "A", ruledOn: "2026-12-10" } },
      }),
    );
    // The capture is made to fail: its worker root cannot be made (a file stands there).
    mkdirSync(join(f.home, ".specstride"), { recursive: true });
    writeFileSync(join(f.home, ".specstride", "worker-roots"), "not a directory\n");

    const exit = await f.run({ rulingsRoot: rulings } as never);
    assert.equal(exit, 0, "the run ends as its baseline: attempt 1 red, attempt 2 approved");
    assert.deepEqual(f.commits(), ["init", "specstride: phase 1 approved — Tap"]);
    const notices = f.records().filter((record) => NOTICE_PATH.test(record.path));
    const first = notices.find((record) => /phase1\.1\.md$/u.test(record.path));
    assert.ok(first !== undefined, "attempt 1's red-gate notice exists");
    assert.ok(first.text.includes("baseline: not captured"), first.text);
    assert.ok(!first.text.includes("marks: baseline"), "no capture, no baseline mark");
    assert.ok(!/not\s+baseline/iu.test(first.text), "never the words `not baseline`");
    assert.ok(
      !f.records().some((record) => /phase1\.base\.json$/u.test(record.path)),
      "a failed capture writes no record",
    );
    // The run's own record of the degradation is the notice's line; the
    // capture's `reason` (why the tree could not be made) is returned by
    // `captureTheBaseline` (T088) and is NOT written to any record or line of
    // the run — stated in the evidence as a finding for the owner, not claimed.
  } finally {
    f.restore();
  }
});

test("T198 a report row that cannot be derived prints `not derivable`, never `not baseline`", () => {
  const ws = workspace155();
  const json = report155(ws, { [SWITCH]: "on" }, ["--json"]);
  assert.equal(json.exit, 0, json.err);
  const terse = report155(ws, { [SWITCH]: "on" });
  assert.equal(terse.exit, 0, terse.err);
  assert.match(terse.out, /not derivable/u, "the terse rows print `not derivable`");
  assert.ok(
    (json.out.match(/not derivable/gu) ?? []).length >= 1,
    "the JSON rows hold `not derivable`",
  );
  assert.doesNotMatch(terse.out + json.out, /not baseline/iu);
});

test("T198 a slice check that cannot read the model records `unchecked` with its reason and refuses nothing", () => {
  const result = sliceCheckOf(1, {
    phase: 1,
    modelReadable: false,
    modelUnreadableReason: "specs/001-slice/tasks.md: the canonical model refused the text",
    expectedResult: { status: "declared", field: "expectedExit" },
    // A slice that would otherwise be refused twice over: still nothing is refused.
    tasks: [
      {
        id: "T001",
        line: 7,
        path: "specs/001-slice/tasks.md",
        writeScope: ["src/slice/"],
        declaredExpectedExit: 1,
        proseAsksForFailingTests: true,
        namedPaths: [{ path: "src/slice/absent.ts", exists: false }],
        oracles: [],
      },
    ],
    verificationDeclarations: [],
  });
  assert.deepEqual(result.ruleIds, ["SX-6"]);
  assert.deepEqual(result.findings, [], "no finding refuses anything");
  assert.equal(result.unchecked.length, 1);
  assert.equal(result.unchecked[0]!.check, "model");
  assert.match(result.unchecked[0]!.reason, /canonical model refused/u);
});
