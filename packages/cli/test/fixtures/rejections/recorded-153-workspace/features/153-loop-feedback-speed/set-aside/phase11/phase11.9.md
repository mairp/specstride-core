# Phase 11 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE11-EVIDENCE.md:

Phase 11 is not done. T160, the central replay case, is not where the task puts it, and the implementer's own report says it is unmet.

- **T160:** The task requires the case "F153-SC-008 the report reproduces the measurements" in `report.test.ts`. It is not there. It sits in `report-replay.test.ts` and is duplicated in `report-layout.test.ts`, which repurposes the file the task reserved for the verb-list pin. The README points only at `report-replay.test.ts`, and the duplication was left in place.
- **T161:** The fix was made by editing `rows.ts` and the earlier approved T126 test and fixture. The "tasks per phase" row, the `diagnostician_*` event names and `events-small.jsonl` were changed to match the new behaviour. That weakens evidence approved in an earlier phase.
- **Typecheck:** `npm run typecheck:src` fails with two errors in the core tests. The gate command does not run it, so the green `npm test` hides them.
- **T159:** `expected.json` differs from the script's own output in float precision (749.918 against 749.9179999999999). The file therefore does not look like a pure script output.
- **T157:** The case exists in `report.test.ts`, which satisfies the task text, so I count it as met.

T145: MET
T146: MET
T147: MET
T148: MET
T149: MET
T150: MET
T151: MET
T152: MET
T153: MET
T154: MET
T155: MET
T156: MET
T157: MET
T158: MET
T159: MET
T160: UNMET the replay case is not in report.test.ts and is duplicated across report-replay.test.ts and report-layout.test.ts
T161: UNMET the fix rewrote earlier approved expectations (T126 fixture and ct-153-40) and the replay it should satisfy is misplaced

VERDICT 38047d4fb8746654: REJECTED
