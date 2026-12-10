/**
 * T187 — V-20, OFF IS NOT QUITE ABSENT (spec 155, G10; F155-FR-074, anchors
 * F155-FR-001, -065; CQ-155-09): every switch of this feature MUST be off in
 * both suites, and the state of the quota wait under `parity` MUST be
 * confirmed by CQ-155-09 before it runs there.
 *
 * "Both suites" are the two stub suites of the feature's inertness tests, the
 * runs of `tests/fixtures/155/frozen/` and `tests/fixtures/155/tap/`, each
 * read under the default profile and under `parity`.
 *
 * Read from the durable output, never from what a reader answered alone:
 *
 * 1. The register: the 13 rows of `packages/contracts/data/parity-profile.json`
 *    (numbers 154 to 166, owner 155) each say `default: off`, `parity: off`;
 *    the fixture configurations of the nine stub fixtures ask no switch on.
 * 2. Nothing asked (the configuration as a consumer meets it): each of the 13
 *    switches reads off because it is not asked, with no warning, in both profiles.
 * 3. Every switch asked on under `parity` with the SHIPPED ruling record (the
 *    owner's answers, not a trial copy): each reads off, `why: parity`; and
 *    the run of each suite writes the events, records, calls and commits the
 *    as-is engine wrote with the feature absent (the baseline of T033) — so no
 *    output of the feature exists with a switch off.
 * 4. The quota wait under `parity` is gated on the record: CQ-155-09 holds an
 *    answer in the shipped record (read through `rulingOf`), and a copy whose
 *    row is `null` does NOT run the wait (the quota line is MALFORMED and
 *    rejected, as the as-is engine does) — the state of the wait follows the
 *    row, never a constant.
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import test from "node:test";

import { rulingOf } from "../../../packages/contracts/src/rulings/rulings-155.ts";
import { FIXTURES_155, fixture155, SWITCH_KEYS_155 } from "../../inertness/155/helpers.ts";
import {
  rejectionsConfigurationOf,
  SWITCHES_155,
  type Switch155Key,
} from "../../../packages/cli/src/engine/loop-config.ts";
import {
  baselineOf,
  describe,
  differencesFromTheBaseline,
  recordsOfD2D3D6D7,
} from "../../inertness/155/baseline.ts";

const SUITES = ["frozen", "tap"] as const;
const PROFILES = [undefined, "parity"] as const;
/** The nine stub fixtures of the feature (T022). */
const FIXTURES = [
  "tap",
  "frozen",
  "moving",
  "deps",
  "bound",
  "slice",
  "oracle",
  "cgate",
  "quota",
] as const;

const RULINGS_FILE = new URL("../../../packages/contracts/data/rulings-155.json", import.meta.url);

/** The sha256 of the shipped ruling record's bytes. */
const sha256Of = (file: URL): string =>
  createHash("sha256").update(readFileSync(file)).digest("hex");

const environmentOf = (profile: "parity" | undefined): Record<string, string> => ({
  PATH: process.env.PATH ?? "",
  ...(profile === undefined ? {} : { SPECSTRIDE_PROFILE: profile }),
});

test("T187 the register: the 13 rows of the feature are off by default and off under parity, and no fixture asks a switch on", () => {
  const parityProfile = JSON.parse(
    readFileSync(
      new URL("../../../packages/contracts/data/parity-profile.json", import.meta.url),
      "utf8",
    ),
  ) as { switches: { number: number; default: string; parity: string; owner: string }[] };
  const rows = parityProfile.switches;
  const of155 = rows.filter((row) => row.owner === "155");
  assert.deepEqual(
    of155.map((row) => row.number),
    Array.from({ length: 13 }, (_, at) => 154 + at),
  );
  assert.equal(SWITCHES_155.length, 13);
  assert.deepEqual(
    [...SWITCH_KEYS_155],
    SWITCHES_155.map((row) => row.key),
  );
  for (const row of of155) {
    assert.equal(row.default, "off", `row ${String(row.number)}: default off`);
    assert.equal(row.parity, "off", `row ${String(row.number)}: parity off`);
  }
  // No tier of the feature turns a switch on: no row of another owner is one of its keys.
  const keys = new Set(SWITCH_KEYS_155);
  for (const row of rows)
    if (row.owner !== "155" && typeof (row as { key?: unknown }).key === "string")
      assert.equal(
        keys.has((row as { key: string }).key),
        false,
        `row ${String(row.number)} turns on ${String((row as { key: string }).key)}`,
      );
  // The stub fixtures: every switch is asked off.
  for (const name of FIXTURES) {
    const config = JSON.parse(
      readFileSync(join(FIXTURES_155, name, "config.json"), "utf8"),
    ) as Record<string, unknown>;
    for (const key of SWITCH_KEYS_155) assert.equal(config[key], false, `${name}: ${key} off`);
  }
});

for (const profile of PROFILES) {
  test(`T187 ${profile ?? "default"}: nothing asked, every switch reads off with no warning`, () => {
    for (const name of SUITES) {
      const f = fixture155(name, profile === undefined ? {} : { profile });
      try {
        const config = rejectionsConfigurationOf({
          home: f.home,
          workdir: f.work,
          environment: environmentOf(profile),
        });
        // The default profile holds no name (the as-is default); `parity` is named.
        assert.equal(config.profile, profile, "the profile the reader holds");
        for (const key of SWITCH_KEYS_155) {
          const reading = config.switches[key as Switch155Key];
          assert.equal(reading.askedOn, false, `${key} is not asked`);
          assert.equal(reading.on, false, `${key} reads off`);
          assert.notEqual(
            reading.why,
            "ruling-null",
            `${key} is off because it is not asked, not refused`,
          );
        }
        assert.deepEqual(config.warnings, []);
      } finally {
        f.restore();
      }
    }
  });
}

for (const name of SUITES) {
  test(`T187 ${name} under parity with every switch asked on: each reads off, and the run is the as-is engine's`, async () => {
    const f = fixture155(name, { everySwitchOn: true, profile: "parity" });
    try {
      const config = rejectionsConfigurationOf({
        home: f.home,
        workdir: f.work,
        environment: environmentOf("parity"),
      });
      for (const key of SWITCH_KEYS_155) {
        const reading = config.switches[key as Switch155Key];
        assert.equal(reading.askedOn, true);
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
      // No launch line of the feature: the bound and the cap print nothing with their switch off.
      const files = f
        .files()
        .map((file) => file.text)
        .join("\n");
      assert.equal(/^bound: per attempt /mu.test(files), false);
      assert.equal(/diagnostician calls per rejected phase/u.test(files), false);
    } finally {
      f.restore();
    }
  });
}

test("T187 the state of the quota wait under parity is the record's: CQ-155-09 confirms it before it runs; a null row does not run it", async () => {
  const before = sha256Of(RULINGS_FILE);
  // The shipped record holds the owner's answer: the row is confirmed before the wait runs under parity.
  assert.equal(rulingOf("CQ-155-09")?.answer, "A", "CQ-155-09 is answered in the shipped record");

  const clockOf = (slept: number[]): Record<string, unknown> => ({
    criticQuotaClock: {
      now: () => Date.now,
      sleep: async (ms: number) => {
        slept.push(ms);
      },
    },
  });

  // Under parity, with the shipped record: the wait runs (one wait, a re-call, approved).
  const confirmed = fixture155("quota", {
    criticVariant: "once",
    captureOutput: true,
    profile: "parity",
  });
  try {
    const slept: number[] = [];
    const exit = await confirmed.run(clockOf(slept) as never);
    assert.equal(exit, 0, confirmed.output());
    assert.deepEqual(slept, [1_800_000], "the wait ran, once");
    assert.match(confirmed.output(), /critic not reached: quota_window; waiting 1800s/u);
    assert.deepEqual(
      confirmed
        .events()
        .filter((event) => event.type === "critic.call")
        .map((event) => event.data.outcome),
      ["APPROVED"],
      "ONE judged call",
    );
    assert.equal(
      confirmed.prompts().filter((p) => p.role === "critic").length,
      2,
      "the quota call and its re-call",
    );
    assert.deepEqual(recordsOfD2D3D6D7(confirmed), [], "no record of the feature under parity");
  } finally {
    confirmed.restore();
  }

  // The same profile, a copy of the record whose row is open (`answer: null`): NO wait — the as-is
  // fail-safe scores the quota line MALFORMED, it counts as rejected, and the loop goes on.
  const open = fixture155("quota", {
    criticVariant: "once",
    captureOutput: true,
    profile: "parity",
  });
  try {
    const copy = JSON.parse(readFileSync(RULINGS_FILE, "utf8")) as {
      rows: Record<string, { answer: string | null; ruledOn: string | null }>;
    };
    copy.rows["CQ-155-09"] = { answer: null, ruledOn: null };
    const rulings = join(open.root, "rulings-null");
    mkdirSync(rulings);
    writeFileSync(join(rulings, "rulings-155.json"), JSON.stringify(copy));
    assert.equal(
      rulingOf("CQ-155-09", { dir: rulings, readText: (path) => readFileSync(path, "utf8") }),
      null,
      "the copy holds the row open",
    );
    const slept: number[] = [];
    const exit = await open.run({ ...clockOf(slept), rulingsRoot: rulings } as never);
    assert.deepEqual(slept, [], "no wait without the row's answer");
    assert.equal(open.output().includes("critic not reached"), false);
    // No retry inside the judgement: ONE critic call per attempt.
    assert.deepEqual(
      open
        .events()
        .filter((event) => event.type === "critic.call")
        .map((event) => [event.data.promptRef, event.data.outcome]),
      [
        ["gate:1:1:prompt", "MALFORMED"],
        ["gate:1:2:prompt", "APPROVED"],
      ],
    );
    assert.deepEqual(
      open
        .events()
        .filter((event) => event.type === "attempt.ended")
        .map((e) => e.data.endCause),
      ["malformed", "approved"],
    );
    assert.match(open.output(), /critic returned no usable verdict \(MALFORMED 1\/3\)/u);
    assert.equal(exit, 0, open.output());
    assert.deepEqual(recordsOfD2D3D6D7(open), []);
  } finally {
    open.restore();
  }
  assert.equal(sha256Of(RULINGS_FILE), before, "the shipped record was not written");
});
