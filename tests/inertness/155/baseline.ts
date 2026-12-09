/**
 * The comparison of a run of the stub engine with the parity baseline of
 * T033 (`tests/fixtures/155/parity-baseline/`), shared by the seam guard
 * (T032), the switches-off test (T034) and the `parity` test (T035).
 *
 * Both sides go through the one normalisation (`normalise.ts`); nothing else
 * is dropped or folded: every event line and every record is compared, in
 * order, by path.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { FIXTURES_155, type Fixture155 } from "./helpers.ts";
import { normalise, normalisePath } from "./normalise.ts";

/** One recorded run of T033. */
export type BaselineRun = {
  readonly profile: "default" | "parity";
  readonly exit: number;
  readonly eventFiles: readonly { readonly path: string; readonly lines: readonly string[] }[];
  readonly records: readonly { readonly path: string; readonly text: string }[];
  readonly prompts: readonly string[];
  readonly commits: readonly string[];
};

/** The recorded run of `name` (`frozen`, `tap`) under `profile`. */
export function baselineOf(name: string, profile: "default" | "parity" = "default"): BaselineRun {
  const file = profile === "default" ? `${name}.json` : `${name}.${profile}.json`;
  return JSON.parse(
    readFileSync(join(FIXTURES_155, "parity-baseline", file), "utf8"),
  ) as BaselineRun;
}

/** The record paths of a red-gate notice: the live feedback and its set-aside copy. */
export const NOTICE_PATH =
  /\/features\/001-one\/(?:feedback|set-aside\/phase\d+)\/phase\d+\.\d+\.md$/;

/**
 * A red-gate notice without its digest: the text between `## What actually
 * failed` and the next level-2 heading replaced by one token. Row 126 of the
 * parity profile is a delivery on under `parity` (T070 of spec 155 widens
 * the digest), so T034 lets a notice differ by its digest and nothing else.
 */
export function withoutDigest(text: string): string {
  return text.replace(
    /## What actually failed\n[\s\S]*?(?=\n## |$)/,
    "## What actually failed\n@digest\n",
  );
}

/** One difference between a run and its baseline. */
export type Difference = {
  readonly where: string;
  readonly baseline: string;
  readonly run: string;
};

/**
 * Every difference between a run and its baseline, after the one
 * normalisation: the event lines in file order, then the records by path.
 * With `noticeDigestMayDiffer` a notice is compared without its digest.
 */
export function differencesFromTheBaseline(
  run: Fixture155,
  baseline: BaselineRun,
  options: { readonly noticeDigestMayDiffer?: boolean } = {},
): readonly Difference[] {
  const out: Difference[] = [];
  const runLines = run
    .eventFiles()
    .flatMap(({ text }) => text.split("\n").filter((line) => line !== ""))
    .map(normalise);
  const baseLines = baseline.eventFiles.flatMap(({ lines }) => lines).map(normalise);
  const runFiles = run.eventFiles().map(({ path }) => normalisePath(path));
  const baseFiles = baseline.eventFiles.map(({ path }) => normalisePath(path));
  if (JSON.stringify(runFiles) !== JSON.stringify(baseFiles)) {
    out.push({ where: "event files", baseline: baseFiles.join(", "), run: runFiles.join(", ") });
  }
  for (let at = 0; at < Math.max(runLines.length, baseLines.length); at += 1) {
    if (runLines[at] !== baseLines[at]) {
      out.push({
        where: `event line ${String(at + 1)}`,
        baseline: baseLines[at] ?? "(none)",
        run: runLines[at] ?? "(none)",
      });
    }
  }
  const view = (path: string, text: string): string => {
    const normalised = normalise(text);
    return options.noticeDigestMayDiffer === true && NOTICE_PATH.test(path)
      ? withoutDigest(normalised)
      : normalised;
  };
  const runRecords = new Map(
    run.records().map(({ path, text }) => [normalisePath(path), view(path, text)]),
  );
  const baseRecords = new Map(
    baseline.records.map(({ path, text }) => [normalisePath(path), view(path, text)]),
  );
  for (const path of [...new Set([...runRecords.keys(), ...baseRecords.keys()])].sort()) {
    const a = baseRecords.get(path);
    const b = runRecords.get(path);
    if (a !== b) {
      out.push({ where: `record ${path}`, baseline: a ?? "(absent)", run: b ?? "(absent)" });
    }
  }
  return out;
}

/** A readable digest of the first differences, for an assertion message. */
export function describe(differences: readonly Difference[]): string {
  return differences
    .slice(0, 5)
    .map(
      (d) =>
        `${d.where}\n  baseline: ${d.baseline.slice(0, 300)}\n  run:      ${d.run.slice(0, 300)}`,
    )
    .join("\n");
}

/** The event types spec 155 proposes (closed-set-deltas.md row 8). */
export const EVENT_TYPES_155 = Object.freeze([
  "phase.skipped",
  "stop.frozen",
  "lever.refused",
  "verification.baseline-captured",
]);

/**
 * The records of data-model.md D2, D3, D6 and D7 a run wrote, by path, over
 * every file of the run (`files()`) and every event: the
 * lever bound in a launch record or line (D2, `leverBound`, `bound: per
 * attempt`), a ledger record of kind `lever` (D3), a baseline capture
 * `verification/phase<N>.base.json` (D6), a frozen-streak trail
 * `stops/phase<N>.json` (D7), and any record naming one of their schemas.
 */
export function recordsOfD2D3D6D7(run: Fixture155): readonly string[] {
  const found: string[] = [];
  for (const { path, text } of run.files()) {
    if (/\/verification\/phase\d+\.base\.json$/.test(path)) found.push(`D6 ${path}`);
    if (/\/stops\/phase\d+\.json$/.test(path) || /\/stops\//.test(path)) found.push(`D7 ${path}`);
    if (/"leverBound"|^bound: per attempt/m.test(text)) found.push(`D2 ${path}`);
    if (/"kind"\s*:\s*"lever"/.test(text)) found.push(`D3 ${path}`);
    if (/specstride\.(lever-bound|lever-call|baseline-capture|frozen-streak)\/1/.test(text)) {
      found.push(`schema ${path}`);
    }
  }
  for (const event of run.events()) {
    if (EVENT_TYPES_155.includes(event.type)) found.push(`event ${event.type}`);
    if (event.type === "ledger" && event.data.kind === "lever") found.push("D3 ledger event");
  }
  return found;
}
