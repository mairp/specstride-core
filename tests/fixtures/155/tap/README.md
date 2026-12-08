# FX-155-TAP — `tests/fixtures/155/tap/`

The fixture of spec 155 (`specs/155-true-rejections/contracts/fixtures-155.json`, `FX-155-TAP`):
a fake `node --test` suite printing `not ok` lines; one failing test outside every write scope; one test failing on the base tree; one command flaky (F148-FR-016). Serves: F155-SC-003, F155-SC-004, F155-SC-007, F155-SC-008. Written in phase 2 (T022).

| File | What it holds |
|---|---|
| `tasks.md` | the task list the stub engine runs (the feature `001-one` of the work dir) |
| `launch.json` | the launch record (`specstride.launch/1`): every switch of spec 155 off |
| `config.json` | the stub configuration — the user configuration file, rendered as `config.yaml`: every switch of spec 155 off |
| `stub.json` | the stub agents and the gate: the gate's `test` script, the files it copies in, the critic's answers |
| `fake-tap.mjs` | the fake command of the gate (a test double, no model is called) |
