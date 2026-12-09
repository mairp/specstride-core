/**
 * T110 — K IS READ THROUGH THE NARROWING READER (spec 155, US4; F155-FR-036,
 * -010): the frozen fixture with `loop.stop.frozenSignature` on under trial
 * rulings (the four rows the switch needs, answered A in a copy of the ruling
 * record the harness hands the engine).
 *
 *  - a project file with K = 2 ends the phase at attempt 2 (it lowers the
 *    default 3, so it is used; T018's reader);
 *  - a project file with K = 5 raises the default: the raise is ignored with
 *    a warning and K stays 3, so the phase ends at attempt 3 — by the stop,
 *    which is evaluated before the reject limit at the same ordinal;
 *  - with no project file the default K = 3 ends the phase at attempt 3
 *    (F155-SC-001's rule on FX-155-FROZEN).
 *
 * The end is read from the engine's own output and control plane: the stop's
 * line names the rule, K and the first and last ordinal; the notices of the
 * attempts stand on the control plane; the last attempt's evidence is not
 * archived (F101-FR-014's rule, F155-FR-044).
 */
import assert from "node:assert/strict";
import test from "node:test";

import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { rejectionsConfigurationOf } from "../../src/engine/loop-config.ts";
import { FROZEN_SIGNATURE_K_KEY } from "../../src/engine/loop-config.ts";
import {
  ENDED_BY_THE_STOP,
  attemptsStartedOf,
  endLinesOf,
  frozenFixture,
  ledgerOf,
  noticesOf,
} from "./frozen-155-helpers.ts";

/** The K the narrowing reader gives for the fixture's configuration. */
function kInForce(f: ReturnType<typeof fixture155>): {
  readonly value: number | null;
  readonly from: string;
} {
  const config = rejectionsConfigurationOf({
    home: f.home,
    workdir: f.work,
    environment: process.env,
    rulingsRoot: f.rulings,
  });
  return { value: config.frozenSignatureK.value, from: config.frozenSignatureK.from };
}

test("T110 a project file with K = 2 ends the phase at attempt 2", async () => {
  const f = frozenFixture("frozen", { project: { [FROZEN_SIGNATURE_K_KEY]: 2 } });
  try {
    // Read through the narrowing reader of T018: the project file lowers the default.
    assert.deepEqual(kInForce(f), { value: 2, from: "project-configuration" });
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit, 2, "the stop ends the phase with the blocked run's exit (CQ-155-02 A)");
    const lines = endLinesOf(f.output());
    assert.deepEqual(lines, [
      "phase 1 ended by the frozen-signature stop (FS-2): 2 consecutive equal gate failures, attempts 1–2; not approved",
      "DIGEST exit=2 stop=frozen_signature cost_usd=<n> commits_blocked=0",
    ]);
    assert.deepEqual(attemptsStartedOf(f, 1), [1, 2], "no third attempt starts");
    assert.deepEqual(
      noticesOf(f, 1).map((notice) => notice.ordinal),
      [1, 2],
    );
    assert.equal(ledgerOf(f, 1).phaseAttemptOrdinal, 2);
    assert.equal(
      ledgerOf(f, 1).rejectCount,
      0,
      "a gate failure spends the red-gate budget, not the reject count (F153-FR-020)",
    );
    // The last attempt's evidence stays where it is: nothing was archived (B-0336).
    assert.ok(f.files().some((file) => file.path.endsWith("evidence/GATE1-EVIDENCE.md")));
    assert.equal(
      f.files().some((file) => /attempts\/phase1\/attempt2\//u.test(file.path)),
      false,
    );
  } finally {
    f.restore();
  }
});

test("T110 a project file with K = 5 cannot raise the default: the phase ends at attempt 3", async () => {
  const f = frozenFixture("frozen", { project: { [FROZEN_SIGNATURE_K_KEY]: 5 } });
  try {
    const k = kInForce(f);
    assert.deepEqual(k, { value: 3, from: "default" }, "the raise is ignored (F155-FR-010)");
    const warnings = rejectionsConfigurationOf({
      home: f.home,
      workdir: f.work,
      environment: process.env,
      rulingsRoot: f.rulings,
    }).warnings.filter((line) => line.includes(`\`${FROZEN_SIGNATURE_K_KEY}\``));
    assert.equal(warnings.length, 1);
    assert.match(
      warnings[0]!,
      /`loop\.stop\.frozenSignature\.k` is set to 5, which is not stricter than the value the ranks below the project file give \(3\); it was ignored.*never raises it \(F155-FR-010\)/u,
    );
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit, 2);
    const lines = endLinesOf(f.output());
    assert.deepEqual(lines, [
      "phase 1 ended by the frozen-signature stop (FS-2): 3 consecutive equal gate failures, attempts 1–3; not approved",
      "DIGEST exit=2 stop=frozen_signature cost_usd=<n> commits_blocked=0",
    ]);
    assert.deepEqual(attemptsStartedOf(f, 1), [1, 2, 3]);
    assert.deepEqual(
      noticesOf(f, 1).map((notice) => notice.ordinal),
      [1, 2, 3],
    );
    // The warning reached the launch output.
    assert.match(f.output(), /`loop\.stop\.frozenSignature\.k` is set to 5.*never raises it/u);
  } finally {
    f.restore();
  }
});

test("T110 with no project file the default K = 3 ends the phase at attempt 3 (F155-SC-001's rule)", async () => {
  const f = frozenFixture("frozen");
  try {
    assert.deepEqual(kInForce(f), { value: 3, from: "default" });
    const exit = await f.run({ rulingsRoot: f.rulings });
    assert.equal(exit, 2);
    const lines = endLinesOf(f.output());
    assert.equal(lines.length, 2);
    assert.match(lines[0]!, ENDED_BY_THE_STOP);
    assert.deepEqual(lines, [
      "phase 1 ended by the frozen-signature stop (FS-2): 3 consecutive equal gate failures, attempts 1–3; not approved",
      "DIGEST exit=2 stop=frozen_signature cost_usd=<n> commits_blocked=0",
    ]);
    // The stop wins over the reject limit at the same ordinal: the run's stop
    // reason is the stop's, not `max_rejects`.
    assert.doesNotMatch(f.output(), /stop=max_rejects/u);
    assert.deepEqual(attemptsStartedOf(f, 1), [1, 2, 3]);
    assert.equal(ledgerOf(f, 1).phaseAttemptOrdinal, 3);
  } finally {
    f.restore();
  }
});
