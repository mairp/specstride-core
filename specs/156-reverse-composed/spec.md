# Feature Specification: The reverse verb, composed

**Feature Branch**: `feat/156-reverse-composition` (a label: Spec Kit creates no branch in this repository; the directory is `specs/156-reverse-composed`)

**Created**: 2026-12-13

**Status**: Implemented on the branch above; not merged. No constitution is amended. No closed set, data table, schema, exit code or stop reason is added.

**Input**: The owner's decision of 2026-12-13 (route A of the unblock report on `specstride-dsh reverse`): compose `reverse` in `specstride-core` — mount the verb over the existing `@specstride/reverse` library, make the engine front door accept and run a reverse launch, keep the suites green, and expose the build without touching the pinned `specstride@0.1.0` install.

**Sources**: Specs 108 (the wrapper, the plan, the guard), 140 (the inventory and the lint), 119 (the front door), 122 (the handshake of a detached launch), 105 and 153 (the verification plan of a run). Code read on `main` @ `f42ed303`.

**Platform**: Linux and macOS are both first-class; Windows and WSL are recorded as unvalidated, and every statement about macOS is `unverified` (feature 100, Decision 12; F100-FR-025).

## What this feature is

`@specstride/reverse` has been complete since features 108 and 140 and was imported by nothing. The front door refused the verb with `reverse specification is not in this build` (commit `87710574`): no build carried it, on any machine or branch, and the host skill `specstride-reverse` named a command that refuses. Behind that refusal sat a second gap: the engine call of F119-FR-005 reads five flags and refuses every other one, so the one engine start the reverse wrapper builds could never start.

This feature composes what the two libraries already wrote. **It adds no rule of the reverse run**: every requirement below names the requirement of 108, 140, 119 or 122 that it is the composition of.

| In scope | Behaviour | Story |
|---|---|---|
| `reverse`, `--reverse` and the four verbs answer through the front door | US1 |
| The lines are the ones default output and compatibility output fix | US2 |
| The engine call accepts a reverse launch and runs it from the native driver | US3 |
| `reverse --detach` runs through the handshake and the runtime root | US4 |
| The packed package carries what the reverse package reads | US5 |

### Out of scope

| Out of scope | Why (one line) | Seam this spec leaves |
|---|---|---|
| Any rule of the reverse run (the plan, the guard, the lint, the inventory, the driver) | Owned by 108 and 140, complete and tested | None |
| The pass-through launch flags of F108-FR-003 as engine arguments (`--max-iter`, `--loki-url`, …) | The engine of this build reads its settings from the configuration and the environment, never from these flags; a reader for each would be twelve new settings paths | The front door accepts the four the engine already reads from its environment (F156-FR-014) |
| A new product line or a new failure reason | The grammar of annex G §G.2 pins six product lines and the CLI twelve failure reasons; the reverse lines are prose and predate the grammar | None needed |
| `output.compat` selection from the environment | F119-FR-029 selects the mode through the router's `mode`; the binary runs in default output | `RoutedCall.mode` |
| Ticking a native driver | The native grammar has no task to tick (F140: `tasks` is always empty) | None |

## User stories

### US1 — The verb answers (P1)

As a consumer, I run `specstride reverse …` and get the behaviour features 108 and 140 specified, so that the host skill `specstride-reverse` can run.

#### Acceptance criteria

- [ ] `reverse --help` prints the wrapper's help and exits 0; `--reverse` is the same entry.
- [ ] `reverse plan`, `reverse inventory`, `reverse lint` and `reverse guard` reach their owners.
- [ ] No verb of the usage refuses as "not in this build".

### US2 — The lines are the specified ones (P1)

As the host skill, I read one line per command in default output and the library's own lines in compatibility output.

#### Acceptance criteria

- [ ] A success prints one line, by logical name, within 1,120 bytes.
- [ ] A failure prints only the failing items, each with its fix, within 2,240 bytes.
- [ ] Compatibility output is byte for byte the library's.

### US3 — The engine runs a reverse driver (P1)

As a reverse run, my one engine start is accepted and run from the driver in the native format, through the declared lint and guard.

#### Acceptance criteria

- [ ] The engine call accepts `--feature`, `--spec-format`, `--test-plan`, `--generate-tests` and `--set`.
- [ ] A native driver yields its phases; nothing is ticked; the critic is told the format.
- [ ] `--set loop.gitCommits=off` holds whatever the configuration says.

### US4 — The run is detached (P2)

As the host skill, I pass `--detach` and the run outlives my session.

#### Acceptance criteria

- [ ] `reverse --detach` submits a run request of kind `engine` through the handshake of feature 122.
- [ ] The exit code is the one of annex F §F.3.

### US5 — The pack carries the assets (P1)

As an installed package, the verb finds the schemas and the templates it reads.

#### Acceptance criteria

- [ ] The packed package holds `data/` and `templates/` of the reverse package.
- [ ] The packed CLI answers `reverse plan` from a clean install.

## Requirements

### The mount

- **F156-FR-001**: The front door MUST route `reverse` (and `--reverse`) to a mounted handler, and the handler MUST dispatch the four verbs of F108-FR-012 to the owner of each and the wrapper form to `runReverse`. The refusal `reverse specification is not in this build` MUST NOT be printed.
  - origin: F108-FR-001; F108-FR-012; F119-FR-001
  - disposition: composed
  - test: PT-156-001; PT-156-002
  - divergence: none

- **F156-FR-002**: `reverse plan` MUST take the source as its positional argument and `--name <SLUG>`, `--out <DIR>`, `--tasks done|open` and `--comment TEXT`; a flag with no value, an unknown flag, a second positional argument and a missing source MUST be usage errors (exit 2) with the usage line on standard error. A comment MUST select only the tasks mode, and an explicit flag MUST win.
  - origin: F108-FR-010; F108-FR-011; F108-FR-013
  - disposition: composed (the argument reader is this feature's; the library takes the arguments parsed)
  - test: PT-156-003; PT-156-004; PT-156-005
  - divergence: none

- **F156-FR-003**: The roots of the machine MUST be resolved through the layout table as the engine resolves its own: `<workspace>` the real path of the source, `<control>` the control root the engine of that workspace writes, `<workspace-part>` following from the two.
  - origin: F100-FR-053; F108-FR-014
  - disposition: composed
  - test: PT-156-003
  - divergence: none

- **F156-FR-004**: The product's own entry MUST be `bin/specstride` of the build in force, by absolute path, for the inventory call, the engine start and the verification commands alike. A `specstride` found on the search path MUST NOT be used.
  - origin: F108-FR-007; F108-FR-014; F108-FR-022
  - disposition: decided (research: the reference engine answers to the same name on the search path of the development machine)
  - test: PT-156-006; PT-156-003
  - divergence: DV-156-01 — the baseline resolved the bare name `specstride` through the search path

- **F156-FR-005**: In compatibility output the command MUST print the library's lines byte for byte. In default output it MUST print one line for a success and only the failing items with their fixes for a failure, each within the cap of F108-FR-034, on standard output; the message of a refusal MUST stay on standard error in both modes. `reverse inventory` and `reverse lint` MUST print the output their owner specified in both modes.
  - origin: F108-FR-034; F119-FR-029; F119-FR-030; F140-FR-003; F140-FR-015
  - disposition: composed
  - test: PT-156-007; PT-156-008; PT-156-009; PT-156-010
  - divergence: DV-156-02 — the inventory verb's path line is its specified output in default output too (F140-FR-015 fixes it; the line of F108-FR-034 for an inventory is the one the wrapper prints for its own call)

- **F156-FR-006**: A foreground launch MUST print its line first and start the engine afterwards, and MUST exit with the engine's code.
  - origin: F108-FR-007; F108-FR-009
  - disposition: composed
  - test: PT-156-011
  - divergence: none

- **F156-FR-007**: Lint mode MUST run the lint with `--src`, `--upto` and `--json` forwarded, call no model and start no run.
  - origin: F108-FR-002
  - disposition: composed
  - test: PT-156-012
  - divergence: none

- **F156-FR-008**: The packed package MUST carry `data/` and `templates/` of `@specstride/reverse`, beside the other data the bundle reads by path.
  - origin: F119-FR-056; F140-FR-026
  - disposition: decided
  - test: CT-156-001
  - divergence: none

### The engine call

- **F156-FR-009**: The engine call MUST accept `--feature <SLUG>`, `--spec-format <NAME>`, `--test-plan <FILE>`, `--generate-tests <DIR>` and `--set <KEY>=<VALUE>` beside the flags of F119-FR-005; a valueless one MUST end with 127 as the others do.
  - origin: F108-FR-007; F108-FR-008; F119-FR-005
  - disposition: amends F119-FR-005 ("every other argument stays unknown")
  - test: PT-156-013; PT-156-014
  - divergence: DV-156-03 — F119-FR-005 refused these five

- **F156-FR-010**: `--feature <SLUG>` MUST select the feature without requiring its directory, as `SPECSTRIDE_FEATURE` does.
  - origin: F108-FR-007 (the feature `reverse-<slug>`); F108-FR-024 (the output directory is created by the proposer, never by the plan)
  - disposition: decided
  - test: PT-156-015
  - divergence: none

- **F156-FR-011**: `--spec-format <NAME>` MUST select the grammar the phases are read with; a name no grammar answers to MUST refuse the call. The critic MUST be told the format in force.
  - origin: F108-FR-007 (the driver as the spec in the native format); F104-FR (the spec-format registry)
  - disposition: amends the hard-coded `speckit-tasks` of the engine entry
  - test: PT-156-016; PT-156-017
  - divergence: DV-156-04 — the engine read every spec with the `speckit-tasks` grammar

- **F156-FR-012**: A grammar that has no task to tick MUST tick nothing, and the run MUST keep the approval record, the gate and the digest of every run.
  - origin: F108-FR-018 (the gate of a phase); the native grammar (`tasks` always empty)
  - disposition: decided
  - test: PT-156-017
  - divergence: none

- **F156-FR-013**: Each `--set <KEY>=<VALUE>` MUST be honoured over the environment of the launch, by being exported under the key's alias, whatever a configuration file says; an unknown key or a value the key refuses MUST refuse the call before anything is written.
  - origin: F108-FR-008; annex X §X.7 (the rank of a flag over the environment)
  - disposition: decided
  - test: PT-156-018
  - divergence: DV-156-05 — the engine read its settings from the environment and the files only

- **F156-FR-014**: The engine call MUST accept the four pass-through flags the engine already reads from its environment (`--proposer`, `--critic`, `--max-rejects`, `--max-iter`) and export each under its alias, and MUST refuse the other eight of F108-FR-003 with the message of an unknown argument.
  - origin: F108-FR-003; F124-FR-026 (the roles of the configuration)
  - disposition: decided (Out of scope names the eight)
  - test: PT-156-019
  - divergence: DV-156-06 — the reference engine read all twelve from its command line

- **F156-FR-015**: `--test-plan <FILE>` MUST name where the verification plan for people is written, and `--generate-tests <DIR>` where the scaffolds are listed; neither MUST be created by the front door.
  - origin: F108-FR-007; feature 105 (the plan for people)
  - disposition: decided
  - test: PT-156-020
  - divergence: none

### The detached run

- **F156-FR-016**: `reverse --detach` MUST submit the run request of kind `engine` through the handshake of feature 122 — the launch record, the detach strategy, the bounded wait and the outcome — with the consumer's comment in the launch record, and MUST exit with the code of annex F §F.3.
  - origin: F108-FR-009; F108-FR-010; F122-FR-009
  - disposition: composed
  - test: PT-156-021
  - divergence: none

- **F156-FR-017**: The runtime root of a run request of kind `engine` MUST take the lock and the lease of the workspace as a pipeline run does, start the one engine start the request carries, and write the supervision record and the terminal outcome.
  - origin: F108-FR-009; F122-FR-009; F122-FR-012
  - disposition: new (the only runtime root was the pipeline's)
  - test: PT-156-022
  - divergence: DV-156-07 — no root served the kind `engine`

## Clarifications

None open. The three decisions a reader may question are recorded as divergences above (DV-156-01, DV-156-05, DV-156-06), each with its reason in plan.md.
