/**
 * T182 (feature 155, US8; F155-FR-074, -068) — under `parity` the critic's
 * quota wait runs ONLY as its register row rules, and this test READS THE
 * ROW'S ANSWER FROM THE RULING RECORD.
 *
 * The row is CQ-155-09 (spec.md §Clarifications: "the register row of the
 * critic quota wait, in the tree (`critic-quota-wait-154`)"; answered A on
 * 2026-12-09: "a row with the ruling for the wait", with the new nonce and
 * session of F155-FR-067). Its record is `specstride.rulings-155/1`
 * (`packages/contracts/data/rulings-155.json`), read through `rulingOf`;
 * `null` means "the wait's state under `parity` stays unconfirmed"
 * (data-model.md D13), and an unconfirmed wait does not run there: a quota
 * line is then the as-is fail-safe, MALFORMED and rejected (F155-FR-065).
 *
 * FX-155-QUOTA (`criticVariant: "once"`) under the `parity` profile, with
 * EVERY switch of spec 155 asked on (a switch is never on under `parity`):
 *
 *  1. the shipped record — the answer is read, and the run waits exactly as
 *     the answer says (A: one wait, a re-call with a new nonce, approved on
 *     the first attempt); the shipped record is not written;
 *  2. a copy of the record under a temporary root (T128's form) where the
 *     row is `null` — unconfirmed: NO wait, the line is MALFORMED and the
 *     attempt is rejected;
 *  3. the same copy with the row answered A — the wait runs: the behaviour
 *     follows the record, not a constant of the engine;
 *  4. the default profile with the `null` copy — the wait of the tree runs
 *     all the same: the row rules `parity` only;
 *  5. under `parity`, with every switch asked on, no record, line or event
 *     of the lever bound exists (F155-FR-001, -074).
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { rulingOf } from "../../../packages/contracts/src/rulings/rulings-155.ts";
import { fixture155 } from "./helpers.ts";

const RULINGS_FILE = "packages/contracts/data/rulings-155.json";

/** The sha256 of a file's bytes. */
function sha256Of(path: string): string {
  return createHash("sha256")
    .update(readFileSync(join(import.meta.dirname, "../../..", path)))
    .digest("hex");
}

/** A copy of the ruling record under a temporary root, with CQ-155-09 as given. */
function rulingRootWith(answer: "A" | null): { readonly dir: string; readonly remove: () => void } {
  const dir = mkdtempSync(join(tmpdir(), "specstride-155-cq09-"));
  const record = JSON.parse(
    readFileSync(join(import.meta.dirname, "../../..", RULINGS_FILE), "utf8"),
  ) as {
    rows: Record<string, { answer: string | null; ruledOn: string | null }>;
  };
  record.rows["CQ-155-09"] =
    answer === "A" ? { answer: "A", ruledOn: "2026-12-09" } : { answer: null, ruledOn: null };
  writeFileSync(join(dir, "rulings-155.json"), `${JSON.stringify(record, null, 2)}\n`);
  return { dir, remove: () => rmSync(dir, { recursive: true, force: true }) };
}

/** One run of FX-155-QUOTA under a profile, with the wait's clock asleep at once. */
async function quotaRun(
  profile: "parity" | undefined,
  seams: Record<string, unknown> = {},
): Promise<{
  readonly f: ReturnType<typeof fixture155>;
  readonly exit: number;
  readonly slept: readonly number[];
}> {
  const f = fixture155("quota", {
    criticVariant: "once",
    captureOutput: true,
    everySwitchOn: true,
    ...(profile === undefined ? {} : { profile }),
  });
  const slept: number[] = [];
  const exit = await f.run({
    ...seams,
    criticQuotaClock: {
      now: () => Date.now,
      sleep: async (ms) => {
        slept.push(ms);
      },
    },
  } as never);
  return { f, exit, slept };
}

test("T182 the row's answer is read from the ruling record: CQ-155-09", () => {
  const ruling = rulingOf("CQ-155-09");
  assert.notEqual(ruling, null, "the record holds the row");
  assert.equal(ruling?.answer, "A", "answered A by the owner's delegate on 2026-12-09");
  // A copy under another root is read in its place (T015); the shipped one is not.
  const copy = rulingRootWith(null);
  try {
    assert.equal(
      rulingOf("CQ-155-09", { dir: copy.dir, readText: (p) => readFileSync(p, "utf8") }),
      null,
    );
    assert.equal(rulingOf("CQ-155-09")?.answer, "A");
  } finally {
    copy.remove();
  }
});

test("T182 under parity the wait runs as the shipped record rules (A): one wait, a re-call with a new nonce, approved", async () => {
  const before = sha256Of(RULINGS_FILE);
  const answer = rulingOf("CQ-155-09")?.answer ?? null;
  const { f, exit, slept } = await quotaRun("parity");
  try {
    if (answer === "A") {
      assert.deepEqual(slept, [1_800_000], "the wait ran, once");
      assert.match(f.output(), /critic not reached: quota_window; waiting 1800s \(attempt 1\/3\)/);
    } else {
      assert.deepEqual(slept, [], "unconfirmed: the wait does not run under parity");
    }
    assert.equal(exit, answer === "A" ? 0 : 2, f.output());
    assert.equal(sha256Of(RULINGS_FILE), before, "the shipped record was not written");

    const critic = f.prompts().filter((one) => one.role === "critic");
    const nonces = critic.map((one) => /VERDICT ([0-9a-f]+):/.exec(one.prompt)?.[1] ?? "");
    assert.equal(critic.length, answer === "A" ? 2 : 3);
    assert.equal(new Set(nonces).size, nonces.length, "every call carries its own nonce");
    const verdicts = f
      .events()
      .filter((event) => event.type === "critic.call")
      .map((event) => event.data.outcome);
    if (answer === "A") {
      assert.deepEqual(verdicts, ["APPROVED"]);
      assert.deepEqual(
        f
          .events()
          .filter((event) => event.type === "attempt.ended")
          .map((e) => e.data.endCause),
        ["approved"],
      );
    }
    assertNoLeverOfTheRun(f);
  } finally {
    f.restore();
  }
});

test("T182 under parity an unconfirmed row (null) does not run the wait: the quota line is MALFORMED and rejected, as-is", async () => {
  const copy = rulingRootWith(null);
  try {
    const { f, exit, slept } = await quotaRun("parity", { rulingsRoot: copy.dir });
    try {
      assert.deepEqual(slept, []);
      assert.equal(f.output().includes("critic not reached"), false);
      assert.equal(f.events().filter((event) => event.type === "run.paused").length, 0);
      // No retry inside the judgement: ONE critic call on the attempt, and
      // the quota line is scored by the as-is fail-safe.
      assert.deepEqual(
        f
          .events()
          .filter((event) => event.type === "critic.call")
          .map((event) => [event.data.promptRef, event.data.outcome]),
        [
          ["gate:1:1:prompt", "MALFORMED"],
          ["gate:1:2:prompt", "APPROVED"],
        ],
      );
      assert.deepEqual(
        f
          .events()
          .filter((event) => event.type === "attempt.ended")
          .map((e) => e.data.endCause),
        ["malformed", "approved"],
      );
      assert.match(f.output(), /critic returned no usable verdict \(MALFORMED 1\/3\)/);
      // The loop went on to a second attempt, which the stub answers with a
      // verdict (it answers the quota line on its first call only).
      assert.equal(exit, 0, f.output());
      assertNoLeverOfTheRun(f);
    } finally {
      f.restore();
    }
  } finally {
    copy.remove();
  }
});

test("T182 under parity the same copy answered A runs the wait: the run follows the record, not a constant", async () => {
  const copy = rulingRootWith("A");
  try {
    const { f, exit, slept } = await quotaRun("parity", { rulingsRoot: copy.dir });
    try {
      assert.deepEqual(slept, [1_800_000]);
      assert.equal(f.prompts().filter((one) => one.role === "critic").length, 2);
      assert.deepEqual(
        f
          .events()
          .filter((event) => event.type === "critic.call")
          .map((event) => event.data.outcome),
        ["APPROVED"],
      );
      assert.equal(exit, 0, f.output());
      assertNoLeverOfTheRun(f);
    } finally {
      f.restore();
    }
  } finally {
    copy.remove();
  }
});

test("T182 the default profile keeps the wait of the tree whatever the row holds: the row rules parity only", async () => {
  const copy = rulingRootWith(null);
  try {
    const { f, exit, slept } = await quotaRun(undefined, { rulingsRoot: copy.dir });
    try {
      assert.deepEqual(slept, [1_800_000]);
      assert.equal(f.prompts().filter((one) => one.role === "critic").length, 2);
      assert.deepEqual(
        f
          .events()
          .filter((event) => event.type === "critic.call")
          .map((event) => event.data.outcome),
        ["APPROVED"],
      );
      assert.equal(exit, 0, f.output());
    } finally {
      f.restore();
    }
  } finally {
    copy.remove();
  }
});

/** F155-FR-001, -074: with every switch asked on under `parity`, no lever record or line exists. */
function assertNoLeverOfTheRun(f: ReturnType<typeof fixture155>): void {
  assert.equal(f.output().includes("bound: per attempt"), false, "no bound line under parity");
  assert.deepEqual(
    f.records().filter((record) => /\/lever\//.test(record.path)),
    [],
    "no ledger of the kind `lever` under parity",
  );
  assert.deepEqual(
    f.events().filter((event) => /^(lever\.|budget\.lever)/.test(event.type)),
    [],
  );
}
