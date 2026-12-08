/**
 * T056 — with `loop.rejections.reportRows` on, the `--json` output of `report` validates
 * against `specstride.report-rows-155/1` (`packages/contracts/schemas/155/report-rows-155.schema.json`;
 * F155-FR-008).
 *
 * On the frozen workspace of feature 153 (FX-155-REPLAY), the one JSON document is
 * validated with Ajv (draft 2020-12, strict). Its values are those of the terse rows
 * (T054). The validator is also shown to reject documents that break the schema (a
 * share labelled other than `share`, a frozen run labelled other than `count`, a key
 * the schema does not hold), so the validation is not vacuous.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import schema155 from "@specstride/contracts/schemas/155/report-rows-155.schema.json" with { type: "json" };
import { SWITCH, report155, workspace155 } from "./rows-155-helpers.ts";

type Doc155 = {
  schema: string;
  feature: string;
  runFiles: { read: string[]; skipped: { file: string; reason: string; ruleId: string }[] };
  classes: { scope: string; [field: string]: unknown }[];
  notices: {
    phase: number;
    attempt: number;
    bytes: number;
    lines: number;
    digestPresent: boolean;
  }[];
  frozenRuns: {
    phase: number;
    length: number;
    firstOrdinal: number;
    lastOrdinal: number;
    label: string;
  }[];
  shares: { name: string; value: unknown; label: string }[];
};

test("T056 the --json output validates against specstride.report-rows-155/1", () => {
  const ws = workspace155();
  try {
    const { exit, out, err } = report155(ws, { [SWITCH]: "on" }, ["--json"]);
    assert.equal(exit, 0, err);
    // Exactly one JSON document and nothing else.
    const doc = JSON.parse(out) as Doc155;
    const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema155);
    assert.ok(validate(doc), JSON.stringify(validate.errors, null, 2));
    assert.equal(doc.schema, "specstride.report-rows-155/1");
    assert.equal(doc.feature, "153-loop-feedback-speed");

    // The values are those of the terse rows (T054).
    assert.equal(doc.runFiles.read.length, 31);
    assert.deepEqual(
      doc.runFiles.skipped.map((s) => [s.reason, s.ruleId]),
      [
        ["unattributable", "RA-0"],
        ["hash-alone", "RA-4"],
        ["hash-alone", "RA-4"],
      ],
    );
    assert.deepEqual(doc.classes[0], {
      scope: "attributed run files",
      gateDeath: 227,
      criticRejected: 58,
      malformed: 1,
      commitBlocked: 4,
      approved: 29,
      unclassified: 0,
    });
    assert.equal(doc.classes.filter((c) => c.scope.startsWith("phase ")).length, 29);
    assert.ok(doc.classes.some((c) => c.scope.startsWith("run run-")));
    assert.equal(doc.notices.length, 290);
    assert.equal(doc.notices.filter((n) => n.digestPresent).length, 8);
    assert.deepEqual(
      doc.frozenRuns.filter((r) => r.phase === 4 || r.phase === 12),
      [
        { phase: 4, length: 92, firstOrdinal: 1, lastOrdinal: 92, label: "count" },
        { phase: 12, length: 50, firstOrdinal: 1, lastOrdinal: 50, label: "count" },
      ],
    );
    const inScope = doc.shares.find((s) => s.name.startsWith("named failing tests in scope"));
    assert.deepEqual(inScope?.value, { numerator: 10, denominator: 25 });
    assert.ok(doc.shares.some((s) => s.value === "not derivable"));
    assert.ok(doc.shares.every((s) => s.label === "share"));
    assert.doesNotMatch(out, /not baseline/i);

    // The validator is not vacuous: each broken copy is refused.
    const broken: Doc155[] = [
      { ...doc, shares: [{ ...doc.shares[0]!, label: "forecast" }] },
      { ...doc, frozenRuns: [{ ...doc.frozenRuns[0]!, label: "hours" }] },
      { ...doc, shares: [{ ...doc.shares[0]!, value: "not baseline" }] },
      { ...(doc as object), rows: [] } as unknown as Doc155,
    ];
    for (const copy of broken) assert.equal(validate(copy), false);
  } finally {
    rmSync(ws.root, { recursive: true, force: true });
  }
});
