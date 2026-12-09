/**
 * The shared setup of the frozen-signature tests of spec 155 (T109, T110):
 * the frozen fixture with `loop.stop.frozenSignature` (and `markerNotOk`, so
 * the key is the failing id) asked on, and a copy of the ruling record with
 * the four rows the switch needs answered A — CQ-155-03, -16, -20, -21 —
 * that the harness hands the engine through the `rulingsRoot` seam (the
 * pattern of `marks-155-helpers.ts`): the shipped record is never touched.
 * Trial rulings: the owner's answers are the record's, not these.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { fixture155 } from "../../../../tests/inertness/155/helpers.ts";

/** The ruling rows `loop.stop.frozenSignature` refuses `on` without (T016). */
export const FROZEN_SIGNATURE_RULINGS = Object.freeze([
  "CQ-155-03",
  "CQ-155-16",
  "CQ-155-20",
  "CQ-155-21",
] as const);

/** The ruling copy with `answers` applied (a row absent from `answers` stays null). */
export function frozenRulingsCopy(
  dir: string,
  answers: Readonly<Record<string, string>> = Object.fromEntries(
    FROZEN_SIGNATURE_RULINGS.map((row) => [row, "A"]),
  ),
): string {
  mkdirSync(dir, { recursive: true });
  const shipped = JSON.parse(
    readFileSync(new URL("../../../contracts/data/rulings-155.json", import.meta.url), "utf8"),
  ) as { rows: Record<string, { answer: string | null; ruledOn: string | null }> };
  writeFileSync(
    join(dir, "rulings-155.json"),
    JSON.stringify({
      ...shipped,
      rows: {
        ...shipped.rows,
        ...Object.fromEntries(
          Object.entries(answers).map(([row, answer]) => [row, { answer, ruledOn: "2026-12-09" }]),
        ),
      },
    }),
  );
  return dir;
}

/** A fixture of the frozen family with a directory holding its ruling copy. */
export type FrozenFixture = ReturnType<typeof fixture155> & {
  readonly rulings: string;
};

/** The frozen fixture with the stop asked on, its ruling copy written. */
export function frozenFixture(
  name: string = "frozen",
  options: {
    readonly extraConfig?: Readonly<Record<string, unknown>>;
    readonly answers?: Readonly<Record<string, string>>;
    readonly stopAskedOn?: boolean;
    /** Keys of the PROJECT file (`<workdir>/specstride.yaml`), the layer that only narrows. */
    readonly project?: Readonly<Record<string, number | boolean | string>>;
  } = {},
): FrozenFixture {
  const f = fixture155(name, {
    captureOutput: true,
    extraConfig: {
      "loop.digest.markerNotOk": true,
      ...(options.stopAskedOn === false ? {} : { "loop.stop.frozenSignature": true }),
      ...options.extraConfig,
    },
  }) as FrozenFixture;
  if (options.project !== undefined) {
    const lines = Object.entries(options.project).map(
      ([key, value]) => `"${key}": ${JSON.stringify(value)}\n`,
    );
    writeFileSync(join(f.work, "specstride.yaml"), `schema: 1\n${lines.join("")}`);
  }
  f.rulings = frozenRulingsCopy(join(f.root, "rulings"), options.answers);
  return f;
}

/** The line the engine prints when the stop ends a phase, without the paths of a run. */
export const ENDED_BY_THE_STOP =
  /ended by the frozen-signature stop \((FS-\d)\): (\d+) consecutive equal gate failures, attempts (\d+)–(\d+); not approved/u;

/** What the engine printed about the end of a run: the stop's line and the DIGEST line. */
export function endLinesOf(output: string): readonly string[] {
  return output
    .split("\n")
    .map((line) => line.replace(/^\[001-one\] /u, ""))
    .filter((line) => ENDED_BY_THE_STOP.test(line) || /^DIGEST exit=/u.test(line))
    .map((line) =>
      line.replace(/ run=run-[0-9a-f-]+/u, "").replace(/cost_usd=[0-9.]+/u, "cost_usd=<n>"),
    );
}

/** The ledger counts of a phase. */
export function ledgerOf(
  f: ReturnType<typeof fixture155>,
  phase: number,
): {
  readonly rejectCount: number;
  readonly phaseAttemptOrdinal: number;
  readonly malformedStreak: number;
} {
  const record = f.records().find((r) => /\/features\/001-one\/ledger\.json$/u.test(r.path));
  const ledger = JSON.parse(record?.text ?? "{}") as Record<
    string,
    { rejectCount: number; phaseAttemptOrdinal: number; malformedStreak: number }
  >;
  return ledger[String(phase)] ?? { rejectCount: 0, phaseAttemptOrdinal: 0, malformedStreak: 0 };
}

/** The `run.ended` events of a run. */
export function runEndsOf(f: ReturnType<typeof fixture155>): readonly Record<string, unknown>[] {
  return f
    .events()
    .filter((event) => event.type === "run.ended")
    .map((event) => event.data as Record<string, unknown>);
}

/** The ordinals of the attempts a run started in a phase, in order. */
export function attemptsStartedOf(
  f: ReturnType<typeof fixture155>,
  phase: number,
): readonly number[] {
  return (
    f
      .events()
      // In time order: the event files of two runs (a run and its resume) sort
      // by path, not by time.
      .sort((left, right) => (left.at ?? "").localeCompare(right.at ?? ""))
      .filter((event) => event.type === "attempt.started" && event.data.phase === phase)
      .map((event) => event.data.attempt as number)
  );
}

/** The red-gate notices of a phase on the control plane, by ordinal. */
export function noticesOf(
  f: ReturnType<typeof fixture155>,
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
