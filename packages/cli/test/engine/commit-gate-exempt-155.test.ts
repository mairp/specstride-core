/**
 * T176 — ON FX-155-CGATE, THE FIXTURE EXEMPTION AT THE APPROVAL COMMIT, AND
 * `specstride scan` AS THE BACKSTOP (spec 155, US8; F155-FR-063, F155-FR-064,
 * F155-SC-006).
 *
 * The fixture declares three shapes, assembled at run time from the parts its
 * `stub.json` lists (no secret-shaped literal is stored anywhere):
 *
 *   test/fixtures/token.txt       a `cg-*` shape (an `sk-` prefix) under a test path;
 *   src/cgate/token.ts            the same shape outside the test and fixture paths;
 *   test/fixtures/registered.txt  a REGISTERED secret under a test path.
 *
 * With `commitGate.fixtureExemption` on:
 *
 *  - the approval commit that holds the shape under the test path is NOT
 *    blocked: the run ends 0, the commit is made (a second commit after
 *    `init`), no `commit_gate.blocked` event, no block record;
 *  - `specstride scan` over the same tree STILL reports the hit with its rule
 *    (`cg-sk-prefix`, the file, the line) and exits 2: the command reads no
 *    switch — it is the backstop of the residual risk (F155-FR-064);
 *  - the same shape under `src/` is blocked (FE-3), and the registered secret
 *    under the test path is blocked (FE-1): the commit is held, the block
 *    record is written.
 *
 * With the switch off, the shape under the test path is blocked as today
 * (the negative control). In every case the run record pins the hash of the
 * rule data that holds the rule (`commitGateRulesHash`, F152-FR-017), read
 * back from the control plane.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { route } from "../../src/router/route.ts";
import {
  FIXTURE_EXEMPT_RULE,
  hashOfCommitGateRules,
  loadEngineCommitGateRules,
} from "../../../kernel/src/redactor/commit-gate-rules.ts";

type Fixture = ReturnType<typeof fixture155>;

const FIXTURE = new URL("../../../../tests/fixtures/155/cgate/", import.meta.url);

/** The stub configuration of the fixture: the shapes, from their parts. */
type Stub = {
  writes: readonly { path: string; parts: readonly string[]; registered?: boolean }[];
};
const STUB = JSON.parse(readFileSync(new URL("stub.json", FIXTURE), "utf8")) as Stub;

/** The text of one of the fixture's shapes, assembled from its parts. */
function shapeOf(path: string): string {
  const write = STUB.writes.find((one) => one.path === path);
  assert.ok(write, `the fixture declares ${path}`);
  return write.parts.join("");
}

const TEST_PATH = "test/fixtures/token.txt";
const SRC_PATH = "src/cgate/token.ts";
const REGISTERED_PATH = "test/fixtures/registered.txt";
const REGISTERED = shapeOf(REGISTERED_PATH);

const EXEMPTION_ON = { "commitGate.fixtureExemption": true } as const;

/** Put the fixture's shape at `path` in the working tree: untracked, so the approval commit holds it. */
function plant(f: Fixture, path: string): void {
  mkdirSync(join(f.work, path, ".."), { recursive: true });
  writeFileSync(join(f.work, path), shapeOf(path));
}

/** `scan` reads the state of the work dir's `.specstride/`; an empty feature directory is enough. */
function stateForTheScan(f: Fixture): void {
  mkdirSync(join(f.work, ".specstride", "features", "default"), { recursive: true });
}

/** `specstride scan` through the real router over the working tree. */
async function scan(f: Fixture): Promise<{ exit: number; out: string; err: string }> {
  let out = "";
  let err = "";
  const exit = await route(["scan"], {
    stateDir: join(f.work, ".specstride"),
    cwd: f.work,
    io: { out: (text) => (out += text), err: (text) => (err += text) },
    mode: "default",
  });
  return { exit, out, err };
}

/** Every block record at the top level of `commit-gate/`, read from disk. */
function blockRecordsOf(f: Fixture): readonly string[] {
  const dir = join(f.control, "commit-gate");
  return existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith(".block.json")) : [];
}

/** True where at least one block record exists and each holds exactly `[rule, file]` as its one hit. */
function everyBlockIs(f: Fixture, rule: string, file: string): boolean {
  const records = blockRecordsOf(f);
  return (
    records.length > 0 &&
    records.every((record) => {
      const block = JSON.parse(readFileSync(join(f.control, "commit-gate", record), "utf8")) as {
        hits: { rule: string; file: string }[];
      };
      return (
        block.hits.length === 1 && block.hits[0]?.rule === rule && block.hits[0]?.file === file
      );
    })
  );
}

/** The run record's pinned rule-data hash, from `runs/<id>/snapshot.json` on the control plane. */
function pinnedRuleDataHashOf(f: Fixture): readonly string[] {
  const runs = join(f.control, "runs");
  if (!existsSync(runs)) return [];
  return readdirSync(runs)
    .map((id) => join(runs, id, "snapshot.json"))
    .filter((file) => existsSync(file))
    .map(
      (file) =>
        (JSON.parse(readFileSync(file, "utf8")) as { commitGateRulesHash: string })
          .commitGateRulesHash,
    );
}

test("T176 FE-2: with the switch on the shape under a test path does not block the approval commit", async () => {
  const f = fixture155("cgate", { extraConfig: EXEMPTION_ON, captureOutput: true });
  try {
    plant(f, TEST_PATH);
    // The backstop, BEFORE the commit: the command still reports the hit.
    stateForTheScan(f);
    const before = await scan(f);
    assert.equal(before.exit, 2, before.out + before.err);
    const ruleDataHash = hashOfCommitGateRules(loadEngineCommitGateRules(), null);
    assert.ok(before.out.includes(`rules ${ruleDataHash} (pinned at launch)`), before.out);
    assert.ok(
      before.out.includes(
        `cg-sk-prefix (a value of the shape of the credential pattern sk-prefix must not be committed) ` +
          `"${TEST_PATH}" line 1`,
      ),
      before.out,
    );

    const exit = await f.run();

    // 1. The commit was made: a second commit after `init`, holding the shape.
    assert.equal(exit, 0, f.output());
    assert.equal(f.commits().length, 2, f.commits().join(" | "));
    assert.equal(
      readFileSync(join(f.work, TEST_PATH), "utf8"),
      shapeOf(TEST_PATH),
      "the shape is in the tree, committed",
    );
    // 2. Nothing held it back: no blocked event, no block record, no line.
    assert.deepEqual(
      f.events().filter((event) => event.type === "commit_gate.blocked"),
      [],
    );
    assert.deepEqual(blockRecordsOf(f), []);
    assert.ok(!f.output().includes("commit blocked"), f.output());
    // 3. The run record pins the hash of the rule data that holds the rule.
    assert.deepEqual(pinnedRuleDataHashOf(f), [ruleDataHash]);
    assert.ok(
      loadEngineCommitGateRules().rules.some((rule) => rule.rule === FIXTURE_EXEMPT_RULE),
      "the pinned data holds the exemption rule",
    );
  } finally {
    f.restore();
  }
});

test("T176 the backstop reads the tree: after the commit no candidate change; the shape again uncommitted, reported again", async () => {
  const f = fixture155("cgate", { extraConfig: EXEMPTION_ON, captureOutput: true });
  try {
    plant(f, TEST_PATH);
    assert.equal(await f.run(), 0, f.output());
    stateForTheScan(f);
    const after = await scan(f);
    assert.equal(after.exit, 0, after.out + after.err);
    assert.match(after.out, /no candidate change/u);
    // The same file, changed again, is reported again: the command reports
    // the hit whatever the switch and whatever the run decided.
    writeFileSync(join(f.work, TEST_PATH), `${shapeOf(TEST_PATH)}\n`);
    const again = await scan(f);
    assert.equal(again.exit, 2, again.out + again.err);
    assert.ok(again.out.includes("cg-sk-prefix"), again.out);
  } finally {
    f.restore();
  }
});

test("T176 the negative control: with the switch off the shape under the test path blocks the commit", async () => {
  const f = fixture155("cgate", { captureOutput: true });
  try {
    plant(f, TEST_PATH);
    const exit = await f.run();
    assert.notEqual(exit, 0, "a commit-gate block does not end 0");
    assert.deepEqual(f.commits(), ["init"], "nothing was committed");
    assert.ok(
      f.events().some((event) => event.type === "commit_gate.blocked"),
      "a commit_gate.blocked event was written",
    );
    // The engine retries a blocked candidate; every block names the shape's rule.
    assert.ok(everyBlockIs(f, "cg-sk-prefix", TEST_PATH), JSON.stringify(blockRecordsOf(f)));
    assert.match(f.output(), /commit blocked: possible secret in test\/fixtures\/token\.txt/u);
  } finally {
    f.restore();
  }
});

test("T176 FE-3: with the switch on the same shape under src/ still blocks the commit", async () => {
  const f = fixture155("cgate", { extraConfig: EXEMPTION_ON, captureOutput: true });
  try {
    plant(f, SRC_PATH);
    const exit = await f.run();
    assert.notEqual(exit, 0, f.output());
    assert.deepEqual(f.commits(), ["init"]);
    assert.ok(everyBlockIs(f, "cg-sk-prefix", SRC_PATH), JSON.stringify(blockRecordsOf(f)));
  } finally {
    f.restore();
  }
});

test("T176 FE-1: with the switch on a registered secret under a test path still blocks the commit", async () => {
  const before = process.env.SPECSTRIDE_PREREGISTERED_SECRET;
  process.env.SPECSTRIDE_PREREGISTERED_SECRET = REGISTERED;
  const f = fixture155("cgate", { extraConfig: EXEMPTION_ON, captureOutput: true });
  try {
    plant(f, REGISTERED_PATH);
    const exit = await f.run();
    assert.notEqual(exit, 0, f.output());
    assert.deepEqual(f.commits(), ["init"]);
    assert.ok(
      everyBlockIs(f, "cg-registered-secret", REGISTERED_PATH),
      JSON.stringify(blockRecordsOf(f)),
    );
  } finally {
    f.restore();
    if (before === undefined) delete process.env.SPECSTRIDE_PREREGISTERED_SECRET;
    else process.env.SPECSTRIDE_PREREGISTERED_SECRET = before;
  }
});

/** The gate's second path: the scan BEFORE the critic (T356 of feature 153). */
const PRE_CRITIC_ON = {
  "commit.gate.beforeCritic": true,
  "commit.backpressure": true,
} as const;

test("T176 the path before the critic decides by the same rule: exempt with the switch on, blocked off", async () => {
  // On: the scan before the critic lets the candidate through.
  const on = fixture155("cgate", {
    extraConfig: { ...EXEMPTION_ON, ...PRE_CRITIC_ON },
    captureOutput: true,
  });
  try {
    plant(on, TEST_PATH);
    assert.equal(await on.run(), 0, on.output());
    assert.equal(on.commits().length, 2, on.commits().join(" | "));
    assert.deepEqual(blockRecordsOf(on), []);
    assert.ok(
      on.events().some((event) => event.type === "commit_gate.blocked") === false,
      "no block on the pre-critic path",
    );
    assert.ok(
      on.prompts().some((one) => one.role === "critic"),
      "the critic was called",
    );
  } finally {
    on.restore();
  }
  // Off: the same candidate is held before the critic, and the critic is
  // never called (F153-SC-003) — the path's behaviour as today.
  const off = fixture155("cgate", { extraConfig: PRE_CRITIC_ON, captureOutput: true });
  try {
    plant(off, TEST_PATH);
    assert.notEqual(await off.run(), 0, off.output());
    assert.deepEqual(off.commits(), ["init"]);
    assert.ok(
      off.output().includes("the pre-critic commit scan blocked the candidate"),
      off.output(),
    );
    assert.ok(!off.prompts().some((one) => one.role === "critic"), "the critic was never called");
  } finally {
    off.restore();
  }
});
