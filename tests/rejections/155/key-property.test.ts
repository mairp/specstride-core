/**
 * T028 — the key is a pure derivation (F155-SC-003; F155-FR-035): over every
 * rejection notice of the recorded workspace of feature 153 (T019:
 * `features/153-loop-feedback-speed/feedback/*.md` and
 * `set-aside/phase<N>/phase<N>.<k>.md`), 100 derivations of
 * `failingTestIdsOf` and of `keyOf` give the same values — under each answer
 * of the two rulings the key reads, and with both open.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
  failingTestIdsOf,
  keyOf,
  namedFailingTestsOf,
  type NoticeKeyRulings,
} from "../../../packages/verification/src/summary/failing-test-ids.ts";

const FEATURE = join(
  import.meta.dirname,
  "../../../packages/cli/test/fixtures/rejections/recorded-153-workspace/features/153-loop-feedback-speed",
);

/** Every rejection notice of the copy, by path, sorted. */
function noticesOfT019(): readonly { readonly path: string; readonly text: string }[] {
  const paths = [
    ...readdirSync(join(FEATURE, "feedback"))
      .filter((name) => name.endsWith(".md"))
      .map((name) => join(FEATURE, "feedback", name)),
    ...readdirSync(join(FEATURE, "set-aside")).flatMap((dir) =>
      readdirSync(join(FEATURE, "set-aside", dir))
        .filter((name) => /^phase\d+\.\d+\.md$/.test(name))
        .map((name) => join(FEATURE, "set-aside", dir, name)),
    ),
  ].sort();
  return paths.map((path) => ({ path, text: readFileSync(path, "utf8") }));
}

const RULINGS: readonly NoticeKeyRulings[] = [
  { "CQ-155-20": null, "CQ-155-21": null },
  { "CQ-155-20": "A", "CQ-155-21": "A" },
  { "CQ-155-20": "B", "CQ-155-21": "B" },
];

const DERIVATIONS = 100;

test("T028 100 derivations of failingTestIdsOf and keyOf over the notices of T019 give the same values (F155-SC-003)", () => {
  const notices = noticesOfT019();
  assert.equal(notices.length, 292, "the 290 set-aside rejection files and the 2 live notices");
  let digests = 0;
  for (const { path, text } of notices) {
    const digest = failingTestIdsOf(text);
    if (digest.digestPresent) digests += 1;
    const first = JSON.stringify(digest);
    const named = JSON.stringify(namedFailingTestsOf(text));
    const keys = RULINGS.map((rulings) => JSON.stringify(keyOf(digest, {}, rulings, text)));
    for (let n = 1; n < DERIVATIONS; n += 1) {
      const again = failingTestIdsOf(text);
      assert.equal(JSON.stringify(again), first, `${path}: derivation ${String(n)}`);
      assert.equal(JSON.stringify(namedFailingTestsOf(text)), named, `${path}: named ${String(n)}`);
      RULINGS.forEach((rulings, at) => {
        assert.equal(
          JSON.stringify(keyOf(again, {}, rulings, text)),
          keys[at],
          `${path}: key ${String(n)} under ${JSON.stringify(rulings)}`,
        );
      });
    }
  }
  // The eight digest-bearing notices of the record (grounding ledger M3).
  assert.equal(digests, 8, "8 notices carry a digest (T2, M3)");
});

test("T028 the record's bare notices are keyed by bytes only under CQ-155-20 A, and equal bytes give equal keys", () => {
  const notices = noticesOfT019();
  const phase4 = notices.filter(({ path }) => /\/set-aside\/phase4\/phase4\.\d+\.md$/.test(path));
  assert.equal(phase4.length, 92, "phase 4 holds 92 rejection files (M1)");
  const keys = new Set(
    phase4.map(({ text }) => keyOf(failingTestIdsOf(text), {}, RULINGS[1]!, text).key),
  );
  // M1: the 92 notices of phase 4 are one text — one key under KY-3A.
  assert.equal(keys.size, 1);
  for (const { text } of phase4) {
    assert.equal(keyOf(failingTestIdsOf(text), {}, RULINGS[2]!, text).key, null, "KY-3B: no key");
    assert.equal(keyOf(failingTestIdsOf(text), {}, RULINGS[0]!, text).reason, "ruling-open");
  }
});
