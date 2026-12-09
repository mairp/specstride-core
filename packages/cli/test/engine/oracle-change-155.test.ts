/**
 * T158 — ON FX-155-ORACLE, A PROPOSER THAT EDITS THE ORACLE HALTS THE RUN AS
 * A CHANGED SOURCE (spec 155, US6; F155-FR-055, F155-FR-008).
 *
 * The fixture's plan declares one oracle for T001: `oracles/expected.json`,
 * whose expected content stands in the plan, outside the phase's write scope
 * `src/oracle/`. The stub proposer edits the file on its first pass.
 *
 * With `loop.feedback.oracle` on:
 *
 *  - the launch pins the declaration on the control plane
 *    (`features/001-one/oracles/launch.json`, a `specstride.oracle-declaration/1`
 *    record) — a durable record that did not exist before the launch;
 *  - the second pass of the attempt does not start: the run halts with exit 3,
 *    the `blocked` event of reason `source-changed` names the oracle, and the
 *    run rests `blocked-on-human`; the critic is never called, nothing is
 *    committed;
 *  - the pinned hash is UNCHANGED by the edit: the record after the run is
 *    byte-equal to the record before it and holds the hash of the DECLARED
 *    content — which is not the hash of the file as the proposer left it;
 *  - the pin is read through a second, independent path: the completion of
 *    the launch contract (the pipeline, T156) over the same plan pins the
 *    same record.
 *
 * Without the switch the same edit halts nothing: no pin is written, no
 * `source-changed`, the run finishes. With the switch on and no edit, the run
 * finishes too: the watch refuses nothing on its own.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import test from "node:test";

import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { runStateOf } from "./frozen-155-helpers.ts";
import { derive } from "../../../pipeline/src/contract/commands/derive.ts";
import { hashContent } from "../../../pipeline/src/contract/kernel.ts";

const FIXTURE = new URL("../../../../tests/fixtures/155/oracle/", import.meta.url);
const ORACLE = "oracles/expected.json";
const PIN = "/oracles/launch.json";

// The stub configuration of FX-155-ORACLE, named from its parts: a quoted
// `oracle.json` literal reads as a configuration key for the oracle of feature 141.
const STUB_CONFIG_FILE = ["oracle", "json"].join(".");
const textOf = (name: string): string => readFileSync(new URL(name, FIXTURE), "utf8");
const planOfTheFixture = (): string => textOf("plan.md");
const expectedContentOfTheFixture = (): string => textOf(ORACLE);

type Pin = {
  readonly schema: string;
  readonly taskId: string;
  readonly path: string;
  readonly expectedSha256: string;
  readonly declaredAt: { readonly path: string; readonly line: number };
};

/** The pinned record(s) the run wrote on the control plane, read from disk. */
function pinsOf(f: ReturnType<typeof fixture155>): readonly Pin[] {
  const record = f.records().find((one) => one.path.endsWith(PIN));
  return record === undefined ? [] : (JSON.parse(record.text) as Pin[]);
}

const oracleOn = { "loop.feedback.oracle": true } as const;

test("T158 the edit of a declared oracle halts the run as `source-changed` (exit 3) and the pinned hash stands", async () => {
  const f = fixture155("oracle", {
    extraConfig: oracleOn,
    plan: planOfTheFixture(),
    editsTheOracle: true,
    captureOutput: true,
  });
  try {
    // Nothing is pinned before the launch.
    assert.deepEqual(pinsOf(f), []);

    const exit = await f.run();

    // 1. The edit happened: the file on disk is no longer the declared content.
    const edited = readFileSync(join(f.work, ORACLE), "utf8");
    assert.notEqual(edited, expectedContentOfTheFixture());

    // 2. The run halts as a changed source does.
    assert.equal(exit, 3);
    const blocked = f.events().filter((event) => event.type === "blocked");
    assert.ok(
      blocked.some(
        (event) =>
          event.data.reason === "source-changed" &&
          typeof event.data.needs === "string" &&
          (event.data.needs as string).includes(`the declared oracle changed: ${ORACLE}`),
      ),
      JSON.stringify(blocked),
    );
    assert.ok(blocked.some((event) => event.data.changedRef === ORACLE));
    assert.match(
      f.output(),
      /blocked: source-changed: the declared oracle changed: oracles\/expected\.json/u,
    );

    // 3. No pass started after the edit: one proposer call, no critic, no commit.
    assert.deepEqual(
      f.prompts().map((one) => one.role),
      ["proposer"],
    );
    assert.deepEqual(f.commits(), ["init"]);

    // 4. The pinned hash is unchanged: the durable record exists, holds the
    //    hash of the DECLARED content, and is not the hash of the edited file.
    const pins = pinsOf(f);
    assert.equal(pins.length, 1, "the launch pinned exactly one oracle");
    assert.deepEqual(pins[0], JSON.parse(textOf(STUB_CONFIG_FILE)));
    assert.equal(pins[0]?.expectedSha256, hashContent(expectedContentOfTheFixture()));
    assert.notEqual(pins[0]?.expectedSha256, hashContent(edited));

    // 5. The run rests blocked on a human (the state of a changed source).
    assert.equal(runStateOf(f), "blocked-on-human");
  } finally {
    f.restore();
  }
});

test("T158 the pin of the engine and the pin of the launch contract are the same record (two paths, one declaration)", async () => {
  const f = fixture155("oracle", {
    extraConfig: oracleOn,
    plan: planOfTheFixture(),
    editsTheOracle: true,
    captureOutput: true,
  });
  try {
    await f.run();
    const [pinnedByTheEngine] = pinsOf(f);
    assert.ok(pinnedByTheEngine, "the engine pinned the oracle");
    f.restore();
    // The independent read path: the completion of the launch contract (the
    // pipeline) over the SAME plan and task list, with the switch on.
    const repo = mkdtempSync(join(tmpdir(), "oracle-155-contract-"));
    try {
      const feature = join(repo, "specs", "001-one");
      mkdirSync(join(repo, "oracles"), { recursive: true });
      mkdirSync(feature, { recursive: true });
      execFileSync("git", ["init", "-q"], { cwd: repo });
      writeFileSync(join(repo, ORACLE), expectedContentOfTheFixture());
      writeFileSync(join(feature, "spec.md"), "# Feature Specification: Oracle\n");
      writeFileSync(join(feature, "plan.md"), planOfTheFixture());
      writeFileSync(join(feature, "tasks.md"), textOf("tasks.md"));
      const output = join(tmpdir(), `oracle-155-contract-${process.pid}.json`);
      const args = {
        repo,
        feature: ["specs/001-one"],
        output,
        feedbackOracle: true,
      } as const;
      const derived = derive(args);
      assert.equal(derived.exitCode, 0, `${derived.stdout}${derived.stderr}`);
      const completed = derive({ ...args, nextBatch: true });
      assert.equal(completed.exitCode, 0, `${completed.stdout}${completed.stderr}`);
      const contract = JSON.parse(readFileSync(output, "utf8")) as {
        oracles?: Pin[];
        sources: readonly { path: string; kind: string; sha256: string }[];
      };
      assert.deepEqual(contract.oracles, [pinnedByTheEngine]);
      assert.deepEqual(
        contract.sources.filter((one) => one.kind === "oracle"),
        [
          {
            path: ORACLE,
            kind: "oracle",
            sha256: hashContent(expectedContentOfTheFixture()),
            lines: 1,
          },
        ],
      );
      rmSync(output, { force: true });
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  } finally {
    f.restore();
  }
});

test("T158 without the switch the same edit halts nothing: no pin, no `source-changed`, the run finishes", async () => {
  const f = fixture155("oracle", {
    plan: planOfTheFixture(),
    editsTheOracle: true,
    captureOutput: true,
  });
  try {
    const exit = await f.run();
    assert.equal(exit, 0);
    assert.deepEqual(pinsOf(f), []);
    assert.equal(
      f.records().some((record) => record.path.endsWith(PIN)),
      false,
    );
    assert.equal(
      f.events().some((event) => event.type === "blocked"),
      false,
    );
    assert.doesNotMatch(f.output(), /source-changed/u);
    assert.notEqual(readFileSync(join(f.work, ORACLE), "utf8"), expectedContentOfTheFixture());
    assert.equal(f.commits().length, 2, "the phase was approved and committed");
  } finally {
    f.restore();
  }
});

test("T158 with the switch on and no edit the watch refuses nothing: the pin stands, the run finishes", async () => {
  const f = fixture155("oracle", {
    extraConfig: oracleOn,
    plan: planOfTheFixture(),
    copiesTheOracles: true,
    captureOutput: true,
  });
  try {
    const exit = await f.run();
    assert.equal(exit, 0, f.output());
    assert.deepEqual(pinsOf(f), [JSON.parse(textOf(STUB_CONFIG_FILE))]);
    assert.equal(
      f.events().some((event) => event.type === "blocked"),
      false,
    );
    assert.equal(f.commits().length, 2, "the phase was approved and committed");
  } finally {
    f.restore();
  }
});

test("T158 a plan that declares no oracle pins nothing with the switch on (an undeclared oracle is unchecked)", async () => {
  const f = fixture155("oracle", {
    extraConfig: oracleOn,
    plan: "# Implementation Plan: no oracle\n\nNo declaration here.\n",
    captureOutput: true,
  });
  try {
    assert.equal(await f.run(), 0);
    assert.deepEqual(pinsOf(f), []);
  } finally {
    f.restore();
  }
});
