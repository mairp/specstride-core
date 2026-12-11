/**
 * T035 — under the `parity` profile, in both suites (the runs of
 * `tests/fixtures/155/frozen/` and `tests/fixtures/155/tap/`), no file, event
 * or call of spec 155 exists with EACH switch of the feature asked on
 * (F155-SC-017, F155-FR-001, F155-FR-074): the user configuration asks every
 * one of the 13 switches on, the configuration reads each of them off
 * (`why: parity`), and the run's event files, records, calls and commits are
 * the ones recorded under `parity` with the feature absent on `main` @
 * `2cf13d15` (T033), after the one normalisation — so no event type, record
 * or model call of the feature can have been added.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  rejectionsConfigurationOf,
  SWITCHES_155,
  type Switch155Key,
} from "../../../packages/cli/src/engine/loop-config.ts";
import { fixture155, SWITCH_KEYS_155 } from "./helpers.ts";
import { baselineOf, describe, differencesFromTheBaseline, recordsOfD2D3D6D7 } from "./baseline.ts";

test("T035 the harness asks the 13 switches of spec 155", () => {
  assert.deepEqual(
    [...SWITCH_KEYS_155],
    SWITCHES_155.map((row) => row.key),
  );
});

for (const name of ["frozen", "tap"] as const) {
  test(`T035 ${name}: under parity with every switch asked on, no file, event or call of the feature`, async () => {
    const f = fixture155(name, { everySwitchOn: true, profile: "parity" });
    try {
      // Each switch is asked on, and reads off under `parity`.
      const config = rejectionsConfigurationOf({
        home: f.home,
        workdir: f.work,
        environment: { PATH: process.env.PATH ?? "", SPECSTRIDE_PROFILE: "parity" },
      });
      assert.equal(config.profile, "parity");
      for (const key of SWITCH_KEYS_155) {
        const reading = config.switches[key as Switch155Key];
        assert.equal(reading.askedOn, true, `${key} is asked on`);
        assert.equal(reading.on, false, `${key} reads off under parity`);
        assert.equal(reading.why, "parity");
      }
      const baseline = baselineOf(name, "parity");
      const exit = await f.run();
      assert.equal(exit, baseline.exit);
      const differences = differencesFromTheBaseline(f, baseline);
      assert.deepEqual(differences, [], describe(differences));
      assert.deepEqual(
        f.prompts().map((p) => p.role),
        baseline.prompts,
        "no call of the feature",
      );
      assert.deepEqual(f.commits(), baseline.commits);
      assert.deepEqual(recordsOfD2D3D6D7(f), [], "no record or event of the feature");
    } finally {
      f.restore();
    }
  });
}
