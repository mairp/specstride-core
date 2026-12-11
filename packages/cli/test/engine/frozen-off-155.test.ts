/**
 * T122 — WITH EVERY SWITCH OFF, NO PHASE ENDS BY A FROZEN SIGNATURE (spec
 * 155, US4; F155-FR-045, F155-FR-001) on FX-155-FROZEN: the fixture whose
 * phase 1 fails with the same failing test on every attempt.
 *
 * With every switch of the feature off — the fixture's own configuration,
 * the default layer and the `parity` profile — the stop cannot fire:
 *
 *  - the phase does not end `blocked`: it runs into the reject limit at
 *    attempt 3 and the run halts with `max_rejects`, as at the baseline of
 *    T033; no `phase.ended` of the phase stands, no `phase.skipped`;
 *  - no trail `stops/phase<N>.json` is written, no `blocked` event, no line
 *    of the stop, no `frozen_signature` anywhere in the output or the events;
 *  - the phase after it is worked as at the baseline (nothing is skipped):
 *    the run halts before it, as the reject limit ends the run.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { join } from "node:path";

import { SWITCH_KEYS_155, fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { attemptsStartedOf, digestOf, noticesOf, trailOf } from "./frozen-155-helpers.ts";
import { rulingsCopyOf } from "./signature-155-helpers.ts";

/** Nothing of the stop exists in what the run left. */
function assertNoFrozenSignature(f: ReturnType<typeof fixture155>): void {
  const output = f.output();
  assert.doesNotMatch(output, /frozen-signature stop/u);
  assert.doesNotMatch(output, /frozen_signature/u);
  assert.doesNotMatch(output, /frozen-signature/u);
  assert.equal(trailOf(f, 1), undefined, "no trail is written");
  assert.equal(
    f.records().some((record) => /\/stops\//u.test(record.path)),
    false,
    "no record under `stops/`",
  );
  const types = f.events().map((event) => event.type);
  assert.equal(types.includes("blocked"), false);
  assert.equal(types.includes("phase.skipped"), false);
  assert.equal(
    f.events().some((event) => event.type === "phase.ended" && event.data.outcome === "blocked"),
    false,
    "no phase ends `blocked`",
  );
  assert.equal(
    JSON.stringify(f.events()).includes("frozen_signature"),
    false,
    "the stop reason appears in no event",
  );
}

test("T122 with every switch of the feature off no phase of FX-155-FROZEN ends by a frozen signature", async () => {
  const f = fixture155("frozen", { captureOutput: true });
  try {
    // Every switch of the feature is off: the configuration the fixture holds.
    const config = JSON.parse(
      readFileSync(
        new URL("../../../../tests/fixtures/155/frozen/config.json", import.meta.url),
        "utf8",
      ),
    ) as Record<string, unknown>;
    for (const key of SWITCH_KEYS_155) {
      assert.equal(config[key], false, `${key} is off in the fixture's configuration`);
    }
    const exit = await f.run();
    assert.equal(exit, 2);
    // The baseline's end: the reject limit, after three gate failures.
    assert.deepEqual(digestOf(f.output()), { exit: 2, stop: "max_rejects" });
    assert.deepEqual(attemptsStartedOf(f, 1), [1, 2, 3]);
    assert.deepEqual(
      noticesOf(f, 1).map((notice) => notice.ordinal),
      [1, 2, 3],
    );
    assert.match(f.output(), /phase 1 REJECTED on attempt 3\/3/u);
    assertNoFrozenSignature(f);
    // The phase after it: not reached, as at the baseline (the halt ends the run).
    assert.deepEqual(attemptsStartedOf(f, 2), []);
  } finally {
    f.restore();
  }
});

test("T122 with the stop asked on but a ruling it needs null, the switch reads off and nothing freezes", async () => {
  // The shipped ruling record answers every row (2026-12-10); a trial copy opens the four the
  // stop needs, as the shipped record once held them: the reader refuses `on` (T016), so the
  // switch is off and the phase ends by the reject limit.
  const f = fixture155("frozen", {
    captureOutput: true,
    extraConfig: { "loop.stop.frozenSignature": true },
  });
  const openRow = { answer: null, ruledOn: null };
  const openRoot = rulingsCopyOf(join(f.root, "rulings"), {
    "CQ-155-03": openRow,
    "CQ-155-16": openRow,
    "CQ-155-20": openRow,
    "CQ-155-21": openRow,
  });
  try {
    const exit = await f.run({ rulingsRoot: openRoot });
    assert.equal(exit, 2);
    assert.deepEqual(digestOf(f.output()), { exit: 2, stop: "max_rejects" });
    assertNoFrozenSignature(f);
  } finally {
    f.restore();
  }
});
