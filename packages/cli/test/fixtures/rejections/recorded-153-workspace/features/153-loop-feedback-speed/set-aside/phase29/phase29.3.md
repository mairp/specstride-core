# Phase 29 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE29-EVIDENCE.md:

Phase 29 is not done: T395 and T396 were never written, and the grounding shows no evidence for T393's schema file or T397's emission code. The implementer says T395 and T396 were excluded from this pass, and both files show as MISSING.

- **T392:** `loop-config.ts` shows the key constant, the `eventsCommitGateTiming` field and the parity-off resolution. The key's entries in `config-keys-sources.json`, `catalogue-data.ts` and the parity tables are only claimed, but the visible parts are consistent with the claim.
- **T393:** the constants and the `CommitGateTimingEventData` type are in `events.ts`. The schema file `contracts/schemas/commit-gate-timing.schema.json` shows as MISSING in the snapshot. The implementer says it lives under `specs/153-…`, but nothing here verifies that.
- **T394:** both catalogue rows, both projection-table rows and the view's ignored-types entries are in the diff. The note that specs/111 was not edited rests on the implementer's account only.
- **T395:** `ct-153-36-153.test.ts` does not exist.
- **T396:** the CT-153-36 case is absent from `loop-speed-events.test.ts`, and the fixture `secret-removed-on-retry` is MISSING.
- **T397:** the diff of `run-feature.ts` is truncated and shows none of the emission code around `scanBeforeTheCommit`. The task also requires T395 and T396 to pass, and they do not exist.
- **T398:** `amendments.md` carries the F111 catalogue request, the "Pairs" entry, the DV-128 row and the annex X §X.7 row 144.

T393: UNMET the schema file shows as MISSING at the stated path
T392: MET
T394: MET
T395: UNMET the test file does not exist
T396: UNMET the test case and fixture are absent
T397: UNMET the emission is not visible in the diff, and the tests it must turn green do not exist
T398: MET

VERDICT 05ba7179aa09b3b0: REJECTED
