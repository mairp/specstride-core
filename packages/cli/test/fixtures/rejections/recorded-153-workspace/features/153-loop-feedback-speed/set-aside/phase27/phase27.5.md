# Phase 27 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE27-EVIDENCE.md:

Phase 27 is not done: T371 and T378 are not met on the snapshot.

- **T371:** the snapshot shows `contracts/schemas/task-group.schema.json` and `packages/contracts/schemas` as MISSING, so the schema copy is not demonstrated. The slicer table itself exists.
- **T378:** `ct-153-57-153.test.ts` only checks that a group record has no approval or commit keys, and that the hash binds the task texts. It never runs the phase gate with groups on, and it does not check for a fresh critic call over the whole phase or for one approval record and one commit per phase. That is what the task's case demands for F153-FR-057. The engine fixture in `loop-speed-groups.test.ts` asserts a single approval record, but nothing in the shown diff asserts one commit.
- **Not verified:** `derive.ts` and most of `run-feature.ts` are not in the snapshot. T375, T379 and T380 rest on the implementer's claim, supported by the shown `build.ts`, `handlers.ts`, `micro-layer.ts` and the tests. I mark them MET on that evidence.

T370: MET
T371: UNMET the schema source and the copy under packages/contracts/schemas show as MISSING in the snapshot
T372: MET
T373: MET
T374: MET
T375: MET
T376: MET
T377: MET
T378: UNMET the test checks only slicer data, not the full gate, a fresh critic call over the phase, or one approval and one commit per phase
T379: MET
T380: MET
T381: MET
T382: MET
VERDICT 4f3228208fbdb359: REJECTED
