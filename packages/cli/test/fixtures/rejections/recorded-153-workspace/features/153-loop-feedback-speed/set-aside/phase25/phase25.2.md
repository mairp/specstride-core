# Phase 25 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE25-EVIDENCE.md:

Phase 25 is not done. The evidence covers only T349 to T352 and says outright that nothing from T353 on was started. The working tree agrees: the files for T353 and T354 are missing, `runPhaseGate` in `phase-gate.ts` has no `scanBeforeTheCritic` dependency, and `amendments.md` has no requests for F152-FR-008, F152-FR-009 or F149-FR-004.

- **T349:** The key, the catalogue and parity rows and the `loop-config.ts` read are in place. But the one runtime-checked unit, which names T349 only, shows exit 1 with `flaky: [1,1]`, against the claim that the full test run passes. That is unresolved.
- **T350 to T352:** The test file, `commitScanOf` and the switch to calling it from `scanBeforeTheCommit` are present or claimed. The `run-feature.ts` diff shown does not include the closure change, so T352 rests on the implementer's word.
- **T359:** The case "CT-153-28 no pre-critic result either" is not in `loop-speed-critic-input.test.ts`. The CT-153-28 case already there tests the F152 commit-time block, not a pre-critic one.

T350: MET
T351: MET
T352: MET
T349: UNMET the runtime-checked unit for T349 is exit 1, which contradicts the claimed passing run
T353: UNMET `loop-speed-commit-scan.test.ts` does not exist
T354: UNMET `ct-153-24-153.test.ts` does not exist
T355: UNMET `runPhaseGate` has no `scanBeforeTheCritic` dependency
T356: UNMET no pre-critic wiring in the composition root
T357: UNMET no test file and no case for the critic not being spent on a blocked candidate
T358: UNMET no test file and no case for the switches-off guard
T359: UNMET the pre-critic case is not in `loop-speed-critic-input.test.ts`
T360: UNMET `amendments.md` lacks the F152-FR-008, F152-FR-009 and F149-FR-004 requests

VERDICT fee66a561adca7c0: REJECTED
