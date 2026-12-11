# Phase 29 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE29-EVIDENCE.md:

Phase 29 is not done. T395 and T396 were never written, and the implementer says so. The claim also admits that attempt 2 edited spec 111's contract copies, which T394 forbids.

- **T395 and T396:** `packages/core/test/ct-153-36-153.test.ts` is missing, `loop-speed-events.test.ts` holds no `CT-153-36` case, and the fixture `secret-removed-on-retry` is missing.
- **T394:** the catalogue, projection and view rows are in place. However, attempt 2 edited `specs/111-event-schema-and-projection/contracts/event-catalogue.tsv`, `spec.md` and `data-model.md`, which the task says are the owner's and not to be edited.
- **T393:** the constants and the `CommitGateTimingEventData` type are present. The schema file `contracts/schemas/commit-gate-timing.schema.json` shows as MISSING in the diff, and the claimed path under `specs/153-...` is not shown, so I cannot confirm it.
- **T397:** the diff truncates `run-feature.ts` and shows none of the emission code, so I cannot confirm it. The task's own condition, that T395 and T396 pass, cannot hold while those tests do not exist.

T392 and T398 are consistent with the diff and the claim.

T392: MET
T393: UNMET the schema file is not shown in the diff and the root path is missing
T394: UNMET attempt 2 edited spec 111's contract copies, which the task forbids
T395: UNMET the test file does not exist
T396: UNMET the CT-153-36 case and its fixture do not exist
T397: UNMET the emission code is not shown, and T395 and T396 cannot pass
T398: MET
VERDICT 9be3322c9fb9df35: REJECTED
