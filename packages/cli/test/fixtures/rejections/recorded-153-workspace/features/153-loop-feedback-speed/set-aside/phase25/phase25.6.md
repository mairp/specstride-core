# Phase 25 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE25-EVIDENCE.md:

Only T350 has a runtime fact. The other tasks are judged from the diff shown, and the key parts of T349, T352 and T356 are not in it.

- **No runtime result for the other tests.** The runtime check covers one command (T350, exit 0). The claim says T353 and T354 were not worked this attempt, and no run result is shown for T353, T357, T358 or T359.
- **`run-feature.ts` is not visible where it matters.** The shown excerpt omits about 351 KB, so neither the T352 change to `scanBeforeTheCommit` nor the T356 wiring of `scanBeforeTheCritic` (both switches, rule data pinned at launch, nonce, block record, corrective feedback, `commit_gate.blocked` with step `pre-critic`) can be confirmed.
- **T349 is only half shown.** The `config-keys-sources.json` row is present. The parity-profile row and the `loop-config.ts` read are not shown.
- **T353, T357 and T358 depend on that wiring.** The test files are present, but nothing shows the engine behaviour they prove.

T360 is met: all three amendment requests are in `amendments.md`. T355 is met: the port sits after the passed gate and before the critic, and returns `commit-blocked` with `criticWasCalled: false`, matching the T354 test.

T350: MET
T349: UNMET the parity-profile row and the `loop-config.ts` read are not shown in the diff
T351: MET
T352: UNMET the change to `scanBeforeTheCommit` in `run-feature.ts` is not shown
T353: UNMET no evidence that the retry and halt suites and the voided-approval case pass; the claim says it was not worked this attempt
T354: MET
T355: MET
T356: UNMET the pre-critic wiring in `run-feature.ts` is not shown
T357: UNMET no run result, and the engine behaviour it proves is not shown
T358: UNMET no run result, and the switch handling it proves is not shown
T359: MET
T360: MET

VERDICT d8a57668d4c314c3: REJECTED
