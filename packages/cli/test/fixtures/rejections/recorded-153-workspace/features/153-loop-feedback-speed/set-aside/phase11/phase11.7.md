# Phase 11 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE11-EVIDENCE.md:

Phase 11 is mostly built and the full `npm test` passes. T161 is not met, so I reject. The claim is also inaccurate in places.

- **T161 (fit to the fixture):** the fix in `reportRowsOf` for "tasks per phase" is a heuristic. It drops `phase.started.total` only when it equals `run.ended.phases`. In the recorded run, `total` is the number of phases (7), not a task count. The heuristic hides that figure only after `run.ended` exists. On a live run, or when a phase's task count happens to equal the phase count, the report still prints a wrong number as "tasks per phase". That breaks the not-in-events honesty of F153-FR-040. The row should be `not-in-events` whenever the events carry no per-phase task count, and `ledger-method.mjs` hard-codes that row to match.
- **Misreported claim:** it says `rows.ts` was "unchanged in this pass" and `events-small.jsonl` was "unchanged". The diff shows both were substantially edited.
- **Unmentioned changes:** the claim does not mention that `report-rows.schema.json` was rewritten (the old `kind`-based rows replaced by `row`/`value`/`unit`). It also omits the new exemption in `product-rules-vocabulary.ts`.
- **Placement:** the T160 case is in `report-replay.test.ts` rather than `report.test.ts`, and the T157 case is in `report.test.ts` rather than `layout.test.ts`.
- **Not verifiable from the diff:** the commit-scan claim for the T158 fixture, and that `expected.json` equals the output of `ledger-method.mjs`.

T145 to T160 are otherwise present in the diff. The tests cover read-only, terse versus JSON with schema validation, exit codes, an empty-PATH process run, and secret filtering.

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
T160: MET
T161: UNMET "tasks per phase" fixed by a heuristic tuned to the fixture (total == phase count), which prints a wrong figure on live runs; the claim also misreports `rows.ts` and `events-small.jsonl` as unchanged.
VERDICT 116b7c5fdc60cc1d: REJECTED
