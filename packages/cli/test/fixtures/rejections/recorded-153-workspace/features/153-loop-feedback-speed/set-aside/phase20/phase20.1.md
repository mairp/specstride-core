# Phase 20 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE20-EVIDENCE.md:

Phase 20 is not done: the diff does not contain the T267 contract table, so I reject it. The rest of the work holds up against the diff.

- **T267:** The evidence says `specs/153-loop-feedback-speed/contracts/workspace-selection-table.json` was created with 53 lines. It is not in the working-tree diff, and the initial git status lists no file under `specs/`. The only test that compares the constant to the contract file (`T267 the contract file is this table`) skips when the file is absent. A green run therefore does not show the file exists or equals `WORKSPACE_SELECTION_TABLE`. The claim is unsupported by the diff.
- **T268:** The fixture in the diff matches the task, with four packages in the `@x/a`, `@x/b`, `@x/c`, `@x/d` chain.
- **T269–T274:** The test cases are present and match the tasks. T271 and T274 each run 200 seeded inputs. T274 asserts that the generator would scope in-pass, so the gate case is not vacuous.
- **T275–T278:** The types, `workspaceOfPath`, `dependentsOf`, the table constant and `selectionOf` are in `selection.ts` as the tasks describe. `selectionOf` evaluates the table and returns the commands in manifest order for WS-7. The module header says the table is loaded on every decision, but the code loads it once, which is only a comment slip. I could not check `SelectionDecision` against `contracts/schemas/workspace-selection.schema.json`, which is not in the diff.
- **T279:** `checks/index.ts` exists, `src/index.ts` exports it, and `package.json` gains the `./checks` subpath.

T267: UNMET contract table file not in the diff; its equality test skips when the file is absent
T268: MET
T269: MET
T270: MET
T271: MET
T272: MET
T273: MET
T274: MET
T275: MET
T276: MET
T277: MET
T278: MET
T279: MET

VERDICT d13933593766e087: REJECTED
