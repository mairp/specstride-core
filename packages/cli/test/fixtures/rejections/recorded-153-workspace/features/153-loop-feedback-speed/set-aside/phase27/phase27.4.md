# Phase 27 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE27-EVIDENCE.md:

Phase 27 is not done: the slicing is never frozen into the launch contract, and the engine re-slices at run time instead of reading frozen groups.

- **T375:** `buildDraft` accepts an optional `taskGroups` and places it under `configuration`. Nothing shown makes the derivation call `sliceThePhase` and pass the result in. The test hands `taskGroups` to `buildDraft` directly. The comment in `build.ts` says "the runtime recomputes the slicing nowhere", yet the evidence says `frozenGroupsOfThePhase` in `run-feature.ts` recomputes it at run time.
- **T379:** `micro-layer.ts` takes the groups as an input. The evidence says `run-feature.ts` builds them by re-slicing, not by reading the frozen record. The task asks for the unit to come from the frozen groups.
- **T380:** The `run-feature.ts` diff is truncated, so only the evidence's description and the passing tests support it.
- **T371:** The snapshot shows the source schema path and `packages/contracts/schemas` as MISSING. Git status lists `packages/contracts/schemas/task-group.schema.json` as untracked, so I treat the copy as present.

T370: MET
T371: MET
T372: MET
T373: MET
T374: MET
T375: UNMET no derivation caller shown that slices and freezes the groups into the contract; the engine recomputes at run time
T376: MET
T377: MET
T378: MET
T379: UNMET the pass unit comes from groups re-sliced in `run-feature.ts`, not read from the frozen contract
T380: MET
T381: MET
T382: MET
VERDICT 0123bc9a19c43e7c: REJECTED
