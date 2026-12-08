# Phase 11 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE11-EVIDENCE.md:

Phase 11 is not done: T159 and T161 are not met, and the implementer's own claim says so. The reasons below come from comparing that claim with the diff.

- **T159 (not independent):** `ledger-method.mjs` is meant to be written independently of `rows.ts`, but it mirrors it. It has the same `Object.hasOwn(..., "concurrent")` guard, the same diagnostician pairing, the same millisecond-median-then-seconds conversion, and a comment citing `rows.ts`. `expected.json` was therefore produced by the same logic it is meant to check. That makes `F153-SC-008` circular, and it does not address the two figures that could not be reproduced by hand (M2).
- **T161 (fixed to fit the fixture):** `rows.ts` and the T159 artefacts were changed together. The task says to fix `rows.ts` until T160 passes without editing T159. The "tasks per phase" change requires `shape: "flat"` on `phase.started`, a marker that only the test fixture carries. Real engine events have `shape: ""` and are always marked `not-in-events`. The report-rows schema was also rewritten to match the implementation, which loosens the contract.
- **Other tasks:** The remaining tasks (T145–T158) are present in the diff and pass in the reported run, so I mark them met. T160 passes, but it only compares the report with the self-derived `expected.json`, so it adds no independent evidence for `F153-SC-008`. T150 plants its secrets in the T126 events rather than the fixture named in the task; I counted that as a minor deviation.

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
T159: UNMET ledger-method.mjs mirrors rows.ts logic and is not independent; expected.json was co-edited with rows.ts
T160: MET
T161: UNMET rows.ts was tuned to the fixture (shape "flat" marker) and edited together with T159 rather than fixed against an independent expected.json

VERDICT d9b97479bc491c9b: REJECTED
