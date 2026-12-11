# Phase 14 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE14-EVIDENCE.md:

Phase 14 is not done: the "never longer than the total budget" rule is not enforced by the code, and the evidence covers only part of the phase.

**The budget bound fails.** T185 and T198 require the rendered text to stay within `totalBudgetBytes`. `perTaskEvidenceOf` does not guarantee that:
- A task's `## Task …` heading and no-file note are added to `parts` and counted in `used` without being checked against `budgetLeft()`.
- The `NOT-SHOWN` section is appended with no budget check at all.
- The `"\n"` separators from `parts.join("\n")` are never counted.

With a budget as small as the 100 bytes in the T188 case, the task section plus the `NOT-SHOWN` list would likely pass 100 bytes. The T185 test only passes because its one case has a budget the headings happen to fit inside, and the T188 case never asserts the length. The implementation therefore fails the stated property.

**The claim covers only part of the phase.** The implementer says only T184–T186 were worked in this pass. The runtime facts list T187–T199 as unnamed tasks, with no checked unit declaring them. The files for those tasks are in the tree and the full `npm test` is green, but the claim does not verify them.

**Out-of-scope edits.** The diff also loosens timing bounds in two earlier-phase CLI tests (`LIMIT_SEC` 1→5, and the service bound from 4 s to 8 s). That is outside this phase and should be reported as a separate change.

**Not checkable here.** For T199 I cannot tell from the diff whether `critic-input/index.ts` mirrors how `pins` is exported, since that index is new and the `pins` export is not shown.

T184: MET
T185: UNMET rendered text can exceed totalBudgetBytes (unbudgeted headings, separators and NOT-SHOWN list)
T186: MET
T187: MET
T188: MET
T189: MET
T190: MET
T191: MET
T192: MET
T193: MET
T194: MET
T195: MET
T196: MET
T197: MET
T198: UNMET budget not enforced on task headings, joins and the NOT-SHOWN section
T199: MET
VERDICT 4d9ed6eeba0b5656: REJECTED
