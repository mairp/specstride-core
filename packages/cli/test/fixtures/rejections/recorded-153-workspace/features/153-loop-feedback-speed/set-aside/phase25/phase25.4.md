# Phase 25 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE25-EVIDENCE.md:

Phase 25 is not done. T353, T357 and T358 are unmet because `packages/cli/test/engine/loop-speed-commit-scan.test.ts` does not exist, and T356 is not verifiable from the evidence. The implementer's own evidence says T353 and everything after T354 were not worked.

T349 to T352 look sound. The key row, the parity row and the `loop-config.ts` read are all present, with `parity` forcing the switch off. `commitScanOf` is a pure unit that keeps only the deciding steps. The test for it checks equal results on two calls, the `CommitGateScanResult` shape, no match text and the schema. The shown diff does not include the `run-feature.ts` closure change for T352, so that part rests on the implementer's claim.

T354 and T355 are done: `runPhaseGate` takes the optional `scanBeforeTheCritic` port, calls it after a passed gate and before the critic, and returns `commit-blocked` with `criticWasCalled: false` on a block. T359 and T360 are in the diff: the CT-153-28 case is adapted to the pre-critic block, and the amendments file has the three requests.

T356 is claimed at `run-feature.ts` lines 5391-5397 and 3620-3643, but none of that is in the shown diff. Nothing shows the nonce, the block record, the corrective feedback, the `pre-critic` event or the counter. No test covers the wiring either, since T357 is missing.

T349: MET
T350: MET
T351: MET
T352: MET
T353: UNMET guard test file loop-speed-commit-scan.test.ts is missing, not written
T354: MET
T355: MET
T356: UNMET wiring and block branch not shown in the diff, and no test covers it
T357: UNMET F153-SC-003 case not written, test file missing
T358: UNMET CT-153-5 switch-off guard case not written, test file missing
T359: MET
T360: MET

VERDICT 3ad1e6ee73c58863: REJECTED
