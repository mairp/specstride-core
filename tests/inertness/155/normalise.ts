/**
 * The one normalisation of spec 155's inertness comparisons (T032, T034):
 * the run-varying fields of an event line or a record, each replaced by a
 * fixed token. Verified run-varying by recording the baseline of T033 twice
 * on `main` @ `2cf13d15` and diffing the two recordings
 * (`tests/fixtures/155/parity-baseline/README.md` lists each field).
 * Nothing else is touched: every event and every record is kept, in order.
 */

/** The run-varying fields, in the order they are replaced. */
const RULES: readonly (readonly [RegExp, string])[] = [
  // wall-clock instants, in every spelling a record carries them
  [
    /"(at|createdAt|startedAt|endedAt|capturedAt|writtenAt|approvedAt|timestamp|ts|time|recordedAt|madeAt|updatedAt|startedAtMs|endedAtMs)":"[^"]*"/g,
    '"$1":"@at"',
  ],
  [/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g, "@instant"],
  // an instant as epoch seconds (the as-is gate record of the `parity` layout)
  [/"(capturedAt|at|startedAt|endedAt)":(\s?)\d{9,13}\b/g, '"$1":$2@epoch'],
  // durations and latencies
  [/"(durationMs|latencyMs|elapsedMs|wallMs|ms)":(\s?)\d+/g, '"$1":$2@ms'],
  // the temporary root of the fixture and the workspace id derived from it
  [/\/tmp\/specstride-inert-155-[A-Za-z0-9_]+/g, "@root"],
  [/workspaces\/[0-9a-f]{16}/g, "workspaces/@ws"],
  // where Node's npm lives on the host at hand: the gate record names the failing
  // command by the absolute path of npm-cli.js, and the manifest's `resolvedVia` by
  // that file's directory (`/usr/lib/node_modules/npm/bin[...]` on the dev host,
  // `/opt/hostedtoolcache/node/<version>/x64/lib/node_modules/npm/bin[...]` on
  // GitHub's runner), so a baseline recorded on one host differs from a notice
  // written on another by that path alone (155, PR #47's CI runs)
  [/\/[^\s'"`]*\/node_modules\/npm\/bin(?:\/npm-cli\.js)?/g, "@npm-cli"],
  // the run id (a UUID) and the as-is run id `<YYYYMMDD>-<HHMMSS>-<pid>`
  [/run-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "run-@id"],
  [/\b\d{8}-\d{6}-\d{1,7}\b/g, "@run"],
  // content hashes keyed on the temporary paths: the command id, the plan
  // reference, the manifest hashes, and every other 64-hex or 40-hex digest
  [/CMD-[0-9a-f]{20}/g, "CMD-@id"],
  [/VO-[0-9a-f]{20}/g, "VO-@id"],
  [/verification-[0-9a-f]{20}/g, "verification-@ref"],
  [/\b(?:sha256:)?[0-9a-f]{64}\b/g, "@sha256"],
  [/\b[0-9a-f]{40}\b/g, "@sha1"],
  // the source bundle id of the verification plan (a ULID minted per run)
  [/\b[0-9A-HJKMNP-TV-Z]{26}\b/g, "@ulid"],
  // session ids and nonces the engine mints per call
  [/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g, "@uuid"],
  [/\b(VERDICT )[0-9a-f]{16}\b/g, "$1@nonce"],
  [/"nonce":"[0-9a-f]+"/g, '"nonce":"@nonce"'],
];

/** The text with every run-varying field replaced by its token. */
export function normalise(text: string): string {
  let out = text;
  for (const [pattern, token] of RULES) out = out.replace(pattern, token);
  return out;
}

/** A record path with its run-varying parts replaced (run ids, workspace ids). */
export function normalisePath(path: string): string {
  return normalise(path);
}
