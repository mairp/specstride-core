/**
 * T067 — LB-4, the hard ceiling (F155-FR-020; T062).
 *
 * On FX-155-BOUND with the switch `budget.lever.bound` on, the bound at 1
 * diagnostician call per rejected attempt, and a HARD ceiling on the `calls`
 * dimension at role scope (`budget.role.diagnostician.calls: 1`), the stub
 * critic rejects each attempt with another task UNMET, so the diagnostician —
 * an optional call — is due again on the second rejection:
 *
 * - the first due call is inside the bound and the ceiling: it is made and
 *   recorded (`called`, LB-2);
 * - the second due call meets the hard ceiling: LB-4 refuses it (`refused-bound`)
 *   and the run ends through the EXISTING `budget-cap` path — the `blocked`
 *   event with the reason `budget-cap` and what the run needs, the exit and the
 *   stop reason of the row of annex E §E.2 (4, `wall_budget`) — and no further
 *   attempt starts past the ceiling;
 * - the run is resumable: the lever ledger is on the control plane, so once the
 *   ceiling is raised a relaunch continues with the same counts — the refused
 *   call is now inside the ceiling, the diagnostician is called, and the run
 *   goes on to its reject limit with no `blocked` event.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { Ajv2020 } from "ajv/dist/2020.js";
import leverCallSchema from "@specstride/contracts/schemas/155/lever-call.schema.json" with { type: "json" };
import { blockedReasonRow } from "@specstride/contracts/state/blocked-reasons";

import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { leverRecordsOf, setUserConfigKey } from "./bound-155-helpers.ts";

const TASKS =
  "# Tasks\n\n" +
  "## Phase 1: Bound\n" +
  "<!-- specstride: depends-on: [] scope: src/bound/ -->\n\n" +
  "- [ ] T001 Write `src/bound/bound.ts`\n" +
  "- [ ] T002 Write its test\n";

test("T067 LB-4 at a hard ceiling ends through the budget-cap path, and the run is resumable", async () => {
  const f = fixture155("bound", {
    captureOutput: true,
    extraConfig: {
      "budget.lever.bound": true,
      "budget.lever.bound.diagnosticianCalls": 1,
      "budget.role.diagnostician.calls": 1,
    },
    criticRejectsAlternately: true,
    tasks: TASKS,
    gatePasses: true,
  });
  try {
    // --- the run that meets the ceiling -----------------------------------
    const exit = await f.run();
    const row = blockedReasonRow("budget-cap");
    assert.ok(row !== undefined, "`budget-cap` is a blocked reason of annex E §E.2");
    assert.equal(exit, row.engineExit);
    assert.equal(exit, 4);
    const events = f.events();
    const blocked = events.filter((event) => event.type === "blocked");
    assert.equal(blocked.length, 1);
    assert.equal(blocked[0]?.data.reason, "budget-cap");
    assert.match(String(blocked[0]?.data.needs), /raise it and run resume/);
    assert.match(f.output(), new RegExp(`DIGEST exit=4 stop=${row.stopReason} `));

    // Every optional call was refused first; no further attempt started.
    const roles = f.prompts().map((p) => p.role);
    assert.deepEqual(roles, ["proposer", "critic", "diagnostician", "proposer", "critic"]);
    assert.equal(events.filter((event) => event.type === "attempt.ended").length, 2);
    assert.match(f.output(), /lever bound LB-4|budget-cap/);

    // The ledger of the kind `lever`: the call made, the call refused.
    const validate = new Ajv2020({ strict: true, allErrors: true }).compile(leverCallSchema);
    const records = leverRecordsOf(f.records());
    assert.deepEqual(
      records.map((r) => [
        r.attempt,
        r.outcome,
        r.ruleId,
        r.countsAgainst.cap,
        r.countsAgainst.bound,
      ]),
      [
        [1, "called", "LB-2", null, 1],
        [2, "refused-bound", "LB-4", 1, 0],
      ],
    );
    for (const record of records) assert.ok(validate(record), JSON.stringify(validate.errors));

    // --- the resume: the ceiling raised, the run continues -----------------
    setUserConfigKey(f.home, "budget.role.diagnostician.calls", 3);
    const exit2 = await f.run(undefined, ["--reset-counts"]);
    assert.equal(exit2, 2, "the resumed run goes on to its reject limit");
    assert.equal(
      f.events().filter((event) => event.type === "blocked").length,
      blocked.length,
      "no further budget-cap: the one blocked event is the first run's",
    );
    assert.equal(
      f.events().filter((event) => event.type === "attempt.ended").length,
      events.filter((event) => event.type === "attempt.ended").length + 1,
      "the resumed run starts the attempt the ceiling stopped",
    );
    const roles2 = f.prompts().map((p) => p.role);
    assert.equal(
      roles2.filter((role) => role === "diagnostician").length,
      2,
      "the diagnostician is called once more after the raise",
    );
    const records2 = leverRecordsOf(f.records());
    assert.equal(records2.length, 3);
    assert.deepEqual(
      [records2[2]?.outcome, records2[2]?.ruleId, records2[2]?.countsAgainst.bound],
      ["called", "LB-2", 1],
    );
    for (const record of records2) assert.ok(validate(record), JSON.stringify(validate.errors));
  } finally {
    f.restore();
  }
});
