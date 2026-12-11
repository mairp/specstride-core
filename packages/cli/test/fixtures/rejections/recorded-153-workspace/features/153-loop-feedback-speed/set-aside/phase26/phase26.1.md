# Phase 26 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE26-EVIDENCE.md:

Phase 26 is not done: T366 is not proven by its test, and most of the rest is only partly checkable from the snapshot.

- **T366 gap:** the case "it is advice" is meant to show that a run where the proposer runs the command, does not run it, or sees it fail has the same records, counts and outcome. The test never drives a run. It fingerprints the tree before and after a scan and checks that a second call answers the same. The "a failure changes nothing in the loop" subtest only asserts that `leak.txt` still exists, which proves nothing about records, counts or outcome.
- **T368 not exercised end to end:** the diff of `run-feature.ts` is not in the snapshot, so the `theInPassScanLine` wiring at line 3861 can't be verified. The guard test calls the helper and `loopConfigurationOf` directly, not `proposerPrompt`, so nothing shows the real prompt names the command only with the switch on. I took this as acceptable.
- **T364 only partly met:** the test compares the printed hash with a fresh `hashOfCommitGateRules(loadEngineCommitGateRules(), null)`, not with a hash the launch recorded. It shows the handler reads the pinned data, not that the launch hash is the one used.
- **Possible artifact in the snapshot:** one `writeFileSync` line in the T365 test is cut off at `[REDACTED];`. I treated it as a display artifact of the snapshot, not a defect.
- **T361 files not shown:** the spec §K row, the TSV row, `catalogue-data.ts` and the parity-profile row are not in the snapshot, so they rest on the claim. The loop-config read is correct and the keys-sources row is present.
- **T362, T363, T365, T367, T369:** the handler, registration, exit codes, rendering through `quotedPath`, the no-argument refusal and the amendment text match the tasks.

T361: MET
T362: MET
T363: MET
T364: MET
T365: MET
T366: UNMET the test never compares runs where the proposer runs, skips or fails the command; the failure subtest asserts nothing about records, counts or outcome
T367: MET
T368: MET
T369: MET
VERDICT 098a86fae73b55b1: REJECTED
