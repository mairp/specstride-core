/**
 * T196 — THE FIXTURES INDEX (spec 155, F155-FR-011; F155-SC-011, -012):
 *
 *  1. EVERY FIXTURE of `specs/155-true-rejections/contracts/fixtures-155.json`
 *     (eleven: two recorded, nine stub) EXISTS at the directory its entry
 *     names and holds the files its kind needs (a stub fixture: `tasks.md`,
 *     `launch.json`, `config.json`, `stub.json`; a recorded one: its
 *     `README.md` with the digest table of T021) — and the nine stub
 *     directories of `tests/fixtures/155/` are exactly the nine stub entries;
 *  2. EVERY SUCCESS CRITERION F155-SC-001 to -017 is SERVED by a fixture (the
 *     union of the entries' `serves`) or is NAMED A LIVE-TRIAL CRITERION of the
 *     document that holds its trial: F155-SC-004 and -011 and -012 by
 *     `live-trial-b.md` (tier B's live trial, read by the owner),
 *     F155-SC-006 by `live-trial-c.md` (tier C's fake-then-live trial, the
 *     gate F155-FR-068 names), F155-SC-017 by the `parity` guard
 *     (`tests/inertness/155/parity.test.ts`). A criterion served by no fixture
 *     and named by no trial document fails this test;
 *  3. `tests/fixtures/155/README.md` (T195) names, for every stub fixture, the
 *     trial rulings it needs and the command of `quickstart.md` that runs it.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { REPO } from "./phase-20-helpers.ts";

const CONTRACT = JSON.parse(
  readFileSync(join(REPO, "specs/155-true-rejections/contracts/fixtures-155.json"), "utf8"),
) as {
  feature: string;
  fixtures: { id: string; kind: "recorded" | "stub"; dir: string; serves: readonly string[] }[];
};

/** The criteria no fixture serves, and the document that holds their trial. */
export const LIVE_TRIAL_CRITERIA: Readonly<Record<string, readonly string[]>> = Object.freeze({
  "F155-SC-004": ["specs/155-true-rejections/live-trial-b.md"],
  "F155-SC-006": ["specs/155-true-rejections/live-trial-c.md"],
  "F155-SC-011": ["specs/155-true-rejections/live-trial-b.md"],
  "F155-SC-012": ["specs/155-true-rejections/live-trial-b.md"],
  "F155-SC-017": ["tests/inertness/155/parity.test.ts"],
});

const CRITERIA = Array.from(
  { length: 17 },
  (_, at) => `F155-SC-${String(at + 1).padStart(3, "0")}`,
);

test("T196 every fixture of contracts/fixtures-155.json exists and holds the files its kind needs", () => {
  assert.equal(CONTRACT.feature, "155-true-rejections");
  assert.equal(CONTRACT.fixtures.length, 11);
  assert.equal(new Set(CONTRACT.fixtures.map((f) => f.id)).size, 11, "ids are distinct");
  const ids = CONTRACT.fixtures.map((f) => f.id).sort();
  assert.deepEqual(ids, [
    "FX-155-BOUND",
    "FX-155-CGATE",
    "FX-155-DEPS",
    "FX-155-FROZEN",
    "FX-155-MOVING",
    "FX-155-ORACLE",
    "FX-155-QUOTA",
    "FX-155-REPLAY",
    "FX-155-REPLAY152",
    "FX-155-SLICE",
    "FX-155-TAP",
  ]);
  const stubDirs: string[] = [];
  for (const fixture of CONTRACT.fixtures) {
    const dir = join(REPO, fixture.dir);
    assert.ok(existsSync(dir), `${fixture.id}: ${fixture.dir} exists`);
    if (fixture.kind === "stub") {
      for (const file of ["tasks.md", "launch.json", "config.json", "stub.json"])
        assert.ok(existsSync(join(dir, file)), `${fixture.id}: ${file} exists`);
      const launch = JSON.parse(readFileSync(join(dir, "launch.json"), "utf8")) as {
        schema?: string;
      };
      assert.equal(launch.schema, "specstride.launch/1", `${fixture.id}: the stub launch record`);
      stubDirs.push(fixture.dir.replace(/^tests\/fixtures\/155\//u, "").replace(/\/$/u, ""));
    } else {
      assert.ok(
        existsSync(join(dir, "README.md")),
        `${fixture.id}: its README with the digest table`,
      );
      const readme = readFileSync(join(dir, "README.md"), "utf8");
      assert.match(readme, /<bytes>/u, `${fixture.id}: the README lists <path> <bytes> <sha256>`);
    }
  }
  const onDisk = readdirSync(join(REPO, "tests/fixtures/155"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => name !== "parity-baseline")
    .sort();
  assert.deepEqual(onDisk, [...stubDirs].sort(), "the stub directories are the nine stub entries");
});

test("T196 every F155-SC-001 to -017 is served by a fixture or named a live-trial criterion", () => {
  const served = new Set(CONTRACT.fixtures.flatMap((f) => f.serves));
  for (const id of served) assert.ok(CRITERIA.includes(id), `${id} is a criterion of the spec`);
  const live: string[] = [];
  for (const criterion of CRITERIA) {
    if (served.has(criterion)) continue;
    const documents = LIVE_TRIAL_CRITERIA[criterion];
    assert.ok(
      documents !== undefined,
      `${criterion} is served by no fixture and names no trial document`,
    );
    for (const document of documents) {
      assert.ok(existsSync(join(REPO, document)), `${criterion}: ${document} exists`);
      const text = readFileSync(join(REPO, document), "utf8");
      assert.ok(text.includes(criterion), `${criterion}: ${document} names it`);
      if (/live-trial/u.test(document))
        assert.match(text, /live trial/iu, `${document} is the trial the criterion asks for`);
    }
    live.push(criterion);
  }
  assert.deepEqual(
    [...live].sort(),
    ["F155-SC-011", "F155-SC-012", "F155-SC-017"],
    "the criteria whose proof is a live trial or the parity guard",
  );
  // EVERY criterion the spec words "In a live trial" is named by the document that
  // holds its trial, served by a fixture or not (a fixture proves the fake half).
  const spec = readFileSync(join(REPO, "specs/155-true-rejections/spec.md"), "utf8");
  const liveWorded = [...spec.matchAll(/\*\*(F155-SC-\d{3})\*\*: In a live trial/gu)].map(
    (m) => m[1]!,
  );
  assert.deepEqual(liveWorded, ["F155-SC-004", "F155-SC-006", "F155-SC-011", "F155-SC-012"]);
  for (const criterion of liveWorded)
    for (const document of LIVE_TRIAL_CRITERIA[criterion] ?? [])
      assert.ok(
        readFileSync(join(REPO, document), "utf8").includes(criterion),
        `${criterion}: ${document} names it`,
      );
  // The trial documents state the rows they must state (F155-SC-011, -012) and forecast nothing.
  const b = readFileSync(join(REPO, "specs/155-true-rejections/live-trial-b.md"), "utf8");
  for (const row of [
    "approvals per attempt started",
    "window hours per approved phase",
    "forecasts nothing",
  ])
    assert.ok(b.includes(row), `live-trial-b.md states the row "${row}"`);
});

/** The cells of a README table row. */
function cellsOf(line: string): readonly string[] {
  return line.replace(/^\| /u, "").replace(/ \|$/u, "").split(" | ");
}

test("T196 the fixtures README names, per stub fixture, its trial rulings and the quickstart command that runs it", () => {
  const readme = readFileSync(join(REPO, "tests/fixtures/155/README.md"), "utf8");
  const quickstart = readFileSync(join(REPO, "specs/155-true-rejections/quickstart.md"), "utf8");
  const rows = readme.split("\n").filter((line) => /^\| `[a-z]+\/` \| FX-155-/u.test(line));
  assert.equal(rows.length, 9, "one row per stub fixture");
  const idsSeen: string[] = [];
  for (const row of rows) {
    const cells = cellsOf(row);
    assert.equal(cells.length, 6, `six cells: ${row.slice(0, 60)}`);
    const [, id, rulings, runsBy, serves] = cells as [
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    idsSeen.push(id);
    assert.ok(
      CONTRACT.fixtures.some((f) => f.id === id),
      `${id} is an entry of the contract`,
    );
    assert.match(rulings, /none|CQ-155-\d{2}/u, `${id}: its trial rulings`);
    assert.match(
      runsBy,
      /quickstart\.md|node tests\/isolate\.ts node --test/u,
      `${id}: what runs it`,
    );
    assert.ok(
      runsBy.includes(id) || runsBy.includes("contract validate") || /-155\.test\.ts/u.test(runsBy),
      `${id}: the command or test of the fixture`,
    );
    // A command of quickstart.md quoted here is a command quickstart.md holds.
    for (const quoted of [...runsBy.matchAll(/`(node [^`]+)`/gu)].map((m) => m[1]!)) {
      const head = quoted.split(" --fixtures ")[0]!;
      if (head.startsWith("node tests/isolate.ts node --test")) {
        // A test command: every file it names exists.
        for (const file of quoted.split(" ").slice(4))
          assert.ok(existsSync(join(REPO, file)), file);
      } else
        assert.ok(quickstart.includes(head), `quickstart.md holds a command starting "${head}"`);
    }
    for (const criterion of serves.split(", ").filter((text) => text.startsWith("F155-SC-")))
      assert.ok(
        CONTRACT.fixtures.find((f) => f.id === id)!.serves.includes(criterion),
        `${id} serves ${criterion}`,
      );
  }
  assert.deepEqual(
    [...idsSeen].sort(),
    CONTRACT.fixtures
      .filter((f) => f.kind === "stub")
      .map((f) => f.id)
      .sort(),
  );
});
