# FX-155-ORACLE — `tests/fixtures/155/oracle/`

The fixture of spec 155 (`specs/155-true-rejections/contracts/fixtures-155.json`, `FX-155-ORACLE`):
a plan declaring an oracle outside every write scope; a stub proposer that edits it. Serves: none named (tier B, P6). Written in phase 2 (T022).

| File | What it holds |
|---|---|
| `tasks.md` | the task list the stub engine runs (the feature `001-one` of the work dir) |
| `launch.json` | the launch record (`specstride.launch/1`): every switch of spec 155 off |
| `config.json` | the stub configuration — the user configuration file, rendered as `config.yaml`: every switch of spec 155 off |
| `stub.json` | the stub agents and the gate: the gate's `test` script, the files it copies in, the critic's answers |
| `oracle.json` | the oracle declaration (`specstride.oracle-declaration/1`) |
