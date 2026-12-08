# FX-155-DEPS — `tests/fixtures/155/deps/`

The fixture of spec 155 (`specs/155-true-rejections/contracts/fixtures-155.json`, `FX-155-DEPS`):
three phases: 1 freezes; 2 declares depends-on 1; 3 declares no dependency on 1 (the 154 dependency line). Serves: F155-SC-010. Written in phase 2 (T022).

| File | What it holds |
|---|---|
| `tasks.md` | the task list the stub engine runs (the feature `001-one` of the work dir) |
| `launch.json` | the launch record (`specstride.launch/1`): every switch of spec 155 off |
| `config.json` | the stub configuration — the user configuration file, rendered as `config.yaml`: every switch of spec 155 off |
| `stub.json` | the stub agents and the gate: the gate's `test` script, the files it copies in, the critic's answers |
| `phase-gate.mjs` | the fake command of the gate (a test double, no model is called) |
