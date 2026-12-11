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

## Trial rulings each fixture needs, and the command that runs it (T195)

A **trial ruling** is the harness's stand-in for an answer the owner has not given: `scripts/trial.mjs --ruling CQ-155-nn=X`
writes it into a temporary copy of the ruling record under the fixture's trial control root, and the engine reads it through
`rulingOf`'s root (T128). The repository's `packages/contracts/data/rulings-155.json` is never written. A switch whose ruling
row is `null` refuses `on` and reads `off` with a configuration warning (T017), which is why a fixture names the rows its switch
needs. The commands below are the ones `quickstart.md` runs, or the test that is the fixture's proof where no command of the
quickstart covers it; `--case` runs one fixture (T126). **Add `--out <dir>` to a `--case` run you do not want recorded under
`specs/155-true-rejections/trials/`**: the default output directory is where the tier-A records of T130 stand, and a one-fixture
run would overwrite the record of its switch.

| Directory | Fixture | Trial rulings it needs | Runs by (quickstart.md, or the test that proves it) | Serves | What |
|---|---|---|---|---|---|
| `tap/` | FX-155-TAP | none for `loop.digest.markerNotOk`; `CQ-155-26 = A` for `loop.digest.marks` | quickstart.md §3: `node scripts/trial.mjs --switch loop.digest.markerNotOk --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-TAP` (the marks: `--switch loop.digest.marks --ruling CQ-155-26=A`) | F155-SC-003, F155-SC-004, F155-SC-007, F155-SC-008 | a fake `node --test` suite printing `not ok` lines; one failing test outside every write scope; one test failing on the base tree; one command flaky (F148-FR-016) |
| `frozen/` | FX-155-FROZEN | `CQ-155-03, -16, -20, -21 = A` (the stop) | quickstart.md §4: `node scripts/trial.mjs --ruling CQ-155-03=A --switch loop.stop.frozenSignature --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-FROZEN` | F155-SC-009, F155-SC-010 | a phase whose gate fails with the same failing test on every attempt; a later phase independent of it by declaration |
| `moving/` | FX-155-MOVING | none for `loop.diagnostician.signatureSource`; the stop's four rows above when the stop is on | quickstart.md, tier B: `node scripts/trial.mjs --switch loop.diagnostician.signatureSource --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-MOVING`; the calls are counted by `packages/cli/test/engine/moving-155.test.ts` | F155-SC-005 | a phase whose failing set changes between attempt 1 and 2 and then holds |
| `deps/` | FX-155-DEPS | `CQ-155-03, -16, -20, -21 = A` | quickstart.md §4: `node scripts/trial.mjs --ruling CQ-155-03=A --switch loop.stop.frozenSignature --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-DEPS` | F155-SC-010 | three phases: 1 freezes; 2 declares depends-on 1; 3 declares no dependency on 1 (the 154 dependency line) |
| `bound/` | FX-155-BOUND | none | quickstart.md §2: `node scripts/trial.mjs --switch budget.lever.bound --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-BOUND`; the launch and dry-run lines by `packages/cli/test/engine/bound-line-155.test.ts` | F155-SC-013 | the stub engine with the diagnostician cap and the bound at their minimum |
| `slice/` | FX-155-SLICE | `CQ-155-07 = A` for the finding ids (`CQ-155-27` for the declared field, open: the check then records `unchecked`) | quickstart.md, tier B: `node packages/cli/bin/specstride contract validate /tmp/slice/launch-contract.json` on the contract derived from the fixture; `packages/pipeline/test/contract/slice-*-155.test.ts` | F155-SC-016 | tasks with a declared expected non-zero result; a named absent path; prose asking for failing tests; a declared oracle inside a write scope |
| `oracle/` | FX-155-ORACLE | none | quickstart.md, tier B: `node scripts/trial.mjs --switch loop.feedback.oracle --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-ORACLE`; the changed-source halt by `packages/cli/test/engine/oracle-change-155.test.ts` | — | a plan declaring an oracle outside every write scope; a stub proposer that edits it |
| `cgate/` | FX-155-CGATE | `CQ-155-08 = A` (answered in the shipped record; `scripts/trial.mjs` cannot record this switch: its record's `switch` pattern refuses the capital G of `commitGate.fixtureExemption`) | `node tests/isolate.ts node --test packages/cli/test/engine/commit-gate-exempt-155.test.ts` | F155-SC-006 | a cg-* shape under a test path, the same under src/, and a registered secret under a test path |
| `quota/` | FX-155-QUOTA | `CQ-155-09 = A` (answered in the shipped record: the wait runs under `parity` as its row rules) | `node tests/isolate.ts node --test packages/cli/test/engine/critic-quota-wait-155.test.ts tests/inertness/155/quota-wait-parity.test.ts` | F155-SC-006 | a fake critic answering a quota line once, then a verdict; and one answering an unrecognised line |

`parity-baseline/` holds the event files and records of the recorded runs of `frozen/` and `tap/`
with the feature absent (T033); its README names the commit.

Every switch named in a `config.json` or `launch.json` here is OFF: these are the switches-off
fixtures of the inertness tests (`tests/inertness/155/`), the baseline against which a trial turns
exactly one switch on.
