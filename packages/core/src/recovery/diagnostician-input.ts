/**
 * T096 — the diagnostician's reduced input (spec 155, US3; F155-FR-030,
 * F155-FR-075; data-model.md D9; CQ-155-04 answer A).
 *
 * Under answer A of CQ-155-04 the diagnostician receives the digest of a
 * red-gate notice reduced to its failing test ids and exit codes — in its
 * current feedback and in every gate-death entry of its rejection history —
 * and no marker line, tail or stream text (F155-FR-030). The ids are the
 * canonical failing-test-id list of the verification package
 * (`failingTestIdsOf`, `notice-digest/1`): they entered the notice through
 * the one ingress, under the caps (F155-FR-075). Under answer B this module
 * is not wired (the switch `loop.diagnostician.idsOnly` refuses `on`).
 *
 * PURE: `reducedForTheDiagnostician` reads only its arguments. The digest
 * reader is handed in, because `@specstride/core` may not import the
 * verification package (package graph); the engine hands in the real
 * `failingTestIdsOf` (run-feature.ts, T097 and T098).
 */

/**
 * The part of `specstride.notice-digest/1` the reduction reads (`NoticeDigest`
 * of the verification package, structurally).
 */
export type DigestForReduction = {
  readonly digestPresent: boolean;
  readonly commands: readonly {
    readonly commandId: string;
    /** The exit code of the section; `ABSENT_EXIT_CODE` where the notice spells `None`. */
    readonly exitCode: number;
    /** The marker lines as listed in the notice, without the list syntax. */
    readonly markerLines: readonly string[];
  }[];
};

/**
 * The two readers of the verification package's `failing-test-ids.ts` the
 * reduction uses: the digest of a notice (`failingTestIdsOf`) and the id one
 * marker line names (`idOfMarkerLine`: the line without its marker prefix).
 */
export type DigestReaderForReduction = {
  readonly failingTestIdsOf: (notice: string) => DigestForReduction;
  readonly idOfMarkerLine: (line: string) => string | null;
};

/** The exit code a section carries where the heading spells the absent code (`failing-test-ids.ts`). */
export const ABSENT_EXIT_CODE = -1 as const;

/** How the reduced input spells the absent exit code: as the notice does (`ABSENT_EXIT_CODE_TEXT`). */
export const REDUCED_INPUT_ABSENT_EXIT = "None" as const;

/** The heading of one reduced command: `### <id> — exit <n>`. */
export function reducedHeadingOf(command: DigestForReduction["commands"][number]): string {
  const exit =
    command.exitCode === ABSENT_EXIT_CODE ? REDUCED_INPUT_ABSENT_EXIT : String(command.exitCode);
  return `### ${command.commandId} — exit ${exit}`;
}

/**
 * The diagnostician's reduced view of a notice: per failed command of its
 * digest, the heading `### <id> — exit <n>` and under it the command's failing
 * ids one per line (as the runner printed them, in order, without the marker
 * prefix `FAILED `, `not ok <n> - `; a marker line that names no test, as
 * pytest's `E   ` detail, names no id), the commands separated by one blank
 * line. Nothing else: no marker line, no argument line, no tail, no stream
 * text, no mark, no count.
 *
 * A notice that carries no digest (`digestPresent: false`: the bare notice of
 * a gate that names no command) has nothing to reduce: the result is `null`
 * and the caller leaves the record as it is. Nothing is invented here.
 */
export function reducedForTheDiagnostician(
  notice: string,
  readers: DigestReaderForReduction,
): string | null {
  const digest = readers.failingTestIdsOf(notice);
  if (!digest.digestPresent) return null;
  return digest.commands
    .map((command) => [
      reducedHeadingOf(command),
      ...command.markerLines.flatMap((line) => {
        const id = readers.idOfMarkerLine(line);
        return id === null ? [] : [id];
      }),
    ])
    .map((lines) => lines.join("\n"))
    .join("\n\n");
}
