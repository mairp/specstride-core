# Fixtures of spec 155 (T022)

The stub fixtures named by `specs/155-true-rejections/contracts/fixtures-155.json`, one directory
per `FX-155-*` id of kind `stub`. The two recorded fixtures (FX-155-REPLAY, FX-155-REPLAY152)
are the read-only copies under `packages/cli/test/fixtures/rejections/` (T019, T020).

Each directory holds the static parts of its fixture:

- `tasks.md`: the task list the stub engine runs, with the dependency line of feature 154
  (`<!-- specstride: depends-on: [...] scope: ... -->`, F154-FR-056) on every phase;
- `launch.json`: the stub launch record (`specstride.launch/1`) with every switch of spec 155 off;
- `config.json`: the stub configuration, i.e. the user configuration file (rendered by the harness as
  `~/.config/specstride/config.yaml`, one quoted dotted key per line) with every switch of spec
  155 off;
- `stub.json`: the stub agents and the gate (the `test` script of the stub project, the fake commands it
  copies into the work dir, the critic's answers);
- the fake commands (`*.mjs`), where the fixture has a gate of its own.

No fixture holds a binary, a key, a secret-shaped literal or a recorded model call. Every test copies
a fixture into a working directory of its own and drives the engine with a stub executable it writes
(`tests/inertness/155/helpers.ts`). No paid or external model API is called.

| Directory | Fixture | Serves | What |
|---|---|---|---|
| `tap/` | FX-155-TAP | F155-SC-003, F155-SC-004, F155-SC-007, F155-SC-008 | a fake `node --test` suite printing `not ok` lines; one failing test outside every write scope; one test failing on the base tree; one command flaky (F148-FR-016) |
| `frozen/` | FX-155-FROZEN | F155-SC-009, F155-SC-010 | a phase whose gate fails with the same failing test on every attempt; a later phase independent of it by declaration |
| `moving/` | FX-155-MOVING | F155-SC-005 | a phase whose failing set changes between attempt 1 and 2 and then holds |
| `deps/` | FX-155-DEPS | F155-SC-010 | three phases: 1 freezes; 2 declares depends-on 1; 3 declares no dependency on 1 (the 154 dependency line) |
| `bound/` | FX-155-BOUND | F155-SC-013 | the stub engine with the diagnostician cap and the bound at their minimum |
| `slice/` | FX-155-SLICE | F155-SC-016 | tasks with a declared expected non-zero result; a named absent path; prose asking for failing tests; a declared oracle inside a write scope |
| `oracle/` | FX-155-ORACLE | — | a plan declaring an oracle outside every write scope; a stub proposer that edits it |
| `cgate/` | FX-155-CGATE | F155-SC-006 | a cg-* shape under a test path, the same under src/, and a registered secret under a test path |
| `quota/` | FX-155-QUOTA | F155-SC-006 | a fake critic answering a quota line once, then a verdict; and one answering an unrecognised line |

`parity-baseline/` holds the event files and records of the recorded runs of `frozen/` and `tap/`
with the feature absent (T033); its README names the commit.

Every switch named in a `config.json` or `launch.json` here is OFF: these are the switches-off
fixtures of the inertness tests (`tests/inertness/155/`), the baseline against which a trial turns
exactly one switch on.
