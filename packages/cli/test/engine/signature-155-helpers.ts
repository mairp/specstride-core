/**
 * The shared setup of the phase-13 tests of spec 155 (T136, T138, T143 to
 * T146: the moving signature and the diagnostician's cap).
 *
 * A fixture of `tests/fixtures/155/` with the switches of US5 asked on and a
 * copy of the ruling record whose rows the harness answers — CQ-155-24 with
 * its `value` (the cap's default, never a literal in the code) — handed to
 * the engine through the `rulingsRoot` seam (the pattern of
 * `frozen-155-helpers.ts`): the shipped record is never touched. Trial
 * rulings: the owner's answers are the record's, not these.
 *
 * No model is called: the stub `claude` of `tests/inertness/155/helpers.ts`
 * records every prompt it receives.
 */
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { fixture155, type Fixture155 } from "../../../../tests/inertness/155/helpers.ts";

/** One row of the ruling record, as a trial copy writes it. */
export type RulingRow = {
  readonly answer: string | null;
  readonly ruledOn: string | null;
  readonly value?: number | null;
};

/** CQ-155-24 answered A (3, equal to K): the cap's default in a trial copy. */
export const CAP_RULING_A: RulingRow = Object.freeze({
  answer: "A",
  ruledOn: "2026-12-09",
  value: 3,
});

/** CQ-155-24 answered B (1, today's one call per phase). */
export const CAP_RULING_B: RulingRow = Object.freeze({
  answer: "B",
  ruledOn: "2026-12-09",
  value: 1,
});

/**
 * A copy of the shipped ruling record under `dir` with `rows` applied; a row
 * absent from `rows` stays as shipped (`null`). The shipped record is read,
 * never written.
 */
export function rulingsCopyOf(dir: string, rows: Readonly<Record<string, RulingRow>> = {}): string {
  mkdirSync(dir, { recursive: true });
  const shippedFile = new URL("../../../contracts/data/rulings-155.json", import.meta.url);
  const shipped = JSON.parse(readFileSync(shippedFile, "utf8")) as {
    rows: Record<string, RulingRow>;
  };
  writeFileSync(
    join(dir, "rulings-155.json"),
    JSON.stringify({ ...shipped, rows: { ...shipped.rows, ...rows } }),
  );
  return dir;
}

/** A fixture with a directory holding its ruling copy. */
export type Phase13Fixture = Fixture155 & {
  readonly rulings: string;
};

/** The switches of phase 13 a fixture is asked to turn on. */
export type Phase13Switches = {
  readonly signatureSource?: boolean;
  readonly cap?: boolean;
};

/**
 * A fixture with the given switches of phase 13 asked on (and
 * `loop.digest.markerNotOk` where `markerNotOk` is set, so a `node --test`
 * notice lists its `not ok` lines and its digest names the failing tests),
 * and the ruling copy written.
 */
export function phase13Fixture(
  name: string,
  options: {
    readonly switches?: Phase13Switches;
    readonly markerNotOk?: boolean;
    readonly extraConfig?: Readonly<Record<string, unknown>>;
    readonly rulings?: Readonly<Record<string, RulingRow>>;
    readonly criticRejectsAlternately?: boolean;
    readonly gatePasses?: boolean;
    readonly tasks?: string;
    /** The stub diagnostician fails every call (T143: a failed call writes no hint). */
    readonly diagnosticianFails?: boolean;
    /** The first pass plants this secret, so attempt 1's approval commit is blocked (T136). */
    readonly plantsSecret?: string;
  } = {},
): Phase13Fixture {
  const f = fixture155(name, {
    captureOutput: true,
    extraConfig: {
      ...(options.switches?.signatureSource === true
        ? { "loop.diagnostician.signatureSource": true }
        : {}),
      ...(options.switches?.cap === true ? { "loop.diagnostician.cap": true } : {}),
      ...(options.markerNotOk === true ? { "loop.digest.markerNotOk": true } : {}),
      ...(options.extraConfig ?? {}),
    },
    ...(options.criticRejectsAlternately === true ? { criticRejectsAlternately: true } : {}),
    ...(options.gatePasses === true ? { gatePasses: true } : {}),
    ...(options.tasks === undefined ? {} : { tasks: options.tasks }),
    ...(options.diagnosticianFails === true ? { diagnosticianFails: true } : {}),
    ...(options.plantsSecret === undefined ? {} : { plantsSecret: options.plantsSecret }),
  }) as Phase13Fixture;
  // (writable: the run and the ruling directory are set below)
  (f as { rulings: string }).rulings = rulingsCopyOf(
    join(f.root, "rulings"),
    options.rulings ?? (options.switches?.cap === true ? { "CQ-155-24": CAP_RULING_A } : {}),
  );
  // The engine reads the ruling copy through the `rulingsRoot` seam (T015).
  const run = f.run;
  (f as unknown as { run: typeof f.run }).run = (seams, argv) =>
    run(
      seams === undefined ? { rulingsRoot: f.rulings } : { rulingsRoot: f.rulings, ...seams },
      argv,
    );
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

/** The events of a run of one type, in time order. */
export function eventsOf(f: Fixture155, type: string): readonly Record<string, unknown>[] {
  return f
    .events()
    .sort((left, right) => (left.at ?? "").localeCompare(right.at ?? ""))
    .filter((event) => event.type === type)
    .map((event) => event.data as Record<string, unknown>);
}

/** One record `specstride.lever-call/1` a run wrote (data-model.md D3). */
export type LeverCallRecord = {
  readonly schema: string;
  readonly role: string;
  readonly phase: number;
  readonly attempt: number;
  readonly outcome: string;
  readonly countsAgainst: { readonly cap: number | null; readonly bound: number | null };
  readonly signatureSource?: string | undefined;
  readonly signatureHash?: string | undefined;
  readonly ruleId: string;
};

/** The lever records among a fixture's records, in write order. */
export function leverRecordsOf(f: Fixture155): readonly LeverCallRecord[] {
  return f
    .records()
    .filter((record) => /\/features\/001-one\/lever\/\d+\.json$/.test(record.path))
    .sort((a, b) => (a.path < b.path ? -1 : 1))
    .map((record) => JSON.parse(record.text) as LeverCallRecord);
}

/** The red-gate notices of a phase on the control plane, by ordinal. */
export function noticesOf(
  f: Fixture155,
  phase: number,
): readonly { readonly ordinal: number; readonly text: string }[] {
  const pattern = new RegExp(`/feedback/phase${String(phase)}\\.(\\d+)\\.md$`);
  return f
    .records()
    .flatMap((record) => {
      const match = pattern.exec(record.path);
      return match === null ? [] : [{ ordinal: Number(match[1]), text: record.text }];
    })
    .sort((left, right) => left.ordinal - right.ordinal);
}

/** The recovery markers of a phase as the run left them, or `undefined`. */
export function markersOf(f: Fixture155, phase: number): Record<string, unknown> | undefined {
  const held = f
    .records()
    .find((record) => record.path.endsWith(`/recovery/phase${String(phase)}/markers.json`));
  return held === undefined ? undefined : (JSON.parse(held.text) as Record<string, unknown>);
}

/** The hint the diagnostician wrote for a phase, or `undefined` where none was written. */
export function hintOf(f: Fixture155, phase: number): string | undefined {
  return f
    .records()
    .find((record) => record.path.endsWith(`/recovery/phase${String(phase)}/hint.md`))?.text;
}

/** The lines of the cap the engine printed at launch (`diagnostician cap:`). */
export function capLinesOf(output: string): readonly string[] {
  return output.split("\n").filter((line) => /diagnostician cap: /u.test(line));
}

/** Whether a run entered a pause, blocked, halted or stopped on a budget: it must not, under the cap. */
export function assertNothingPaused(f: Fixture155, output: string): void {
  assert.deepEqual(
    f.events().filter((event) => /pause|blocked|halt|budget|wait|stop/i.test(event.type)),
    [],
    "no event of a pause, a block, a halt or a budget",
  );
  assert.equal(
    /paused|blocked:|budget-cap|halted|ended by the frozen-signature stop/i.test(output),
    false,
  );
}
