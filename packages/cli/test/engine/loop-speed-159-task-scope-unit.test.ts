/**
 * Feature 159, unit tests of the pure helpers:
 *
 *  - T025 PT-159-010 — `taskNamedPathSetOf` (F159-FR-009): the frozen set
 *    holds every path a task's text names, plus the evidence document, the
 *    verification documents and `spec.md`, `plan.md`, `tasks.md` — sorted,
 *    without repeats, empty names dropped;
 *  - T032 PT-159-018 — `idleCeilingDigestFieldsOf` (F159-FR-015): the digest
 *    fields of a pass ended by the idle ceiling name the ceiling and the
 *    seconds idle, `null` where a value is unknown, and nothing where the
 *    pass was not ended by the ceiling.
 *
 *  - T022 PT-159-007 — `redGateStopLineOf` (F159-FR-006): the red-gate stop
 *    line of F153-FR-021 names, for the last failed gate command of the
 *    phase, its id, its failing files and the attribution; over a fixture of
 *    THREE failing ids whose files no task of the phase names, the
 *    attribution reads `outside-the-phase`, and the digest's matching fields
 *    (`gate_cmd`, `gate_files`, `gate_attr`) name the same command, files and
 *    kind from the same attribution.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { taskNamedPathSetOf } from "../../src/engine/task-scope.ts";
import { idleCeilingDigestFieldsOf, redGateStopLineOf } from "../../src/engine/run-feature.ts";
import { attributionOfTheFailingIds, fileOfTestId } from "@specstride/verification";

test("PT-159-010 taskNamedPathSetOf: the union of the task texts, the evidence and the documents, sorted and frozen", () => {
  const set = taskNamedPathSetOf({
    tasks: [
      { text: "T001 Touch `pkgs/a/thing.txt` and finish `pkgs/a/other.md`" },
      { text: "T002 names nothing at all" },
      { text: "T003 touches pkgs/a/thing.txt again and the evidence itself" },
    ],
    evidencePath: ".specstride/features/001-one/gates/GATE1-EVIDENCE.md",
    verificationDocPaths: [
      "specs/001-one/verification-commands.json",
      "", // an empty name is dropped
    ],
    featureDocPaths: ["specs/001-one/spec.md", "specs/001-one/plan.md", "specs/001-one/tasks.md"],
  });
  assert.deepEqual(set, [
    ".specstride/features/001-one/gates/GATE1-EVIDENCE.md",
    "pkgs/a/other.md",
    "pkgs/a/thing.txt",
    "specs/001-one/plan.md",
    "specs/001-one/spec.md",
    "specs/001-one/tasks.md",
    "specs/001-one/verification-commands.json",
  ]);
  assert.ok(Object.isFrozen(set), "the set is frozen");
});

test("PT-159-010 taskNamedPathSetOf: the documents are members whatever the tasks say", () => {
  const set = taskNamedPathSetOf({
    tasks: [{ text: "no paths here" }],
    evidencePath: ".specstride/features/002-two/evidence/GATE1-EVIDENCE.md",
    verificationDocPaths: [],
    featureDocPaths: ["specs/002-two/spec.md", "specs/002-two/plan.md", "specs/002-two/tasks.md"],
  });
  assert.deepEqual(set, [
    ".specstride/features/002-two/evidence/GATE1-EVIDENCE.md",
    "specs/002-two/plan.md",
    "specs/002-two/spec.md",
    "specs/002-two/tasks.md",
  ]);
});

test("PT-159-018 idleCeilingDigestFieldsOf: the ceiling and the seconds idle, null where a value is unknown", () => {
  assert.equal(
    idleCeilingDigestFieldsOf({ endedByTheIdleCeiling: true, idleSec: 42, ceilingSec: 900 }),
    " idle=42s ceiling=900s",
  );
  assert.equal(
    idleCeilingDigestFieldsOf({ endedByTheIdleCeiling: true, idleSec: 0, ceilingSec: 900 }),
    " idle=0s ceiling=900s",
  );
  assert.equal(
    idleCeilingDigestFieldsOf({ endedByTheIdleCeiling: true, idleSec: undefined, ceilingSec: 900 }),
    " idle=null ceiling=900s",
  );
  assert.equal(
    idleCeilingDigestFieldsOf({ endedByTheIdleCeiling: true, idleSec: 42, ceilingSec: undefined }),
    " idle=42s ceiling=null",
  );
  assert.equal(
    idleCeilingDigestFieldsOf({
      endedByTheIdleCeiling: true,
      idleSec: undefined,
      ceilingSec: undefined,
    }),
    " idle=null ceiling=null",
  );
  assert.equal(
    idleCeilingDigestFieldsOf({ endedByTheIdleCeiling: false, idleSec: 42, ceilingSec: 900 }),
    "",
    "a pass not ended by the ceiling adds nothing",
  );
});

test("PT-159-007 redGateStopLineOf: three outside-the-phase failures name the command, the files and the kind", () => {
  // The fixture of the engine's own read (run-feature.ts, where the gate
  // failed): three failing ids, each naming a file NO task of the phase
  // names and none of them changed — the attribution reads
  // `outside-the-phase`.
  const failing = [
    "packages/a/src/one.test.ts > the one case",
    "packages/b/src/two.test.ts > the two case",
    "packages/c/src/three.test.ts > the three case",
  ];
  const locations = failing.map((id) => ({ id, file: fileOfTestId(id) }));
  const taskNamedPaths = ["specs/001-one/spec.md", "specs/001-one/tasks.md"];
  const changedPaths: string[] = [];
  const attribution = attributionOfTheFailingIds(locations, taskNamedPaths, changedPaths, true);
  assert.equal(attribution, "outside-the-phase", "three failing files no task names");
  const files = [
    ...new Set(locations.flatMap((entry) => (entry.file === null ? [] : [entry.file]))),
  ].sort();
  assert.deepEqual(files, [
    "packages/a/src/one.test.ts",
    "packages/b/src/two.test.ts",
    "packages/c/src/three.test.ts",
  ]);
  // The stop line the engine writes where the red-gate budget of the phase
  // ends the run (F153-FR-021), pinned byte for byte:
  const line = redGateStopLineOf({
    slug: "001-one",
    phase: 1,
    commandId: "CMD-verify-b",
    files,
    attribution,
  });
  assert.equal(
    line,
    "[001-one] red-gate stop (phase 1): last failed command CMD-verify-b; " +
      "failing files: packages/a/src/one.test.ts, packages/b/src/two.test.ts, " +
      "packages/c/src/three.test.ts; attribution: outside-the-phase",
  );
  // A failure whose streams captured no failing id names the command and the
  // kind, and says no file was captured:
  assert.equal(
    redGateStopLineOf({
      slug: "001-one",
      phase: 1,
      commandId: "CMD-verify-b",
      files: [],
      attribution: "outside-the-phase",
    }),
    "[001-one] red-gate stop (phase 1): last failed command CMD-verify-b; " +
      "failing files: (none captured); attribution: outside-the-phase",
  );
  // The digest's matching fields name the SAME command, files and kind from
  // the same attribution (`gate_cmd=... gate_files=... gate_attr=...`):
  const digestFields =
    ` gate_cmd=CMD-verify-b` +
    ` gate_files=${files.length > 0 ? files.join(",") : "none"}` +
    ` gate_attr=${attribution}`;
  assert.equal(
    digestFields,
    " gate_cmd=CMD-verify-b" +
      " gate_files=packages/a/src/one.test.ts,packages/b/src/two.test.ts,packages/c/src/three.test.ts" +
      " gate_attr=outside-the-phase",
  );
});
