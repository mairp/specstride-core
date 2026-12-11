/**
 * T055 — with `loop.rejections.reportRows` off, and under `parity`, none of the rows of
 * spec 155 is printed (F155-FR-001; data-model.md D1: "Under `parity` the rows are
 * absent").
 *
 * On the frozen workspace of feature 153 (FX-155-REPLAY), `report` is called:
 * - with the switch unset (its default `off`) and asked `off`: none of the rows,
 *   in the terse form or in `--json` (the document stays `specstride.report-rows/1`);
 * - under the `parity` profile, through the environment (`SPECSTRIDE_PROFILE=parity`) and
 *   through the workdir's project file (`profile: parity`), each with the switch ASKED
 *   ON: none of the rows, and `--json` is not the rows' document;
 * - as a control, with the switch on: the rows are there. The absence above is
 *   therefore the switch's doing, not a reader that prints nothing.
 * The reader's fix (the run files read and skipped, T041) is a delivery and stays on
 * in every case.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SWITCH, report155, workspace155 } from "./rows-155-helpers.ts";

/** Every line the rows of spec 155 print begins with one of these. */
const ROW_PREFIXES = [
  "source classes ",
  "notices over ",
  "notices phase ",
  "notices run ",
  "notice: ",
  "frozen run: ",
  "share: ",
] as const;

function rows155In(out: string): readonly string[] {
  return out.split("\n").filter((line) => ROW_PREFIXES.some((prefix) => line.startsWith(prefix)));
}

test("T055 the control: with the switch on the rows are printed", () => {
  const ws = workspace155();
  try {
    const { exit, out } = report155(ws, { [SWITCH]: "on" });
    assert.equal(exit, 0);
    assert.ok(rows155In(out).length > 300, "the rows are there with the switch on");
  } finally {
    rmSync(ws.root, { recursive: true, force: true });
  }
});

test("T055 the switch off (unset, its default, and asked off): none of the rows", () => {
  const ws = workspace155();
  try {
    for (const value of [undefined, "off"]) {
      const { exit, out } = report155(ws, { [SWITCH]: value });
      assert.equal(exit, 0);
      assert.deepEqual(rows155In(out), [], `switch ${String(value)}: no row of 155`);
      // The reader's fix is a delivery: the run files are still named.
      assert.match(
        out,
        /^totals counted over: 31 attributed run files of 153-loop-feedback-speed, 3 skipped$/m,
      );
      assert.match(out, /^attempts started: 336$/m);
      const json = report155(ws, { [SWITCH]: value }, ["--json"]);
      const doc = JSON.parse(json.out) as { schema: string };
      assert.equal(doc.schema, "specstride.report-rows/1");
      assert.doesNotMatch(json.out, /report-rows-155|gateDeath|frozenRuns/);
    }
  } finally {
    rmSync(ws.root, { recursive: true, force: true });
  }
});

test("T055 under `parity` (environment), with the switch asked on: none of the rows", () => {
  const ws = workspace155();
  try {
    const { exit, out } = report155(ws, { [SWITCH]: "on", SPECSTRIDE_PROFILE: "parity" });
    assert.equal(exit, 0);
    assert.deepEqual(rows155In(out), []);
    const json = report155(ws, { [SWITCH]: "on", SPECSTRIDE_PROFILE: "parity" }, ["--json"]);
    assert.equal((JSON.parse(json.out) as { schema: string }).schema, "specstride.report-rows/1");
  } finally {
    rmSync(ws.root, { recursive: true, force: true });
  }
});

test("T055 under `parity` (the workdir's project file), with the switch asked on: none of the rows", () => {
  const ws = workspace155();
  try {
    writeFileSync(join(ws.workdir, "specstride.yaml"), "profile: parity\n");
    const { exit, out } = report155(ws, { [SWITCH]: "on" });
    assert.equal(exit, 0);
    assert.deepEqual(rows155In(out), []);
    const json = report155(ws, { [SWITCH]: "on" }, ["--json"]);
    assert.equal((JSON.parse(json.out) as { schema: string }).schema, "specstride.report-rows/1");
  } finally {
    rmSync(ws.root, { recursive: true, force: true });
  }
});
