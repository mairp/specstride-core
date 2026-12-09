/**
 * T012 — the 13 switch rows of spec 155's "Rows of the `parity` profile"
 * (F155-FR-001, -002, -045; CQ-155-19 A): each row exists in
 * `packages/contracts/data/parity-profile.json` as numbers 154 to 166, owner
 * `155`, default `off`, `off` under `parity`, no register row yet, its output
 * fields named as data-model.md "Switches and keys" names them, and a key note
 * saying the register ends at DV-120 and its map at DV-122. And a proposal is
 * not a member: `frozen_signature` is not a stop reason of
 * `packages/contracts/data/stop-reasons.json`, `frozen-signature` is not a
 * blocked reason of `packages/contracts/data/run-state-machine.json`, and the
 * event types of `closed-set-deltas.md` row 8 are in no set of
 * `closed-sets.json`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { profileRow, rowOfKey } from "../src/profile/parity.ts";

const DATA_DIR = join(import.meta.dirname, "../data");
const DELTAS = join(
  import.meta.dirname,
  "../../../specs/155-true-rejections/contracts/closed-set-deltas.md",
);

type Row = {
  number: number;
  switch: string;
  key: string;
  keys: string[];
  keyNote: string;
  default: string;
  parity: string;
  owner: string;
  registerRows: string[];
  outputFields155?: string;
};

const data = (name: string): unknown => JSON.parse(readFileSync(join(DATA_DIR, name), "utf8"));

/** The 13 keys in spec order, with the output fields of data-model.md "Switches and keys". */
const ROWS_155: ReadonlyArray<{ number: number; key: string; fields: string }> = [
  {
    number: 154,
    key: "loop.rejections.reportRows",
    fields:
      "the five source-class rows, `unclassified`, the notice rows, the frozen-run rows, the shares",
  },
  { number: 155, key: "budget.lever.bound", fields: "the launch line, the lever call record" },
  { number: 156, key: "loop.digest.markerNotOk", fields: "the `not ok` marker lines" },
  {
    number: 157,
    key: "loop.digest.marks",
    fields: "the baseline and out-of-scope marks, the baseline capture record",
  },
  {
    number: 158,
    key: "loop.stop.frozenSignature",
    fields:
      "the stop reason line, the phase outcome, the trail, the `phase.skipped` event, the streak record",
  },
  {
    number: 159,
    key: "loop.diagnostician.signatureSource",
    fields: "the signature source in the call record",
  },
  { number: 160, key: "loop.diagnostician.idsOnly", fields: "the reduced diagnostician input" },
  {
    number: 161,
    key: "loop.diagnostician.cap",
    fields: "the cap line at launch, the refused-call warning",
  },
  { number: 162, key: "loop.feedback.handoffOutput", fields: "the digest lines in the handoff" },
  {
    number: 163,
    key: "loop.feedback.groundingDocs",
    fields: "the docs paths in the grounding snapshot",
  },
  {
    number: 164,
    key: "loop.feedback.oracle",
    fields: "the oracle declaration and its hash in the contract",
  },
  { number: 165, key: "launch.sliceCheck", fields: "the three findings and their ids" },
  {
    number: 166,
    key: "commitGate.fixtureExemption",
    fields: "the engine rule data hashed by F152-FR-017",
  },
];

const switches = (data("parity-profile.json") as { switches: Row[] }).switches;

test("T012: the 13 rows of spec 155 are the profile rows 154 to 166, owner 155", () => {
  const owned = switches.filter((row) => row.owner === "155");
  assert.equal(owned.length, 13);
  assert.deepEqual(
    owned.map((row) => row.number),
    ROWS_155.map((row) => row.number),
  );
  for (const expected of ROWS_155) {
    const row = owned.find((candidate) => candidate.number === expected.number) as Row;
    assert.equal(row.key, expected.key, `row ${expected.number}`);
    assert.equal(row.keys[0], expected.key, `row ${expected.number}: keys[0]`);
    assert.equal(row.default, "off", `${expected.key}: default`);
    assert.deepEqual(row.registerRows, [], `${expected.key}: no register row yet (CQ-155-19)`);
    assert.equal(row.outputFields155, expected.fields, `${expected.key}: output fields`);
    assert.match(row.keyNote, /the register ends at DV-120 \(its map at DV-122\)/);
    assert.ok(row.keyNote.startsWith(`\`${expected.key}\``), `${expected.key}: keyNote`);
    assert.notEqual(row.switch.trim(), "");
    // Reachable by its key through the profile loader, as every reader does.
    assert.equal(rowOfKey(expected.key)?.number, expected.number);
    assert.equal(profileRow(expected.number)?.owner, "155");
  }
  // The K of the stop stands at the stop's row.
  assert.equal(rowOfKey("loop.stop.frozenSignature.k")?.number, 158);
});

test("T012: every row of spec 155 is off under `parity` (F155-FR-001)", () => {
  for (const expected of ROWS_155) {
    const row = switches.find((candidate) => candidate.number === expected.number) as Row;
    assert.equal(row.parity, "off", `${expected.key} must be off under parity`);
    assert.equal(profileRow(expected.number)?.parity, "off");
  }
});

test("T012: `frozen_signature` is not a stop reason of stop-reasons.json (CQ-155-02 is a proposal)", () => {
  const reasons = (data("stop-reasons.json") as { stopReasons: Array<{ literal: string }> })
    .stopReasons;
  assert.equal(reasons.length, 16, "exactly the 16 of F100-FR-148");
  assert.ok(!reasons.some((row) => row.literal === "frozen_signature"));
});

test("T012: `frozen-signature` is not a blocked reason of run-state-machine.json (CQ-155-03 is open)", () => {
  const blocked = (
    data("run-state-machine.json") as {
      blockedReasons: Array<Record<string, string>>;
    }
  ).blockedReasons;
  assert.ok(blocked.length > 0);
  const reasons = blocked.map((row) => (row["Blocked reason"] ?? "").replace(/`/g, ""));
  assert.ok(!reasons.includes("frozen-signature"), reasons.join(", "));
  assert.ok(!JSON.stringify(blocked).includes("frozen_signature"));
});

test("T012: the event types of closed-set-deltas.md row 8 are in no set of closed-sets.json (a proposal is not a member)", () => {
  const deltas = readFileSync(DELTAS, "utf8");
  const row8 = deltas.split("\n").find((line) => /^\| 8 \| Event types \|/.test(line));
  assert.ok(row8, "closed-set-deltas.md holds row 8");
  const delta = (row8.split("|")[3] ?? "").trim();
  const proposed = [...delta.matchAll(/`([^`]+)`/g)]
    .map((match) => match[1] as string)
    .filter((literal) => !literal.endsWith(".json"));
  assert.deepEqual(proposed, [
    "phase.skipped",
    "stop.frozen",
    "lever.refused",
    "verification.baseline-captured",
  ]);
  const closedSets = data("closed-sets.json") as {
    closedSets: Array<{ number: number; members?: string; literals?: string[] }>;
  };
  for (const set of closedSets.closedSets) {
    for (const literal of proposed) {
      assert.ok(!(set.literals ?? []).includes(literal), `set ${set.number} holds ${literal}`);
      assert.ok(
        !(set.members ?? "").includes(`\`${literal}\``),
        `set ${set.number} names ${literal}`,
      );
    }
  }
});
