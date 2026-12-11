# FX-155-QUOTA — `tests/fixtures/155/quota/`

The fixture of spec 155 (`specs/155-true-rejections/contracts/fixtures-155.json`, `FX-155-QUOTA`):
a fake critic answering a quota line once, then a verdict; and one answering an unrecognised line. Serves: F155-SC-006. Written in phase 2 (T022).

| File | What it holds |
|---|---|
| `tasks.md` | the task list the stub engine runs (the feature `001-one` of the work dir) |
| `launch.json` | the launch record (`specstride.launch/1`): every switch of spec 155 off |
| `config.json` | the stub configuration — the user configuration file, rendered as `config.yaml`: every switch of spec 155 off |
| `stub.json` | the stub agents and the gate: the gate's `test` script, the files it copies in, the critic's answers by variant (`once`: the quota line then the verdict; `always`: the quota line on every call, the reply after the wait ceiling; `unrecognised`: a line that is neither), read by `criticVariant` of `tests/inertness/155/helpers.ts` (phase 18) |
