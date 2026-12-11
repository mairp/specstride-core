# Phase 29 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE29-EVIDENCE.md:

Phase 29 is not approved: the schema file required by T393 is not in the snapshot. Everything else is met or supported by the runtime facts.

- **T392:** The switch `events.commitGateTiming` is resolved in `packages/cli/src/engine/loop-config.ts` with default on and off under `parity` (row 144). The supporting catalogue and parity data files are modified but not shown to me.
- **T393:** The two constants and `CommitGateTimingEventData` are in `packages/core/src/gate/events.ts`, placed beside `COMMIT_GATE_BLOCKED_EVENT_TYPE`. The schema file `contracts/schemas/commit-gate-timing.schema.json` shows as MISSING in the snapshot. The implementer says it exists under `specs/153-…/` and quotes it, but that path is excluded from git, so the quote is a claim and I cannot confirm it from the snapshot.
- **T394:** The catalogue rows (open and close, partnered, no free-text field), the projection rows, and the signal-table entries (in `IGNORED_TYPES`) are all in the diff. The owner's spec 111 copies are untouched.
- **T395:** `packages/core/test/ct-153-36-153.test.ts` exists with the case "the pair holds no content". The runtime fact shows the unit for T395 and T396 ran fresh with exit 0.
- **T396:** Both CT-153-36 cases are in `loop-speed-events.test.ts`. They cover the started/ended pair with its fields, the matching `commit_gate.blocked` naming the step, and nothing emitted under `parity`. The same passing run covers them.
- **T397:** The `run-feature.ts` diff is truncated, so I cannot read the emission code. The passing T396 cases exercise it end to end, including the switch being off under `parity`. I count that as sufficient evidence.
- **T398:** `amendments.md` carries the F111 catalogue row request, the "Pairs" entry, and the row 144 / DV-128 register row.

T392: MET
T393: UNMET the schema file contracts/schemas/commit-gate-timing.schema.json is MISSING in the snapshot; only the implementer's quote supports it
T394: MET
T395: MET
T396: MET
T397: MET
T398: MET
VERDICT e08f74a852c6fe3e: REJECTED
