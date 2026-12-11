# Phase 11 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE11-EVIDENCE.md:

**Why I reject this phase**

1. **The runtime's own check failed.** The fact block shows the `check` command for the unit covering T145–T161 with `exit: 1`, `flaky: [1,1]`, `freshness: current`, so it failed on both runs. The implementer's two local `npm test` runs, which exit 0, do not override that. The implementer also calls their own evidence a possible "divergence" and does not explain it.
2. **Approved tests and fixtures were edited to fit the code.**
   - The diff changes `ct-153-16`, `ct-153-32` and `ct-153-40`, and rewrites the diagnostician event names in the approved fixture `events-small.jsonl`.
   - The `ct-153-40` change weakens the "tasks per phase" assertion from `{1:8, 2:13}` to `NOT_IN_EVENTS`.
   - The implementer's own note says these edits break the "no edits to approved tests" rule and should be reverted.
   - T161 says to fix `reportRowsOf`, not the approved tests.
3. **`rows.ts` and the schema were changed in ways that conflict with approved material.** `rows.ts` now reads only the `diagnostician_*` spelling, while the evidence itself says it should read both. The approved `report-rows.schema.json` was also rewritten.
4. **The T147 test imports Ajv through a deep path** (`../../../core/node_modules/ajv/dist/2020.js`), which depends on the workspace layout and is fragile.
5. **The evidence is inconsistent.** It is a pasted attempt-16 appendix, and its claim that the Ajv deep path was removed contradicts the actual test file.

The handler, the verb registration, the verb row and the frozen fixture look largely sound. The `ledger-method.mjs` script is within its 60-line limit.

T145–T150 and T160 are marked UNMET because the check that exercises them failed. T161 is marked UNMET because the approved tests and fixture were edited. T147 is also UNMET because of the Ajv deep-path import.

T145: UNMET the runtime check on the unit exited 1; the passing claim is unverified
T146: UNMET the runtime check on the unit exited 1; the passing claim is unverified
T147: UNMET Ajv is imported through a deep node_modules path, and the check failed
T148: UNMET the runtime check on the unit exited 1; the passing claim is unverified
T149: UNMET the runtime check on the unit exited 1; the passing claim is unverified
T150: UNMET the runtime check on the unit exited 1; the passing claim is unverified
T151: MET
T152: MET
T153: MET
T154: MET
T155: MET
T156: MET
T157: MET
T158: MET
T159: MET
T160: UNMET the runtime check on the unit exited 1; the replay passing is unverified
T161: UNMET approved tests and fixture were edited instead of fixing rows.ts, and the check failed

VERDICT 42c1ca4f313f2e07: REJECTED
