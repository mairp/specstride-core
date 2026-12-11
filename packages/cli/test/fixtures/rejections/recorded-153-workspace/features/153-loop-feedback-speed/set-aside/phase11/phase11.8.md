# Phase 11 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE11-EVIDENCE.md:

Phase 11 is rejected. The runtime's own `check` command exited 1 on the unit's tree, while the implementer's evidence reports only a green `npm test`. A runtime fact outweighs a claim, and the attempt does not explain the failure.

- **Fixture edited to fit the code.** The diff rewrites the T126 fixture `events-small.jsonl`, renaming `recovery.diagnosis_*` to `diagnostician_*`. It also changes `rows.ts` and its tests together, so the tests were bent toward the code rather than the code toward the spec.
- **Scope beyond T161.** T161 asks for a row-at-a-time fix. This attempt also reworks the check-duration rows, adds an `endCause` allow-list and a `cg-` rule filter, and rewrites the report-rows schema. None of these changes is reported as a spec requirement.
- **Replay test duplicated.** T160 now exists in both `report-replay.test.ts` and `report-layout.test.ts`. The README still points at `report-replay.test.ts`, and `report-layout.test.ts` is a copy rather than the layout test T157 describes.
- **Possible circular check.** `ledger-method.mjs` was meant to be independent of `rows.ts`, yet `expected.json` matches the report only after both were changed in the same attempt. It marks "tasks per phase" as not-in-events by hardcoding it, not by computing it from the events.

T145 to T159 are marked MET only on the strength of the diff. They are not confirmed by a passing check.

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
T160: UNMET replay test duplicated across two files, README points at one, and the runtime check on the tree exits 1
T161: UNMET the runtime check exits 1; the fix reaches beyond one row and edits the shared fixture and tests to fit

VERDICT d6b3cee123a33ba3: REJECTED
