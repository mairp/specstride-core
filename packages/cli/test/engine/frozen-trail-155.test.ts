/**
 * T112 — THE TRAIL OF THE FROZEN-SIGNATURE STOP (spec 155, US4; F155-FR-040,
 * -008; data-model.md D7) on FX-155-FROZEN, with `loop.stop.frozenSignature`
 * on under trial rulings.
 *
 * The trail `features/<slug>/stops/phase<N>.json` (`specstride.frozen-streak/1`)
 * is read back from the control plane — the durable record, not what the
 * engine said — and it:
 *
 *  - validates against the schema of D7 (`packages/contracts/schemas/155/`),
 *    byte for byte the spec's proposal;
 *  - holds the fields of D7: the phase, the key (the failing ids with the exit
 *    codes), K, the first and last ordinal of the streak, the decisions
 *    `amend`, `split`, `refuse`, one gist line per attempt of the streak in
 *    the form of F101-FR-014's rejection trail, the outcome `blocked`, the
 *    stop reason CQ-155-02 ruled and the rule id `FS-2`;
 *  - is written BEFORE the phase outcome returns: the file's time is not
 *    after the `phase.ended` event of the blocked phase;
 *  - carries the marks per failing id where `loop.digest.marks` is on, and
 *    none where it is off (D7: `marks` is required only under the switch).
 */
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { Ajv2020 } from "ajv/dist/2020.js";

import schema from "@specstride/contracts/schemas/155/frozen-streak.schema.json" with { type: "json" };

import {
  ENDED_BY_THE_STOP,
  FROZEN_SIGNATURE_RULINGS,
  endLinesOf,
  frozenFixture,
  noticesOf,
  trailOf,
  trailPathOf,
} from "./frozen-155-helpers.ts";

const validate = new Ajv2020({ allErrors: true, validateFormats: false }).compile(schema);

/** The failing test of FX-155-FROZEN's phase 1, as the TAP line names it. */
const FAILING_ID = "src/frozen/stuck.test.ts > never passes";

test("T112 the trail validates and holds the fields of data-model.md D7", async () => {
  const f = frozenFixture("frozen");
  try {
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit, 2);
    // The durable record, read back from the control plane.
    const trail = trailOf(f, 1);
    assert.ok(trail !== undefined, `the trail ${trailPathOf(1)} is on the control plane`);
    assert.ok(trail.path.endsWith(trailPathOf(1)), trail.path);
    assert.equal(trail.record.schema, "specstride.frozen-streak/1");
    assert.equal(validate(trail.record), true, JSON.stringify(validate.errors));
    // The fields of D7.
    assert.equal(trail.record.phase, 1);
    assert.deepEqual(trail.record.key, { failingTestIds: [FAILING_ID], exitCodes: [1] });
    assert.equal(trail.record.k, 3, "K through the narrowing reader (F155-FR-036)");
    assert.equal(trail.record.firstOrdinal, 1);
    assert.equal(trail.record.lastOrdinal, 3);
    assert.deepEqual(trail.record.decisions, ["amend", "split", "refuse"]);
    assert.equal(
      trail.record.outcome,
      "blocked",
      "the phase outcome is the existing member `blocked` (F155-FR-038)",
    );
    assert.equal(trail.record.stopReason, "frozen_signature", "CQ-155-02 A (the trial ruling)");
    assert.equal(trail.record.ruleId, "FS-2");
    assert.equal(trail.record.marks, undefined, "no marks where `loop.digest.marks` is off");
    // One gist line per attempt of the streak, in F101-FR-014's form
    // (`attempt <ordinal>: <gist>`), the gist being the notice's own (F101-FR-019).
    const trailLines = trail.record.trail as string[];
    assert.equal(trailLines.length, 3);
    assert.deepEqual(
      trailLines.map((line) => /^attempt (\d+): /u.exec(line)?.[1]),
      ["1", "2", "3"],
    );
    const notices = noticesOf(f, 1);
    for (const [index, line] of trailLines.entries()) {
      assert.ok(line.length <= 160, `gist line ${String(index)} is cut (${line.length})`);
      assert.ok(
        line.includes("verification gate failed"),
        `the gist is the notice's first line that says what is not met: ${line}`,
      );
      assert.ok(notices[index] !== undefined, "one line per notice of the streak");
    }
    // The same streak the engine's line names.
    assert.deepEqual(endLinesOf(f.output()), [
      "phase 1 ended by the frozen-signature stop (FS-2): 3 consecutive equal gate failures, attempts 1–3; not approved",
      "DIGEST exit=2 stop=frozen_signature cost_usd=<n> commits_blocked=0",
    ]);
    assert.ok(f.output().includes(trailPathOf(1)), "the blocked line names the trail's path");
    // Only the frozen phase has a trail.
    assert.equal(trailOf(f, 2), undefined);
    assert.equal(
      f.records().filter((record) => /\/stops\//u.test(record.path)).length,
      1,
      "one trail, written once",
    );
    // Written BEFORE the phase outcome returns: the file's time is not after
    // the `phase.ended` event of the blocked phase (the outcome's own record).
    const ended = f
      .events()
      .find((event) => event.type === "phase.ended" && event.data.phase === 1);
    assert.ok(ended !== undefined);
    assert.equal(ended.data.outcome, "blocked");
    const written = Math.floor(statSync(join(f.home, trail.path.replace(/^\.\./u, ""))).mtimeMs);
    assert.ok(
      written <= Date.parse(ended.at ?? ""),
      `the trail (${String(written)}) is written before the outcome returns (${ended.at ?? ""})`,
    );
  } finally {
    f.restore();
  }
});

test("T112 with `loop.digest.marks` on the trail carries the marks per failing id", async () => {
  // The marks need their own ruling (CQ-155-26 A), as `marks-155-helpers.ts` gives it.
  const f = frozenFixture("frozen", {
    extraConfig: { "loop.digest.marks": true },
    answers: {
      ...Object.fromEntries(FROZEN_SIGNATURE_RULINGS.map((row) => [row, "A"])),
      "CQ-155-26": "A",
    },
  });
  try {
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit, 2);
    const trail = trailOf(f, 1);
    assert.ok(trail !== undefined);
    assert.equal(validate(trail.record), true, JSON.stringify(validate.errors));
    const marks = trail.record.marks as Record<string, readonly string[]> | undefined;
    assert.ok(marks !== undefined, "the marks stand on the trail where the switch is on (D7)");
    assert.deepEqual(Object.keys(marks), [FAILING_ID], "per failing id, as printed");
    for (const [id, held] of Object.entries(marks)) {
      assert.ok(Array.isArray(held), `${id}: an array of marks`);
      for (const mark of held) {
        assert.ok(
          ["baseline", "flaky", "out-of-scope", "scope-not-derivable"].includes(mark),
          `${id}: ${mark} is a mark of D4`,
        );
      }
    }
    // The marks are those the notices print (D4's text form), nothing else.
    const printed = noticesOf(f, 1)
      .flatMap((notice) => notice.text.split("\n"))
      .filter((line) => line.startsWith("marks: "));
    for (const line of printed) {
      const [, kind, ids] =
        /^marks: (baseline|out-of-scope|scope not derivable) (.+?)\s*$/u.exec(line) ?? [];
      const mark = kind === "scope not derivable" ? "scope-not-derivable" : kind;
      for (const id of (ids ?? "").split(", ")) {
        assert.ok((marks[id] ?? []).includes(mark as string), `${id} carries ${mark}: ${line}`);
      }
    }
    assert.match(f.output(), ENDED_BY_THE_STOP);
  } finally {
    f.restore();
  }
});
