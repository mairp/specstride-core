/**
 * T032 — THE SEAM GUARD of spec 155 (F155-FR-001): with every seam of
 * `runFeature` (T031, plan.md "Seams added") at its default, the stub engine
 * on `tests/fixtures/155/frozen/` writes the same events and records as
 * before — the run recorded with the feature absent on `main` @ `2cf13d15`
 * (`tests/fixtures/155/parity-baseline/frozen.json`, T033), after the one
 * normalisation of `tests/inertness/155/normalise.ts`.
 *
 * Two runs: one with no seam given at all, and one with EVERY seam handed in
 * explicitly as its default behaviour, each wrapped to count its calls. Both
 * equal the baseline; the second also proves the seams are consulted at
 * their places (the diagnostician of the frozen phase runs once, so its
 * input, its cap and the lever bound are asked; every gate death asks the
 * signature source), so a later phase that replaces one seam runs against
 * this guard. No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_SEAMS_155,
  seamsOf155,
  type RunFeatureSeams155,
} from "../../src/engine/run-feature.ts";
import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import {
  baselineOf,
  describe,
  differencesFromTheBaseline,
  recordsOfD2D3D6D7,
} from "../../../../tests/inertness/155/baseline.ts";

test("T031 every seam of spec 155 has a default, and seamsOf155 keeps a given seam", () => {
  assert.deepEqual(Object.keys(DEFAULT_SEAMS_155).sort(), [
    "baselineOfThePhase",
    "diagnosticianCallAllowed",
    "diagnosticianInputOf",
    "keyOfTheNotice",
    "leverBound",
    "signatureSourceOf",
    "writeScopesOfThePhase",
  ]);
  assert.equal(DEFAULT_SEAMS_155.keyOfTheNotice(1, 1), null);
  assert.equal(DEFAULT_SEAMS_155.baselineOfThePhase(1), "not-captured");
  assert.deepEqual(DEFAULT_SEAMS_155.writeScopesOfThePhase(1), []);
  assert.equal(DEFAULT_SEAMS_155.diagnosticianInputOf("text"), "text");
  assert.deepEqual(DEFAULT_SEAMS_155.leverBound.allow("diagnostician"), { allowed: true });
  assert.equal(DEFAULT_SEAMS_155.signatureSourceOf({ text: "" }, "gate-failed"), "as-is");
  assert.deepEqual(DEFAULT_SEAMS_155.diagnosticianCallAllowed(1), { call: true });
  const mine = (): readonly string[] => ["src/"];
  assert.equal(seamsOf155({ writeScopesOfThePhase: mine }).writeScopesOfThePhase, mine);
  assert.equal(seamsOf155({}).keyOfTheNotice, DEFAULT_SEAMS_155.keyOfTheNotice);
});

test("T032 with no seam given, the frozen fixture writes the baseline's events and records", async () => {
  const f = fixture155("frozen");
  try {
    const baseline = baselineOf("frozen");
    const exit = await f.run();
    assert.equal(exit, baseline.exit, "the run ends as before (reject limit, exit 2)");
    const differences = differencesFromTheBaseline(f, baseline);
    assert.deepEqual(differences, [], describe(differences));
    assert.deepEqual(
      f.prompts().map((p) => p.role),
      baseline.prompts,
      "the same calls, in the same order",
    );
    assert.deepEqual(recordsOfD2D3D6D7(f), []);
  } finally {
    f.restore();
  }
});

test("T032 with every seam handed in at its default, the same events and records, and each seam is consulted", async () => {
  const f = fixture155("frozen");
  const calls: Record<string, number> = {};
  const count = (name: string): void => {
    calls[name] = (calls[name] ?? 0) + 1;
  };
  const seams: RunFeatureSeams155 = {
    keyOfTheNotice: (phase, ordinal) => {
      count("keyOfTheNotice");
      return DEFAULT_SEAMS_155.keyOfTheNotice(phase, ordinal);
    },
    baselineOfThePhase: (phase) => {
      count("baselineOfThePhase");
      return DEFAULT_SEAMS_155.baselineOfThePhase(phase);
    },
    writeScopesOfThePhase: (phase) => {
      count("writeScopesOfThePhase");
      return DEFAULT_SEAMS_155.writeScopesOfThePhase(phase);
    },
    diagnosticianInputOf: (record) => {
      count("diagnosticianInputOf");
      return DEFAULT_SEAMS_155.diagnosticianInputOf(record);
    },
    leverBound: {
      allow: (role) => {
        count(`leverBound.allow:${role}`);
        return DEFAULT_SEAMS_155.leverBound.allow(role);
      },
      record: (call) => {
        count(`leverBound.record:${call.role}`);
        DEFAULT_SEAMS_155.leverBound.record(call);
      },
    },
    signatureSourceOf: (record, kind) => {
      count(`signatureSourceOf:${kind}`);
      return DEFAULT_SEAMS_155.signatureSourceOf(record, kind);
    },
    diagnosticianCallAllowed: (phase) => {
      count("diagnosticianCallAllowed");
      return DEFAULT_SEAMS_155.diagnosticianCallAllowed(phase);
    },
  };
  try {
    const baseline = baselineOf("frozen");
    const exit = await f.run(seams);
    assert.equal(exit, baseline.exit);
    const differences = differencesFromTheBaseline(f, baseline);
    assert.deepEqual(differences, [], describe(differences));
    assert.deepEqual(
      f.prompts().map((p) => p.role),
      baseline.prompts,
    );
    assert.deepEqual(recordsOfD2D3D6D7(f), []);
    // The seams with a place today were asked there: three gate deaths ask
    // the signature source; the one diagnosis of the phase asks the cap and
    // the bound, is recorded against the bound, and reads its input through
    // `diagnosticianInputOf` (the newest record and each history entry).
    assert.ok((calls["signatureSourceOf:gate-failed"] ?? 0) >= 3, JSON.stringify(calls));
    assert.ok((calls.diagnosticianCallAllowed ?? 0) >= 1, JSON.stringify(calls));
    assert.ok((calls["leverBound.allow:diagnostician"] ?? 0) >= 1, JSON.stringify(calls));
    assert.equal(calls["leverBound.record:diagnostician"], 1, JSON.stringify(calls));
    assert.ok((calls.diagnosticianInputOf ?? 0) >= 2, JSON.stringify(calls));
  } finally {
    f.restore();
  }
});
