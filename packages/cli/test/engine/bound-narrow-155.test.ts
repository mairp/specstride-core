/**
 * T066 — LB-3, the narrowing (F155-FR-023, F155-SC-013; T062).
 *
 * On FX-155-BOUND, whose bound is at its minimum (`budget.lever.bound.
 * diagnosticianCalls: 0` in the fixture's configuration), with the switch
 * `budget.lever.bound` on, the stub engine's gate fails on every attempt, so
 * the diagnostician is due on the first rejection. The bound refuses the
 * optional call:
 *
 * - the call is refused: no diagnostician prompt is made (the stub's trace),
 *   and a `specstride.lever-call/1` record `refused-bound` under LB-3 is on
 *   the control plane, validated against the shipped schema;
 * - a warning is written on the output stream, one per refused call;
 * - no pause is entered and nothing is blocked: no event of a pause, no
 *   `blocked` event, no `budget-cap` line, and the run ends at the reject
 *   limit (exit 2) after its three attempts — exactly the attempts and the
 *   end of the run with the switch off.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { Ajv2020 } from "ajv/dist/2020.js";
import leverCallSchema from "@specstride/contracts/schemas/155/lever-call.schema.json" with { type: "json" };

import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { boundLinesOf, leverRecordsOf } from "./bound-155-helpers.ts";

test("T066 LB-3 refuses the optional diagnostician call, writes a warning, enters no pause and the run goes on", async () => {
  const off = fixture155("bound", { captureOutput: true });
  let offAttempts = 0;
  let offExit = 0;
  try {
    offExit = await off.run();
    offAttempts = off.events().filter((event) => event.type === "attempt.ended").length;
  } finally {
    off.restore();
  }

  const f = fixture155("bound", {
    captureOutput: true,
    extraConfig: { "budget.lever.bound": true },
  });
  try {
    const exit = await f.run();
    const output = f.output();
    const events = f.events();

    // The run goes on as before: the same attempts and the same end.
    assert.equal(exit, offExit);
    assert.equal(exit, 2, "the reject limit, not a stop of the bound");
    const attempts = events.filter((event) => event.type === "attempt.ended").length;
    assert.equal(attempts, offAttempts);
    assert.equal(attempts, 3);

    // The bound is declared: one line at launch, with 0 diagnostician calls.
    assert.equal(boundLinesOf(output).length, 1);
    assert.match(boundLinesOf(output)[0] as string, /≤0 diagnostician calls/);

    // The optional call was refused: the diagnostician was never called,
    // although it was due (it is called with the switch off).
    assert.equal(f.prompts().filter((p) => p.role === "diagnostician").length, 0);
    const records = leverRecordsOf(f.records());
    assert.equal(records.length, attempts, "one refused record per rejection");
    const validate = new Ajv2020({ strict: true, allErrors: true }).compile(leverCallSchema);
    for (const record of records) {
      assert.ok(validate(record), JSON.stringify(validate.errors));
      assert.equal(record.schema, "specstride.lever-call/1");
      assert.equal(record.role, "diagnostician");
      assert.equal(record.outcome, "refused-bound");
      assert.equal(record.ruleId, "LB-3");
      assert.deepEqual(record.countsAgainst, { cap: null, bound: 0 });
    }
    assert.deepEqual(
      records.map((record) => record.attempt),
      [1, 2, 3],
    );

    // A warning per refused call, on the output stream.
    const warnings = output.split("\n").filter((line) => line.includes("lever bound LB-3"));
    assert.equal(warnings.length, attempts);
    for (const warning of warnings) {
      assert.match(warning, /is refused .*; the run goes on$/);
    }

    // No pause, nothing blocked.
    assert.deepEqual(
      events.filter((event) => /pause|blocked|budget|wait/i.test(event.type)),
      [],
    );
    assert.equal(/paused|blocked:|budget-cap/i.test(output), false);
  } finally {
    f.restore();
  }
});
