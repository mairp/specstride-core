# FX-155-MOVING — `tests/fixtures/155/moving/`

The fixture of spec 155 (`specs/155-true-rejections/contracts/fixtures-155.json`, `FX-155-MOVING`):
a phase whose failing set changes between attempt 1 and 2 and then holds. Serves: F155-SC-005. Written in phase 2 (T022).

| File | What it holds |
|---|---|
| `tasks.md` | the task list the stub engine runs (the feature `001-one` of the work dir) |
| `launch.json` | the launch record (`specstride.launch/1`): every switch of spec 155 off |
| `config.json` | the stub configuration — the user configuration file, rendered as `config.yaml`: every switch of spec 155 off |
| `stub.json` | the stub agents and the gate: the gate's `test` script, the files it copies in, the critic's answers |
| `moving-gate.mjs` | the fake command of the gate (a test double, no model is called) |
