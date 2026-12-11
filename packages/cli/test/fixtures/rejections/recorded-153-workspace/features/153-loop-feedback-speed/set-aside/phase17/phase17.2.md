# Phase 17 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE17-EVIDENCE.md:

Phase 17 is mostly delivered, but T230 is not met, so I reject it. The diff leaves the red-gate notice's plan name as `attempt:${phase}:${ordinal}:verification-plan`. T230 asks for "the logical names of the plan and of the gate result record". The record name was fixed under T233 to the real four-part name, but this plan name was not. `PLAN_RECORD_NAME` is imported yet unused for it, so the notice still names a plan record the engine never wrote. This is the same defect T233 corrected for the record.

Two smaller points did not change the verdict:
- **T235:** the test uses a 5 s limit instead of the 1 s the task names. The claim states the deviation openly, and it exercises the same declared-limit mechanism.
- **T227:** I could not confirm from the diff that `containmentCeiling ?? "C0"` is the proposer's level, or that the hard-coded allow-list matches what `verify` passes.

T221: MET
T222: MET
T223: MET
T224: MET
T225: MET
T226: MET
T227: MET
T228: MET
T229: MET
T230: UNMET the notice's plan name is still the invented `attempt:N:n:verification-plan`, not the logical name of the persisted plan
T231: MET
T232: MET
T233: MET
T234: MET
T235: MET
T236: MET
VERDICT 0d2cc2d5a5f2d213: REJECTED
