/**
 * T017 — the 13 switches of spec 155 (T016; F155-FR-001, -011, -019), read
 * through the REAL configuration of feature 110 (`rejectionsConfigurationOf`
 * of `packages/cli/src/engine/loop-config.ts`: the user file, the project file,
 * the environment, the catalogue's defaults):
 *
 * - each switch is OFF by default;
 * - under the `parity` profile each is OFF with the switch asked on, and no
 *   warning is printed (row 19 of annex X §X.7);
 * - a switch whose ruling row (data-model.md D13) is `null` in
 *   `packages/contracts/data/rulings-155.json` refuses `on` with a
 *   configuration warning that names the switch and the open rows;
 * - with a ruling copy under a trial root that answers its rows, the same
 *   request reads ON — so the refusal is the ruling's, not a constant off.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  SWITCHES_155,
  rejectionsConfigurationOf,
  type Switch155Key,
} from "../../src/engine/loop-config.ts";

const RULINGS = join(import.meta.dirname, "../../../contracts/data/rulings-155.json");
const ENV: NodeJS.ProcessEnv = { PATH: process.env.PATH ?? "" };

type Fixture = { readonly root: string; readonly home: string; readonly dir: string };

function fixture(userFile?: string): Fixture {
  const root = mkdtempSync(join(tmpdir(), "specstride-switches-155-"));
  const home = join(root, "home");
  const dir = join(root, "work");
  mkdirSync(dir);
  if (userFile !== undefined) {
    mkdirSync(join(home, ".config", "specstride"), { recursive: true });
    writeFileSync(join(home, ".config", "specstride", "config.yaml"), userFile);
  }
  return { root, home, dir };
}

/** A user file that asks every switch of spec 155 on (quoted dotted keys). */
function everySwitchOn(extra = ""): string {
  return `schema: 1\n${extra}${SWITCHES_155.map((row) => `"${row.key}": true\n`).join("")}`;
}

/** A ruling copy under a trial root with every row open (`null`), as the shipped record once was. */
function openRulingsRoot(root: string): string {
  const dir = join(root, "rulings-open");
  mkdirSync(dir);
  const record = JSON.parse(readFileSync(RULINGS, "utf8")) as {
    rows: Record<string, Record<string, unknown>>;
  };
  for (const row of Object.keys(record.rows)) record.rows[row] = { answer: null, ruledOn: null };
  writeFileSync(join(dir, "rulings-155.json"), JSON.stringify(record));
  return dir;
}

/** A ruling copy under a trial root with every row answered A. */
function answeredRulingsRoot(root: string): string {
  const dir = join(root, "rulings");
  mkdirSync(dir);
  const record = JSON.parse(readFileSync(RULINGS, "utf8")) as {
    rows: Record<string, Record<string, unknown>>;
  };
  for (const row of Object.keys(record.rows)) {
    record.rows[row] = {
      answer: "A",
      ruledOn: "2026-12-08",
      ...(row === "CQ-155-24" ? { value: 3 } : {}),
    };
  }
  writeFileSync(join(dir, "rulings-155.json"), JSON.stringify(record, null, 2));
  return dir;
}

test("T017: the 13 switches are the rows 154 to 166 of the profile", () => {
  assert.equal(SWITCHES_155.length, 13);
  assert.deepEqual(
    SWITCHES_155.map((row) => row.profileRow),
    [154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166],
  );
});

test("T017: every switch is off by default, with no warning (F155-FR-001)", () => {
  const f = fixture();
  try {
    const config = rejectionsConfigurationOf({ home: f.home, workdir: f.dir, environment: ENV });
    for (const row of SWITCHES_155) {
      const reading = config.switches[row.key as Switch155Key];
      assert.equal(reading.on, false, `${row.key} is off by default`);
      assert.equal(reading.askedOn, false);
      assert.equal(reading.why, "default");
    }
    assert.deepEqual(config.warnings, []);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("T017: under `parity` every switch reads off with the switch asked on, and no warning (F155-FR-001)", () => {
  const f = fixture(everySwitchOn("profile: parity\n"));
  try {
    // Even with every ruling answered, parity forces off.
    const rulingsRoot = answeredRulingsRoot(f.root);
    for (const root of [undefined, rulingsRoot]) {
      const config = rejectionsConfigurationOf({
        home: f.home,
        workdir: f.dir,
        environment: ENV,
        rulingsRoot: root,
      });
      assert.equal(config.profile, "parity");
      for (const row of SWITCHES_155) {
        const reading = config.switches[row.key as Switch155Key];
        assert.equal(reading.askedOn, true, `${row.key} is asked on`);
        assert.equal(reading.on, false, `${row.key} is off under parity`);
        assert.equal(reading.why, "parity");
      }
      assert.deepEqual(config.warnings, []);
    }
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("T017: a null ruling refuses `on` with the configuration warning (F155-FR-011, -019)", () => {
  const f = fixture(everySwitchOn());
  try {
    // The shipped record answers every row (2026-12-10); the refusal is read under a trial copy
    // with every row open, as the shipped record once was.
    const openRoot = openRulingsRoot(f.root);
    const config = rejectionsConfigurationOf({
      home: f.home,
      workdir: f.dir,
      environment: ENV,
      rulingsRoot: openRoot,
    });
    const record = JSON.parse(readFileSync(join(openRoot, "rulings-155.json"), "utf8")) as {
      rows: Record<string, { answer: string | null }>;
    };
    // A switch is gated while at least one of its rulings is open in the copy the engine reads.
    const isOpen = (ruling: string): boolean => record.rows[ruling]?.answer === null;
    const gated = SWITCHES_155.filter((row) => row.rulings.some(isOpen));
    assert.deepEqual(
      gated.map((row) => row.key),
      [
        "loop.digest.marks",
        "loop.stop.frozenSignature",
        "loop.diagnostician.idsOnly",
        "loop.diagnostician.cap",
        "launch.sliceCheck",
        "commitGate.fixtureExemption",
      ],
    );
    for (const row of gated) {
      const reading = config.switches[row.key as Switch155Key];
      assert.equal(reading.askedOn, true);
      assert.equal(reading.on, false, `${row.key} refuses on while a ruling is open`);
      assert.equal(reading.why, "ruling-open");
      assert.deepEqual([...reading.openRulings], row.rulings.filter(isOpen));
      const warning = config.warnings.find((line) => line.includes(`\`${row.key}\``));
      assert.ok(warning, `a configuration warning names ${row.key}`);
      for (const ruling of row.rulings.filter(isOpen)) assert.match(warning, new RegExp(ruling));
      assert.match(warning, /reads off/);
    }
    assert.equal(config.warnings.length, gated.length, "one warning per refused switch");
    // A switch that needs no ruling reads on when asked; the gated ones read on under the answered
    // record in the next test.
    for (const row of SWITCHES_155.filter((candidate) => !gated.includes(candidate))) {
      const reading = config.switches[row.key as Switch155Key];
      assert.equal(reading.on, true, `${row.key} has no open ruling and reads on when asked`);
      assert.equal(reading.why, "on");
    }
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("T017: with every ruling answered under a trial root, the gated switches read on", () => {
  const f = fixture(everySwitchOn());
  try {
    const config = rejectionsConfigurationOf({
      home: f.home,
      workdir: f.dir,
      environment: ENV,
      rulingsRoot: answeredRulingsRoot(f.root),
    });
    for (const row of SWITCHES_155) {
      const reading = config.switches[row.key as Switch155Key];
      assert.equal(reading.on, true, `${row.key} reads on`);
      assert.deepEqual([...reading.openRulings], []);
    }
    assert.deepEqual(config.warnings, []);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("T017: a switch asked off reads off with no warning", () => {
  const f = fixture(`schema: 1\n"loop.stop.frozenSignature": false\n`);
  try {
    const config = rejectionsConfigurationOf({ home: f.home, workdir: f.dir, environment: ENV });
    const reading = config.switches["loop.stop.frozenSignature"];
    assert.equal(reading.on, false);
    assert.equal(reading.why, "asked-off");
    assert.deepEqual(config.warnings, []);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});
