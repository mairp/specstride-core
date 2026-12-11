# Phase 21 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE21-EVIDENCE.md:

Phase 21 is not done: the runtime's own check of this tree failed, and the implementer's claim does not account for that.

- **The check failed.** The runtime fact block records the unit's command `check` with `exit: 1`, `flaky: [1,1]` and `tainted: false`. It failed on both executions and was not tainted, so the failure is not noise from a concurrent run. The pasted `npm test` output shows every package at exit 0, but it has no summary line, and the runtime's record is the fact that counts. The claim of "all pass" rests on the implementer's own per-file runs, which the runtime check contradicts. The claim should have reconciled the two, and it does not mention the failure.
- **T292 asserts less than the task asks.** The task requires that the gate takes less than 1.8 s. The test checks only that the commands' own start and end marks overlap by more than 300 ms. That shows they ran side by side, but it is not the stated bound.
- **T290 departs from the task text.** The task names `changedPathsOf(workdir)`, but the code passes `sourceChangedPathsOf`, which drops `.specstride/` and `specs/`. The reasoning is plausible, but this is a changed rule on a security-relevant widening decision, and no test pins that the filter cannot hide a real change under `specs/`.
- **Unplanned changes.** The diff also adds `launchScopesOf` and edits `packages/verification/src/manifest/derive.ts`. Neither is in the task list, and the second is a cross-package change with no test of its own.

T299 is unmet because the runtime check is red. T292 and T290 are unmet for the reasons above. The remaining tasks are fully covered by the diff and by test cases that match the task text.

T280: MET
T281: MET
T282: MET
T283: MET
T284: MET
T285: MET
T286: MET
T287: MET
T288: MET
T289: MET
T290: UNMET uses sourceChangedPathsOf instead of the specified changedPathsOf, an unratified rule change with no test pinning that it cannot hide real changes
T291: MET
T292: UNMET asserts only a 300 ms overlap of marks, not the gate under 1.8 s as the task states
T293: MET
T294: MET
T295: MET
T296: MET
T297: MET
T298: MET
T299: UNMET the runtime's own check of the tree exited 1 on both executions, contradicting the claim that all pass
VERDICT cbd3f955bbd6dce5: REJECTED
