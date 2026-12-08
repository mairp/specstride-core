# Phase 16 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE16-EVIDENCE.md:

The phase is not done: the T208 fixture folder is missing, and T217 persists the plan at a different place than the task names.

- **T208:** The diff and the git status show only the new test file as untracked. No `packages/cli/test/fixtures/loop-speed/declared-commands/` folder exists. The test builds its workspace inline, and that workspace has `scripts.test` as `node test.js`, which exits 0. The task asks for a `package.json` command that exits 1, so the declared commands win over `scripts.test`.
- **T217:** The task says to write the plan at the place of the logical name `run:<runId>:verification:plan`. The implementer's own note says the layout table sends that name to `<control>/features/<slug>/runs/<runId>/verification/`. The code instead hand-builds `<control>/runs/<runId>/verification/verification-plan.json`, and the test asserts that path. This is a deliberate deviation from the task, not an equivalent. The `persistPlan` call also relies on a stubbed `plan: { project: { workdir } }` argument.
- **Other tasks:** Their code is present in the diff, and the claimed suite results are consistent with the engine's own `npm test`, which exited 0 for every package. T213 has only a weak check, since it looks for the word "disagree" in the output rather than the `declarationsDisagree` finding. The six case titles also differ from the "CT-153-10 …" names the tasks give.

T208: UNMET fixture folder `fixtures/loop-speed/declared-commands/` not written; no `scripts.test` command that exits 1
T209: MET
T210: MET
T211: MET
T212: MET
T213: MET
T214: MET
T215: MET
T216: MET
T217: UNMET plan persisted at a hand-built `<control>/runs/<runId>/verification/` path, not at the place of the logical name `run:<runId>:verification:plan`
T218: MET
T219: MET
T220: MET
VERDICT 0bbc523372120096: REJECTED
