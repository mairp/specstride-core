# Phase 2 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE2-EVIDENCE.md:

Phase 2 has 38 foundational tasks (T009–T046) plus T159. The evidence only covers T159. The diff touches `run-feature.ts` (`void` → `await` on `setAsideBlockRecords`) and adds one test file. Nothing in it creates or changes the rule data, schema tests, `commit-gate-rules.ts`, the overlay in `scan.ts`, the `commit-blocked` outcome and kind, the block-record readers, the config key, the parity row, or the event. The runtime fact block lists T009–T046 as `unnamedTasks`, so no unit of work claimed them. A green `npm test` does not show that these files or cases exist. The implementer's claim also does not mention them, apart from a passing reference to wiring that lives in files outside the diff.

T159 is met. `setAsideBlockRecords` is awaited before the first attempt when `--reset-counts` is set, and the test covers both the reset path and the no-flag path. The first test plants a value (`[REDACTED]host`) that is not a secret, so it never exercises a new block record, and it only asserts that the exit code is an integer. This is a weakness, not a failure of T159.

T009: UNMET no evidence in the diff or fact block
T010: UNMET no evidence in the diff or fact block
T011: UNMET no evidence in the diff or fact block
T012: UNMET no evidence in the diff or fact block
T013: UNMET engine-v1.json not shown or claimed
T014: UNMET commit-gate-rules.ts types not shown
T015: UNMET parseCommitGateRules not shown
T016: UNMET no evidence in the diff or fact block
T017: UNMET no evidence in the diff or fact block
T018: UNMET redactor-change refusal not shown
T019: UNMET no evidence in the diff or fact block
T020: UNMET pattern and project-origin refusal not shown
T021: UNMET loadEngineCommitGateRules not shown
T022: UNMET hashOfCommitGateRules not shown
T023: UNMET no evidence in the diff or fact block
T024: UNMET blockingRuleOf not shown
T025: UNMET no evidence in the diff or fact block
T026: UNMET index.ts and exports change not shown
T027: UNMET no overlay test shown
T028: UNMET overlay option in scan.ts not shown
T029: UNMET ingress scanCommit overlay parameter not shown
T030: UNMET baseline rerun result not shown
T031: UNMET commit-blocked outcome not shown
T032: UNMET KINDS_OF_A_REJECTION change not shown
T033: UNMET ct-152-5-152 test not shown
T034: UNMET countsAfterARejection check not shown
T035: UNMET readBlockRecord not shown
T036: UNMET blocksOfThePhase not shown
T037: UNMET ct-152-15-152 test not shown
T038: UNMET setAsideBlockRecords implementation not shown
T039: UNMET config key not shown
T040: UNMET catalogue regeneration not shown
T041: UNMET parity-profile row not shown
T042: UNMET ct-152-21-152 test not shown
T043: UNMET commitBackpressureIsOn not shown in the diff, only described in the claim
T044: UNMET event constant and type not shown
T045: UNMET catalogue row and signal-list entry not shown
T046: UNMET ct-152-20-152 test not shown
T159: MET awaited reset call before the first attempt, with a two-case test
VERDICT 1d50c391901b6489: REJECTED
