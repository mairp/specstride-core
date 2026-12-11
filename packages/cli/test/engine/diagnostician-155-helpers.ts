/**
 * The shared setup of the diagnostician's-input tests of spec 155 (T099 to
 * T101): the tap fixture with `loop.diagnostician.idsOnly` asked on, and a
 * copy of the ruling record with CQ-155-04 answered A that the harness hands
 * the engine through the `rulingsRoot` seam — the switch refuses `on` while
 * the row is open, and the shipped record is never touched (the pattern of
 * `marks-155-helpers.ts`).
 *
 * No model is called: the stub `claude` of `tests/inertness/155/helpers.ts`
 * records every prompt it receives (`prompts.jsonl` of the fixture's `HOME`).
 */
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { fixture155, type Fixture155 } from "../../../../tests/inertness/155/helpers.ts";

/** A fixture with a directory for the ruling copy. */
export type RulingFixture = Fixture155 & {
  readonly rulings: string;
};

/** The tap fixture with the given keys asked on and the ruling copy written (CQ-155-04: A). */
export function idsOnlyFixture(
  options: { readonly extraConfig?: Readonly<Record<unknown>> } = {},
): RulingFixture {
  const f = fixture155("tap", {
    extraConfig: { "loop.diagnostician.idsOnly": true, ...(options.extraConfig ?? {}) },
  }) as RulingFixture;
  const rulings = join(f.root, "rulings");
  mkdirSync(rulings);
  const shipped = JSON.parse(
    readFileSync(new URL("../../../contracts/data/rulings-155.json", import.meta.url), "utf8"),
  ) as { rows: Record<string, { answer: string | null; ruledOn: string | null }> };
  writeFileSync(
    join(rulings, "rulings-155.json"),
    JSON.stringify({
      ...shipped,
      rows: { ...shipped.rows, "CQ-155-04": { answer: "A", ruledOn: "2026-12-08" } },
    }),
  );
  f.rulings = rulings;
  return f;
}

/** The prompts the stub recorded for one role, in call order. */
export function promptsOf(
  f: Fixture155,
  role: "diagnostician" | "critic" | "proposer",
): readonly string[] {
  return f
    .prompts()
    .filter((prompt) => prompt.role === role)
    .map((prompt) => prompt.prompt);
}

/**
 * The text of one band of the diagnostician's prompt (`## The attempts so
 * far`, `## The feedback`): what stands inside its `SPECSTRIDE-OUTSIDE` block,
 * from the band's heading to the next `## ` heading.
 */
export function bandOf(prompt: string, heading: string): string {
  const at = prompt.indexOf(`${heading}\n`);
  assert(at >= 0, `the prompt holds the band ${heading}`);
  const rest = prompt.slice(at + heading.length + 1);
  const open = rest.indexOf(">>>\n");
  assert(open >= 0, `the band ${heading} opens an outside block`);
  const end = rest.indexOf("\n<<<END SPECSTRIDE-OUTSIDE", open);
  assert(end >= 0, `the band ${heading} closes its outside block`);
  return rest.slice(open + 4, end);
}

/** The lines of a text, without its empty lines. */
export function linesOf(text: string): readonly string[] {
  return text.split("\n").filter((line) => line.trim() !== "");
}

/** What must never reach the diagnostician under CQ-155-04 A (F155-FR-030). */
export const NOT_IDS_ONLY: readonly (readonly [string, RegExp])[] = [
  ["a marker line of the list", /^- `/mu],
  ["a marker prefix", /^FAILED |^ERROR |^not ok /mu],
  ["the markers heading", /Failing assertions \/ tests:/u],
  ["an argument line", /^`[^\n]*` {2}\(cwd: /mu],
  ["a passing TAP line of the stream", /^ok \d+ - /mu],
  ["the stream's TAP header", /^TAP version|^1\.\.\d+|^# (tests|pass|fail) \d+/mu],
  ["a tail heading", /stdout \(last \d+ lines\)|stderr \(last \d+ lines\)/u],
  ["a fence", /^```/mu],
  ["a mark", /^marks: |^baseline: /mu],
  ["a flaky line", /^flaky: /mu],
  ["a count", /\d+ more/u],
  ["the rejection heading", /REJECTED/u],
  ["a reference", /## References/u],
];

/** A reduced text: every line is a command heading or an id, and holds none of `NOT_IDS_ONLY`. */
export function assertIdsOnly(text: string, what: string, ids: readonly string[]): void {
  for (const [name, pattern] of NOT_IDS_ONLY)
    assert.equal(pattern.test(text), false, `${what} holds no ${name}:\n${text}`);
  for (const line of linesOf(text)) {
    assert.ok(
      /^### CMD-[0-9a-f]{20} — exit \d+$/u.test(line) || ids.includes(line),
      `${what}: every line is a command heading or a failing id: ${JSON.stringify(line)}`,
    );
  }
}
