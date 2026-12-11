/**
 * The shared setup of the mark tests of spec 155 (T092 to T094): the tap
 * fixture with `loop.digest.marks` and `loop.digest.markerNotOk` asked on,
 * and a copy of the ruling record with CQ-155-26 answered A (once per base)
 * that the harness hands the engine through the `rulingsRoot` seam — the
 * switch refuses `on` while the row is open, and the shipped record is never
 * touched.
 */
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";
import { NOTICE_PATH } from "../../../../tests/inertness/155/baseline.ts";

/** The failing set of `fake-tap.mjs`, as TAP titles. */
export const OUTSIDE = "vendor/other/outside.test.ts > outside fails";
export const BASE = "src/tap/base.test.ts > fails on the base tree";
export const IN_SCOPE = [
  "src/tap/alpha.test.ts > alpha adds",
  "src/tap/beta.test.ts > beta rounds",
];
export const FLAKY = "src/tap/flaky.test.ts > fails in a batch, passes alone";

/** A fixture with a directory for the ruling copy. */
export type MarksFixture = ReturnType<typeof fixture155> & {
  readonly rulings: string;
  /** Make the baseline capture fail: its worker root cannot be made (a file stands there). */
  readonly failTheCapture: () => void;
};

/** The tap fixture with the marks asked on and the ruling copy written. */
export function marksFixture(): MarksFixture {
  const f = fixture155("tap", {
    extraConfig: { "loop.digest.marks": true, "loop.digest.markerNotOk": true },
  }) as MarksFixture;
  const rulings = join(f.root, "rulings");
  mkdirSync(rulings);
  const shipped = JSON.parse(
    readFileSync(new URL("../../../contracts/data/rulings-155.json", import.meta.url), "utf8"),
  ) as { rows: Record<string, { answer: string | null; ruledOn: string | null }> };
  writeFileSync(
    join(rulings, "rulings-155.json"),
    JSON.stringify({
      ...shipped,
      rows: { ...shipped.rows, "CQ-155-26": { answer: "A", ruledOn: "2026-12-08" } },
    }),
  );
  f.rulings = rulings;
  f.failTheCapture = (): void => {
    mkdirSync(join(f.home, ".specstride"), { recursive: true });
    writeFileSync(join(f.home, ".specstride", "worker-roots"), "not a directory\n");
  };
  return f;
}

/** The red-gate notice of phase 1's attempt 1, from the control plane. */
export function firstNoticeOf(f: ReturnType<typeof fixture155>): string {
  const notice = f
    .records()
    .find((record) => NOTICE_PATH.test(record.path) && /phase1\.1\.md$/u.test(record.path));
  assert(notice !== undefined, "attempt 1's red-gate notice exists");
  return notice.text;
}

/** The digest of a notice: from the first command heading to `## References`. */
export function digestOf(notice: string): string {
  const from = notice.indexOf("### CMD-");
  const to = notice.indexOf("## References");
  assert(from > 0 && to > from, `the notice holds its digest:\n${notice}`);
  return notice.slice(from, to);
}

/** The lines of a text that stand outside every fence. */
export function outsideFences(text: string): readonly string[] {
  const out: string[] = [];
  let fenced = false;
  for (const line of text.split("\n")) {
    if (line.startsWith("```")) fenced = !fenced;
    else if (!fenced) out.push(line);
  }
  return out;
}
