# Phase 11 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE11-EVIDENCE.md:

Phase 11 is not done. The verb works and the full suite passes, but the replay fixture encodes wrong values, and several tests do not check what their tasks require.

- **Wrong expected values:** `expected.json` says `diagnostician calls: 0`, but the fixture holds one diagnostician call (`diagnostician_trigger`, `diagnostician_start` at 20:22:31.925Z, `diagnostician_done` at 20:24:05.465Z). The `ledger-method.mjs` script counts the event type `recovery.diagnosis_started`, which does not occur in these events. The report agrees with that wrong value, so the replay test passes while the figure is wrong.
- **Questionable `tasks per phase`:** `expected.json` has `{"7": 7}`, taken from `phase.started.total`. In this run that field equals the number of phases (`run.ended.phases` is 7), not a task count. `tasks.ticked` reports 13.
- **Independence of T159:** the script was meant to be independent of `rows.ts`, but it mirrors the same derivation, including the `total` reading, so the replay cannot catch these errors.
- **T147:** the task requires validating the `--json` output against `packages/contracts/schemas/report-rows.schema.json`. The test only checks the shape by hand.
- **T150:** the planted-secret test replaces strings such as `"commandRef":"npm test"` and `"ruleId":"loop.default"` in the T126 fixture without asserting that the replacement happened, so it could pass vacuously. It plants the rule id in the `route.decided` `ruleId`, not in `commit_gate.blocked`. The handler prints `commit_gate.blocked` rule names and `endCause` strings as record keys without any ingress filter, so a secret planted there would reach the output.
- **T152:** the task says to read the events with `readEvents` from `event-reader.ts`. The handler uses a new local `readReportEvents` instead.
- **T161:** the replay run exposes the diagnostician row error, so "no fix needed" is wrong.

T145, T146, T148, T149, T151, T153–T156 and T158 look met. T157 puts its guard in `report.test.ts`, which the task text allows only as a fallback, but the check itself is present.

T145: MET
T146: MET
T147: UNMET no validation against report-rows.schema.json
T148: MET
T149: MET
T150: UNMET replacements may be no-ops; rule names from commit_gate.blocked and endCause keys are printed unfiltered
T151: MET
T152: UNMET used a local reader instead of readEvents from event-reader.ts
T153: MET
T154: MET
T155: MET
T156: MET
T157: MET
T158: MET
T159: UNMET expected.json wrong for diagnostician calls (0 vs 1 in events) and tasks per phase; script not independent of rows.ts
T160: UNMET replay passes against wrong expected values
T161: UNMET the replay exposes a row error that was not fixed
VERDICT 74874d67a39c0eac: REJECTED
