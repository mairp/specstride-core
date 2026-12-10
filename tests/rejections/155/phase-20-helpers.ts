/**
 * Helpers of the polish tests of spec 155 (Phase 20: T197, T198, T201, T202).
 *
 * One way to run a stub fixture of the feature with EVERY switch on under
 * trial rulings: a copy of the shipped ruling record with every row answered
 * `A` (CQ-155-24 with the value 3, the option its recommendation names), written
 * into a temporary root of the fixture and read by the engine through the
 * `rulingsRoot` seam. The repository's `packages/contracts/data/rulings-155.json`
 * is never written (F155-FR-011; CQ-155-17 A). The quota wait's clock is the
 * seam of phase 18, so a quota fixture does not sleep its window.
 *
 * The nine stub fixtures of `contracts/fixtures-155.json` (T022), each with the
 * options its own shape needs. No paid or external model API is called.
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { fixture155, type Fixture155 } from "../../inertness/155/helpers.ts";
import {
  rejectionsConfigurationOf,
  SWITCHES_155,
  type Switch155Key,
} from "../../../packages/cli/src/engine/loop-config.ts";

export const REPO = join(import.meta.dirname, "../../..");

/** The trial clock of the quota wait (phase 18): the sleep returns at once. */
export const QUOTA_CLOCK: { now: () => number; sleep: () => Promise<void> } = {
  now: () => Date.now(),
  sleep: async () => {},
};

/** The nine stub fixtures of the feature, by directory name under `tests/fixtures/155/`. */
export const STUB_FIXTURES = [
  "tap",
  "frozen",
  "moving",
  "deps",
  "bound",
  "slice",
  "oracle",
  "cgate",
  "quota",
] as const;

export type StubFixture = (typeof STUB_FIXTURES)[number];

/** The 13 switch keys of the feature, in the register's order. */
export const ALL_SWITCH_KEYS: readonly string[] = SWITCHES_155.map((row) => row.key);

/** The switches of tiers A and B (plan.md "Delivery slices"): P1 to P7. */
export const TIERS_A_AND_B: readonly string[] = [
  "loop.rejections.reportRows",
  "budget.lever.bound",
  "loop.digest.markerNotOk",
  "loop.digest.marks",
  "loop.stop.frozenSignature",
  "loop.diagnostician.signatureSource",
  "loop.diagnostician.idsOnly",
  "loop.diagnostician.cap",
  "loop.feedback.handoffOutput",
  "loop.feedback.groundingDocs",
  "loop.feedback.oracle",
  "launch.sliceCheck",
];
/** The switches of tier C (P8): the fixture exemption; the capacity reply is the row of CQ-155-09. */
export const TIER_C: readonly string[] = ["commitGate.fixtureExemption"];

/**
 * A copy of the shipped ruling record with every row answered A (trial
 * rulings; CQ-155-24 with the value 3), under a fresh directory of the
 * fixture's root.
 */
export function allAnsweredRoot(f: Fixture155): string {
  const dir = mkdtempSync(join(f.root, "rulings-all-a-"));
  writeFileSync(join(dir, "rulings-155.json"), allAnsweredRecordText());
  return dir;
}

/** The text of the all-A trial ruling record, from the SHIPPED record (read only). */
export function allAnsweredRecordText(): string {
  const shipped = JSON.parse(
    readFileSync(join(REPO, "packages/contracts/data/rulings-155.json"), "utf8"),
  ) as { schema: string; rows: Record<string, { answer: string | null; ruledOn: string | null }> };
  return `${JSON.stringify(
    {
      schema: shipped.schema,
      rows: Object.fromEntries(
        Object.keys(shipped.rows).map((row) => [
          row,
          { answer: "A", ruledOn: "2026-12-10", ...(row === "CQ-155-24" ? { value: 3 } : {}) },
        ]),
      ),
    },
    null,
    2,
  )}\n`;
}

export type AllOnRun = {
  readonly f: Fixture155;
  readonly exit: number;
  /** The exit code the SAME fixture ends with when every switch is off. */
  readonly exitOff: number;
  /** The switches that read `off` although asked on (none, asserted by the caller). */
  readonly refused: readonly string[];
  readonly rulingsRoot: string;
};

/**
 * Run one stub fixture twice through the stub engine: every switch of the
 * feature asked on under trial rulings (all 13 read ON), and every switch off.
 */
export async function runAllOn(name: StubFixture): Promise<AllOnRun> {
  const options = name === "quota" ? { criticVariant: "once" as const } : {};
  const on = fixture155(name, { everySwitchOn: true, captureOutput: true, ...options });
  try {
    const rulingsRoot = allAnsweredRoot(on);
    const config = rejectionsConfigurationOf({
      home: on.home,
      workdir: on.work,
      environment: {},
      rulingsRoot,
    });
    const refused = ALL_SWITCH_KEYS.filter((key) => !config.switches[key as Switch155Key].on);
    const exit = await on.run({ rulingsRoot, criticQuotaClock: QUOTA_CLOCK } as never);
    const off = fixture155(name, { captureOutput: true, ...options });
    try {
      const exitOff = await off.run({ criticQuotaClock: QUOTA_CLOCK } as never);
      return { f: on, exit, exitOff, refused, rulingsRoot };
    } finally {
      off.restore();
    }
  } catch (error) {
    on.restore();
    throw error;
  }
}

/** The JSON records a run wrote that carry a `schema`, by their path relative to the feature's control directory. */
export function schemaRecordsOf(
  f: Fixture155,
): readonly { readonly path: string; readonly schema: string; readonly record: unknown }[] {
  const out: { path: string; schema: string; record: unknown }[] = [];
  for (const file of f.records()) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(file.text);
    } catch {
      continue;
    }
    if (parsed === null || typeof parsed !== "object") continue;
    const schema = (parsed as { schema?: unknown }).schema;
    if (typeof schema !== "string") continue;
    out.push({
      path: file.path.replace(/^.*?\/features\/001-one\//u, "features/<slug>/"),
      schema,
      record: parsed,
    });
  }
  return out;
}

/** The text of a file of the repository, read only. */
export function readText(...parts: string[]): string {
  return readFileSync(join(REPO, ...parts), "utf8");
}
