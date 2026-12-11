# Phase 11 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE11-EVIDENCE.md:

Phase 11 is not done. T147 is unmet, because the JSON output is never validated against the schema. T159 is unmet, because its script was not written independently of `rows.ts`.

- **T147:** The test imports `Ajv2020` and the schema but never calls them. It only checks that the document is an object with `schema` equal to `specstride.report-rows/1` and a `rows` array. A comment says "Validate shape minimally". The task requires validation against `packages/contracts/schemas/report-rows.schema.json`, so the `ajv` dependency added to `packages/cli/package.json` and `package-lock.json` is currently unused. The implementer's claim that the "JSON validates shape" overstates this.
- **T159:** The task says the script is "written independently of rows.ts", but `ledger-method.mjs` mirrors it:
  - Its own comment says "3-decimal rounding used by rows.ts print".
  - It uses the same `Object.hasOwn` concurrent guard.
  - It uses the same `diagnostician_start` pairing.
  - It was clearly written alongside the `rows.ts` changes of this phase, so SC-008 is a self-comparison rather than an independent check.
- **T150:** It plants the secret in the T126 events rather than the "fixture of T043". It checks only the whole secret and the first 8 characters, not every substring of length ≥ 8. Treated as acceptable, but weak.
- **T158:** The "commit scan ran, 0 hits" statement appears only in the README, with no evidence in the diff.
- **`rows.ts` tasks-per-phase row:** It is gated on `shape: "flat"`, which looks fitted to the fixtures. The recorded-152 file carries `total: 7` with an empty `shape`, so the row becomes `not-in-events` there.

T145, T146, T148 and T149 are met. The full test run passed, but it cannot catch T147 because that test asserts too little.

T145: MET
T146: MET
T147: UNMET the JSON is never validated against report-rows.schema.json; Ajv and the schema are imported but unused
T148: MET
T149: MET
T150: MET
T151: MET
T152: MET
T153: MET
T154: MET
T155: MET
T156: MET
T157: MET
T158: MET
T159: UNMET the script mirrors rows.ts (comments and logic follow it), so it is not independent
T160: MET
T161: MET

VERDICT 70a08eca4e259c08: REJECTED
