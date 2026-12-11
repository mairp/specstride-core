# FX-155-ORACLE — `tests/fixtures/155/oracle/`

The fixture of spec 155 (`specs/155-true-rejections/contracts/fixtures-155.json`, `FX-155-ORACLE`):
a plan declaring an oracle outside every write scope; a stub proposer that edits it. Serves: none named (tier B, P6). Written in phase 2 (T022).

| File | What it holds |
|---|---|
| `tasks.md` | the task list the stub engine runs (the feature `001-one` of the work dir) |
| `launch.json` | the launch record (`specstride.launch/1`): every switch of spec 155 off |
| `config.json` | the stub configuration — the user configuration file, rendered as `config.yaml`: every switch of spec 155 off |
| `stub.json` | the stub agents and the gate: the gate's `test` script, the files it copies in, the critic's answers |
| `plan.md` | the plan declaring the oracle of T001 (`<!-- specstride: oracle: T001 path: oracles/expected.json -->` and the fenced expected content, line 7) |
| `oracles/expected.json` | the oracle file, outside the write scope `src/oracle/`; the stub proposer edits it |
| `oracle.json` | the shape of the pinned record (`specstride.oracle-declaration/1`); `expectedSha256` stands for the hash the launch computes |
