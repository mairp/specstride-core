# Phase 2 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE2-EVIDENCE.md:

The phase is rejected: the runtime check ran on this tree and failed, and the implementer's claim does not mention it.

- **Failing check:** the runtime fact block shows the `check` command with `exit: 1`, `cached: false`, `flaky: [1,1]` and `freshness: current`. The two runs agree, so this is not a flake. It covers every task of the phase. `npm test` passing in every package does not clear it, because `check` is a different command. The claim cites only `node --test` runs and the catalogue `--check`, so it never accounts for this failure.
- **Provenance:** the claim says the phase 2 files came in with commit `5f2641f7` ("phases 2–3 approved"), yet HEAD's recent history ends at "phase 1 approved". I could not reconcile this from the data given.
- **T159:** the claim's only evidence is a code read and grep, with no test of the `resetCounts` wiring. The task says it proves F152-FR-015 together with T037, but T037 only covers the primitives, not the call in `run-feature.ts`.
- **T020:** the project-origin refusal of `match.unreadable` and `match.unmatched` rests on code read alone. The test for T019 covers only the unknown-pattern branch. I count this as met because the task only requires T019 to pass.

T009: MET
T010: MET
T011: MET
T012: MET
T013: MET
T014: MET
T015: MET
T016: MET
T017: MET
T018: MET
T019: MET
T020: MET
T021: MET
T022: MET
T023: MET
T024: MET
T025: MET
T026: MET
T027: MET
T028: MET
T029: MET
T030: MET
T031: MET
T032: MET
T033: MET
T034: MET
T035: MET
T036: MET
T037: MET
T038: MET
T159: UNMET wiring verified only by code read; no runtime evidence and the tree's check failed
T039: MET
T040: MET
T041: MET
T042: MET
T043: MET
T044: MET
T045: MET
T046: MET

VERDICT ef89933dbcacd3b1: REJECTED
