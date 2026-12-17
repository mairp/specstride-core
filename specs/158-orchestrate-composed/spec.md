# Feature Specification: The verb `orchestrate`, composed

**Feature Branch**: `feat/158-orchestrate-composed` (a label: Spec Kit creates no branch in this repository; the directory is `specs/158-orchestrate-composed`)

**Created**: 2026-12-14

**Status**: Specified; not planned, not built. No constitution is amended (`constitution-grounding.md`). The verb adds one command row to the table of annex G §G.1 and nothing else to a closed set: no exit code, no stop reason, no run state, no product line. All eight clarifications (CQ-158-01 to CQ-158-08) were answered by the owner on 2026-12-14 (A, B, B, A, C, B, A, A) and recorded in `packages/contracts/data/rulings-158.json`; no row stays open.

**Input**: The owner's eight rulings of 2026-12-14 (`prompts/158-orchestrate-composed/README.md`): the number 158, the verb `orchestrate`, native delegation of the judgment (ruling 3), the scope "the verb + three wirings + root relaunch" (ruling 4), the rebrand "core only" (ruling 6).

**Sources**: Specs 107 (the launch contract and its commands), 119 (the front door), 122 (the handshake), 123 (the pipeline runtime, the supervisor, the relaunch owner), 129 (`wait`), 100 (annexes B, F, G). The grounding of stage 1 (`specs/158-orchestrate-composed/constitution-grounding.md`, S1 to S5) and the ledger (`grounding-ledger.md`, L-T, L-C). Code read in the worktree at `9a8d278a` on `feat/158-orchestrate-composed` (from `main` @ `779ed50e`).

**Platform**: Linux and macOS are both first-class; Windows and WSL are recorded as unvalidated, and every statement about macOS is `unverified` (feature 100, Decision 12; F100-FR-025).

## What this feature is

`specstride orchestrate <FEATURE>` takes a Spec Kit feature whose `spec.md`, `plan.md` and `tasks.md` exist and carries it to a supervised run's `[DIGEST]` in one command: derive the launch contract (the deterministic facts, then the judgment delegated to the harness `derive.judgment.harness` names), validate, promote, render, launch through the six checks and the handshake, and supervise it in the foreground while the runtime root's relaunch loop, which this feature wires, looks after the run. **It adds no rule**: every stage is a library function a requirement already binds, and the verb composes it. Today the pieces are complete and unconnected: the delegated judgment is imported by no file (`grep -rl 'judgment/delegate' packages --include=*.ts` outside tests: 0 files), the root's loop is imported by its own file only (`runRootSupervisionLoop`, one importer), the learning port and the ceilings reach none of the three contract commands (`handlers.ts:576-601`, `:415-430`), and no row mounts the verb (`verbs.ts:45`, `cli-protocol.json`: 21 rows, none for it).

| In scope | Behaviour | Story |
|---|---|---|
| `orchestrate` answers through the front door: the row, the route, the argument reader, the two guards | US1 |
| It derives natively: the draft, then the judgment delegated to the named harness; the learning port and the ceilings passed; validate, promote and render as steps | US2 |
| It launches through `launchCommand`, its six checks and the handshake | US3 |
| It supervises to the digest in the foreground and exits by the exit map of §R.7 | US4 |
| The runtime root's relaunch loop is live under `relaunch.owner: root` | US5 |
| The surface is registered in `verbs.ts` and `cli-protocol.json`; the two budgets hold | US6 |
| The rebrand is recorded in core: a glossary row, a register row, the legacy-name rule | US7 |

### Out of scope

| Out of scope | Why (one line) | Seam this spec leaves |
|---|---|---|
| mol's live-infrastructure health rule | Not carried (ruling 4; absent from core, L-R2e) | An `inventory` field plus a `command_success` preflight, both owned by 107 |
| The `supervise` sub-verbs (`watch`, `observe`, `auto`, `hold`, `release`, `retro`) | Not carried (ruling 4); the stubs at `cli/src/commands/supervise.ts:258-285` reach no route (`router/route.ts`: 0 hits) | `supervise.ts:258-285`; the hold path is CQ-158-03 |
| `batch` (many features, N in parallel, a shared queue) | A second feature and PR (ruling 8) | One `<FEATURE>` per invocation; the queue record and scheduler of 107/154 |
| A Bash launcher, `.mixture-of-loops/`, `harness-run.json`, `state.json` of mol's shape | Different by design (L-R2e; DV-096) | The node-module launcher and the state layout (`render.ts:60-200`) |
| Coexistence with runs written by the Python runtime; the `MOL_*` variables | The as-is state is never read (F100-FR-026; F110-FR-020) | The `MOL_VIA` alias row (`alias-table.json:1320`) stays as it is |
| The host-skill renames and the mol repository | Later PRs (ruling 6) | `consolidation.md:107` (glossary row 46, host skill) |
| Moving the tracked `.mixture-of-loops/{154,155}` | As-is records; renaming would touch goldens (L-R4h) | The allow-list of F158-FR-020 |
| A repeatable `--feature` | One feature per invocation (L-C07; ruling 8) | `resolveFeatures` takes a list (`features.ts:57`) |
| Any new exit code, stop reason, run state or product line | Closed sets (F100-FR-031, F100-FR-176, F100-FR-178, F154-FR-002) | None |

## User stories

### US1 — The verb answers (P1)

As a consumer, I run `specstride orchestrate <FEATURE>` with a few flags and get either a usage error before anything is written, or a run carried to its digest.

#### Acceptance criteria

- [ ] `specstride orchestrate --help` prints `usage: specstride orchestrate <FEATURE> [--repo DIR] [--comment TEXT] [--harness ID] [--dry-run] [--detach] [--json]` on standard output and exits 0.
- [ ] `specstride orchestrate` (no positional), `specstride orchestrate a b`, `specstride orchestrate --bogus` and `specstride orchestrate specs/x --repo` each print the usage line on standard error; the first three exit 2, the last exits 127; no file under the control plane is created or changed (the test snapshots the tree before and after).
- [ ] `specstride orchestrate specs/999-absent --repo .` exits 2 with `feature path is not a directory: specs/999-absent` on standard error and writes nothing.
- [ ] `specstride orchestrate specs/158-orchestrate-composed` on a tree where the directory lacks `plan.md` exits 2, names `plan.md` on standard error, and writes nothing.
- [ ] `specstride orchestrate specs/x` while a live run holds the workspace lock exits 24 before any write and names `specstride wait` on standard error.
- [ ] `specstride --protocol` prints `1`; `specstride --help` lists `orchestrate` on one line and stays at or under 2,240 bytes (`usageWithinLimit()` is true).

### US2 — It derives natively (P1)

As a consumer who has set `derive.judgment.harness` in user configuration, I run `orchestrate` and the launch contract is derived, judged, validated, promoted and rendered without a host skill and without a hand-run exchange.

#### Acceptance criteria

- [ ] On a fixture with the three files, the default output holds `[SPECSTRIDE-DERIVE] contract=pipeline:<id>:contract …`, then one `[SPECSTRIDE-JUDGMENT]` line per batch with `delegated=delegated-harness`, then `promoted to validated: <id>`, then `rendered <launcher>` and `bundle <path>`.
- [ ] Every answer in `inventory.judgment` of the promoted contract carries `route: delegated-harness` and the harness id; no answer carries another route.
- [ ] With no harness named (user configuration, `SPECSTRIDE_HARNESS` and `--harness` all absent), `orchestrate` exits 2 with `no harness named: set derive.judgment.harness in user configuration to delegate the judgment` on standard error, the draft on disk still holds its open blocker `semantic-derivation-required`, and nothing is promoted, rendered or launched.
- [ ] A harness id outside the resolved registry exits 2 with `harness-not-in-registry` named and the id.
- [ ] A harness that answers a text that is not one of the item's choices exits 2 with `harness-failed`, and the item keeps its state.
- [ ] `contract validate` of the promoted contract with a `configuration.relaunch` above `supervise.maxRelaunches` of user configuration fails with exit 20 and names the ceiling.
- [ ] A draft derived beside a verification-commands document carries that document's inventory record with the property `phase_map` and no property `phases`, and validating it names no `additional properties` error (F158-FR-021).

### US3 — It launches (P1)

As a consumer, I run `orchestrate` without `--dry-run` and the run starts through the same checks and the same handshake as `launch`.

#### Acceptance criteria

- [ ] With a failing launch check, `orchestrate` prints `[SPECSTRIDE-REFUSE] action=launch reason=<reason> next=…`, exits with the pipeline code of the reason (20, 21, 23 or 24), and the injected handshake is never called.
- [ ] With the six checks passing, the injected handshake is called exactly once with `requestKind: "pipeline"`, the launcher `contract render` wrote, and `environmentAllowList` equal to `ENVIRONMENT_ALLOW_LIST`.
- [ ] The comment given to `orchestrate` is the comment `derive` hashed; a `--comment` that differs from the one the contract hashed makes `orchestrate` refuse `comment-changed` before the handshake.
- [ ] The exit of a started launch is 0; of `attached` and `refused`, 4 or the pipeline code (annex F §F.3).

### US4 — It supervises to the digest in the foreground (P1)

As a consumer, I run `orchestrate` without `--detach`, see the status line each time the run changes, and get the `[DIGEST]` line and the exit of the exit map.

#### Acceptance criteria

- [ ] With a stub root that writes `completed` and a digest line, `orchestrate` prints one status line per change of the change signature (never two for one change) and the digest line verbatim, and exits 0.
- [ ] With a stub root that ends `failed`, `orchestrate` prints the digest line and exits 22; with `stopped`, 2.
- [ ] `orchestrate --detach` returns after the launch line with the handshake's exit and prints no status line and no digest.
- [ ] `SIGINT` to `orchestrate` while it polls makes it exit 130 with the reason `interrupted`; the run's records are unchanged and the stub root is still "alive" (its lock record untouched).

### US5 — The root's relaunch loop is live (P1)

As a consumer, a run whose stage ends in a transient failure classified by table 2 is relaunched by the runtime root under the budget, and I read each decision in the run's events.

#### Acceptance criteria

- [ ] With `relaunch.owner` unset or `root`, a first pass whose signals fire R-24 `classified-transient` is followed by one relaunch and a second pass; the events hold `supervisor.observed` and `supervisor.relaunch` with `ruleId` R-24 and the table version.
- [ ] With `relaunch.owner: supervise`, the root exits at the failed stage with the pipeline code and enters no loop.
- [ ] Under `SPECSTRIDE_PROFILE=parity`, the root behaves as with `supervise` and the oracle's FX-35 and FX-36 fixtures pass unchanged before and after the wiring.
- [ ] An unknown value of `relaunch.owner` is a configuration error (the root refuses before the stage loop).

### US6 — The surface is registered (P1)

As a host package, I read the protocol and the verb table and find `orchestrate` in both, within the budgets.

#### Acceptance criteria

- [ ] `verbs.ts` holds a row `{ verb: "orchestrate", … }` and `cli-protocol.json` a row whose `Command` is `` `orchestrate` ``; the two agree as the protocol test of `packages/contracts/test/protocol.test.ts` checks the others.
- [ ] `specstride --protocol` prints `1`.
- [ ] `usageWithinLimit()` is true with the new row.
- [ ] The cold-start budget test of the front door passes at or below 150 ms p90 with the row and the route added; nothing static is added to `route.ts` or `verbs.ts` (`npm run check:imports` and the budget suite are green).

### US7 — The rebrand is recorded in core (P2)

As a reader of the glossary and the divergence register, I learn that *pipeline*, orchestrated by `specstride orchestrate`, is what "mixture-of-loops" named, and the static rule names the old brand without breaking its legitimate carriers.

#### Acceptance criteria

- [ ] The glossary of `docs/ecosystem/consolidation.md` holds a row whose term is **pipeline** (row 12 is extended or a new row is added) saying that `specstride orchestrate` is the native spelling of what "mixture-of-loops" did, and row 46 names no `mixture-of-loops` skill as current.
- [ ] The divergence register (§6) holds a row recording the rebrand, with an id the owner assigns after the reconciliation of `consolidation.md:1048`.
- [ ] The static rule of `product-rules-packaging.ts` reports a finding for a new file under `packages/` or `tools/` that carries `mixture-of-loops` or `MOL-` outside the allow-list, and reports none for the allow-listed carriers (`retro.ts:56`, `line-keys.ts:141`, `alias-table.json:1320`, `layout-old-side.json`, `normalization.json`).

## Requirements

### The mount and the reader

- **F158-FR-001**: The front door MUST route `orchestrate` to a mounted handler: one row in `VERBS` (`verb`, `what`, `owner` "158; the stages: 107, 122, 123, 129", `readOnly` false, `inspect` false, `exitCodes` `[0, 1, 2, 3, 4, 5, 20, 21, 22, 23, 24, 127, 130]`), one branch in `composedHandler` that imports the command module lazily, and one row in `packages/contracts/data/cli-protocol.json`. The protocol integer MUST stay 1. The usage text MUST stay at or under 2,240 bytes.
  - origin: F100-FR-170; F119-FR-004; F119-FR-001
  - disposition: new (a verb; the row is the one closed set it widens)
  - test: PT-158-001 (the route reaches the module; `--protocol` prints 1); CT-158-001 (`usageWithinLimit()` true; the protocol table test)
  - divergence: none

- **F158-FR-002**: `orchestrate` MUST read its arguments itself: one positional `<FEATURE>` (a slug or a feature directory, resolved as `resolveFeatures` resolves one `--feature`), `--repo DIR` (default: the working directory of the call as the router resolved it, `RoutedCall.workdir`, passed explicitly so derive never guesses its root), `--comment TEXT`, `--harness ID`, `--dry-run`, `--detach`, `--json`, `-h` and `--help`. A value-taking flag given no value MUST exit 127 before any state is touched; an unknown flag, a second positional and a missing positional MUST print the usage line on standard error and exit 2; `--help` MUST print the usage line on standard output and exit 0.
  - origin: F119-FR-005 (the 127 of a valueless flag); F156-FR-002 (the usage errors, by precedent); F107-FR-002 (the positional's resolution)
  - disposition: new (the reader is this feature's; the library takes the arguments parsed)
  - test: PT-158-002; PT-158-003; PT-158-004
  - divergence: DV-158-01 — `launch`'s own reader exits 2 on a valueless flag (`modes.ts:154-164`); `orchestrate` follows the front door's 127 (`inspect-args.ts:17`), as `reverse plan` and the engine call do

- **F158-FR-003**: Before any write, `orchestrate` MUST run two guards. The state guard: `--repo` MUST be a directory and `<FEATURE>` MUST resolve to one directory (`repository is not a directory: …`, `feature path is not a directory: …`, exit 2, the messages of F107-FR-002), and a workspace lock held by a live run MUST refuse with exit 24 and `specstride wait` as the next step. The missing-input guard: the feature directory MUST hold `spec.md`, `plan.md` and `tasks.md`; an absent one MUST be named on standard error, exit 2. Neither guard MAY write a file; the draft's atomic write (`derive.ts:897`) comes after both.
  - origin: F107-FR-002; F123-FR-022 (the lock read through the provider); F154-FR-002
  - disposition: decided (the lock guard: `launch` attaches on a held lock, but a `orchestrate` that derived first would overwrite the promoted contract at the same logical name, `layout.ts:23`)
  - test: PT-158-005; PT-158-006; PT-158-007
  - divergence: DV-158-02 — on a held lock `orchestrate` refuses 24 where `launch` attaches with exit 0 (`launch.ts:323-329`, `:470-474`)

### Deriving natively

- **F158-FR-004**: The comment MUST be passed verbatim to `derive` and to `launchCommand`; derive records its hash in the draft (`configuration.comment`, F107-FR-034) and launch refuses `comment-changed` when the hashes differ. In `orchestrate` the comment MUST select nothing: no `--comment-selects` is passed to any stage, the comment never names the harness (`delegate.ts:81-107`), and an explicit `--dry-run` MUST win over any mode the comment asks for.
  - origin: F107-FR-034; F107-FR-035; F107-FR-011
  - disposition: composed
  - test: PT-158-008; PT-158-009
  - divergence: none

- **F158-FR-005**: The derivation step MUST be `derive` of `@specstride/pipeline` over `--repo` and the one feature, with its output at the logical name `pipeline:<pipelineId>:contract` (`contractStateName`), and MUST print what `derive` prints (`[SPECSTRIDE-DERIVE]`, nothing under `parity`, `derive.ts:655`). Its exit 2 MUST end `orchestrate` with 2.
  - origin: F107-FR-005; F107-FR-006; F107-FR-039
  - disposition: composed
  - test: PT-158-010
  - divergence: none

- **F158-FR-006**: The judgment MUST be delegated batch by batch through `delegateBatch` and nothing else: each call answers the next open batch with one `completion` call per item; after each batch the draft with the answers MUST be written back at the same logical name; the batch that holds the last open item MUST run the completion (F107-FR-041) and write the verification-commands documents the completion returns, as `runTheCompletion` does (`derive.ts:476-512`). Each batch MUST print the `[SPECSTRIDE-JUDGMENT]` line with `delegated=delegated-harness` (`lines.ts:88-94`). The verb MUST add no judgment item type, no choice and no provenance field.
  - origin: F107-FR-009; F107-FR-010; F107-FR-011; F107-FR-041
  - disposition: amends F107-FR-041 ("in the `contract derive --answer` call that records the last open answer": the delegated call that records the last open answer is such a call)
  - test: PT-158-011; PT-158-012; PT-158-013
  - divergence: DV-158-03 — completion runs in the delegated call, not only in `--answer`

- **F158-FR-007**: The harness MUST be named by `harnessNameFrom` in its order — user configuration `derive.judgment.harness`, then the environment variable `SPECSTRIDE_HARNESS`, then `--harness` — and never by project configuration or the comment (the catalogue row's layers are `F E U`, `catalogue-data.ts:2710-2719`). The harness MUST be resolved through the registry (`holds`, discovered included; F100-FR-023). The port `delegateBatch` receives MUST be built in the composition root of the CLI: `holds` over the resolved registry, `completion` through the harness port's `complete` operation under its terms gate (`port.ts:105`, `:233`), framed as `completionRequestOf` frames it (CQ-158-06). A refusal MUST be the library's own: `no-named-harness`, `harness-not-in-registry` or `harness-failed`, exit 2, the key `derive.judgment.harness` named, nothing recorded (`delegate.ts:56-64`, `:158-200`), printed on standard error; no fallback to the host exchange; no harness name in the verb's code, tests or usage.
  - origin: F107-FR-011; F100-FR-023
  - disposition: composed (the port adapter is new code in the CLI and owns no rule)
  - test: PT-158-014; PT-158-015; PT-158-016; PT-158-017
  - divergence: none

- **F158-FR-008**: The learning port MUST be built in the composition root over `deriveLearningBlock` and `validateLearningBinding` (`learning/src/binding.ts:224`, `:325`, reached by relative path) and passed to `derive`, `validateContract` and `renderContract`, with `learning.mode` of the resolved configuration as `learningMode`. The ceilings `supervise.maxRelaunches` and `supervise.wallClockSec` MUST be read from user configuration and passed to `validateContract` as `ceilings` (`ValidateArgs.ceilings`, `validate.ts:44`; F107-FR-025). `renderContract` takes no ceilings (`render.ts:53-61`); `derive` takes no ceilings (`derive.ts:97-177`).
  - origin: F107-FR-025; F106-FR-027; F106-FR-028
  - disposition: composed (the wiring the synthesis calls G4)
  - test: PT-158-018; PT-158-019
  - divergence: DV-158-04 — the synthesis said the ceilings are passed to derive, validate and render; the source accepts them in validate only

- **F158-FR-009**: Validate, promote and render MUST run as three visible steps in that order, each through its library function with the learning port: `validateContract` without `promote` (exit 0 prints nothing; its errors go to standard output as the command prints them), `validateContract` with `promote` (`promoted to validated: <id>`, `validate.ts:245`), `renderContract` at `launcherPathUnderState` (`rendered <launcher>`, `bundle <path>`, `render.ts:193`). Each step's own output MUST flow through `written` (`handlers.ts:89-97`); a non-zero exit (20, 23) MUST end `orchestrate` with it; the verb MUST print no line of its own.
  - origin: F107-FR-021; F107-FR-025; F107-FR-026; F107-FR-027; F107-FR-039
  - disposition: composed
  - test: PT-158-020; PT-158-021
  - divergence: none

- **F158-FR-010**: `orchestrate --dry-run` MUST stop after validate: derive (F158-FR-005), judge (F158-FR-006), validate, then `launchCommand` in the mode `dry-run`, which prints the dry-run plan of F154-FR-010 (the same bytes `launch --dry-run` prints for the same inputs) and exits 0. It MUST NOT promote, render, launch, write a launch record, write a comment record, take a slot, start a worker or call the handshake. It writes the draft and the verification-commands documents derive and the completion write (S1; CQ-158-02).
  - origin: F107-FR-033; F154-FR-010
  - disposition: composed
  - test: PT-158-022; PT-158-023
  - divergence: DV-158-05 — the README's "a dry run writes nothing" is narrowed: derive always writes the draft (`derive.ts:7-8`, `:897`)

- **F158-FR-021**: The inventory record of a verification-commands document MUST carry the properties the inventory schema names (`packages/pipeline/src/contract/schemas/inventory.schema.json`, `verification_documents.items.properties`: `path`, `valid_json`, `error`, `feature`, `phase_map`, `commands`). `verificationDocumentRecord` and its type `VerificationDocumentRecord` (`packages/pipeline/src/contract/inventory/candidates.ts:212-262`) MUST write the document's phase map under `phase_map` — `null` where the document holds none — and under no other name, so that a draft derived beside a document passes validation.
  - origin: F107-FR-004 (the inventory record of the verification-commands document); F107-FR-012 (one composed schema is the validator)
  - disposition: new — a defect found on 2026-12-15: the record is written with `phases`, the schema names `phase_map`, and `contract validate` refuses the draft with `/inventory/verification_documents/0: must NOT have additional properties`
  - test: PT-158-043 (a document with a phase map and one without; the record carries `phase_map`; no `additional properties` error)
  - divergence: none

### Launching and supervising

- **F158-FR-011**: The launch MUST be `launchCommand` over `--comment`, `--json` and the mode, with the pipeline id `orchestrate` derived (a new `pipelineId` seam of `LaunchCommandDeps`; `newestPipelineId` stays the default for `launch`). The six checks (`LAUNCH_CHECKS`, `launch-checks/checks.ts:46`) MUST run in their order through `runLaunchChecks` (`:370`); the verb MUST re-implement none; a held lock attaches and exits 0 (`launch.ts:470-474`); a refusal exits with `PIPELINE_REFUSAL_EXITS[reason]` or 20 (`:475-492`); a launch calls the handshake once with `requestKind: "pipeline"` and `ENVIRONMENT_ALLOW_LIST` (`:99-118`, `:504-540`) and exits by annex F §F.3. `LaunchCommandResult` MUST carry the `pipelineId` and the `runId` the handshake was given (`:494-512`), so the supervision reads the run it launched. The terms gate MUST be evaluated where it is today: before every call of a harness port (`port.ts:105`), including the delegated judgment; `launchCommand` evaluates none and `orchestrate` adds none (F147-FR-006).
  - origin: F123-FR-021; F123-FR-022; F123-FR-024; F122-FR-001; F147-FR-006
  - disposition: composed (two fields and one seam added to the types of `launch.ts`; no behaviour of `launch` changes)
  - test: PT-158-024; PT-158-025; PT-158-026; PT-158-027
  - divergence: none

- **F158-FR-012**: `--detach` MUST return after the launch with the handshake's line and exit (F158-FR-011) and MUST poll nothing.
  - origin: F122-FR-001; F123-FR-024
  - disposition: composed
  - test: PT-158-028
  - divergence: none

- **F158-FR-013**: Without `--detach`, `orchestrate` MUST supervise in the foreground by reading only: it calls `runWait` (`wait.ts:283`) with the `WaitOptions` `waitHandler` builds (`handlers.ts:264-277`) and the token of the previous call as `--cursor`, prints the one status line each call prints (`wait.ts:364-372`), and repeats until the digest is readable (F158-FR-014) or the supervision ceiling of the launch contract passes (F123-FR-035). The cadence is `wait.pollSec` (default 5 s, `wait.ts:75`); no watcher, socket or service is installed; the verb writes no state file; its exit does not stop the root. `SIGINT` MUST end `orchestrate` with 130 and the reason `interrupted`, the run left alone (F123-FR-037). `Ctrl-C` is a stop of the caller and never a relaunch.
  - origin: F129-FR-029; F123-FR-035; F123-FR-037; F100-FR-003
  - disposition: composed
  - test: PT-158-029; PT-158-030; PT-158-031
  - divergence: none

- **F158-FR-014**: When the run's state record holds `completed`, `failed` or `stopped` (`state-readers.ts:226`), `orchestrate` MUST print the last `[DIGEST]` line of the pipeline log verbatim (`digestLineOfThePipeline`, `:216-235`; F100-FR-180) once, and exit by the exit map of §R.7 (`spec 123 :259`; `EXIT_MAP`, `supervisor/verbs.ts:256-266`): `completed` 0, `stopped` 2, `failed` 22, `lock-conflict` 24, `supervision-expired` 5, `unknown-terminal` 3, any other status 1. The verb MUST add no key to the digest and impute no value.
  - origin: F100-FR-180; F123-FR-037; F123-FR-043
  - disposition: composed
  - test: PT-158-032; PT-158-033
  - divergence: DV-158-06 — a `stopped` run makes `orchestrate` exit 2 (§R.7) where the root itself exits 22 (`exitCodeForState`, `executor/exit.ts:40`)

### The runtime root's loop

- **F158-FR-015**: The runtime root MUST read `relaunch.owner` through `resolveRelaunchOwner` (`owner.ts:32-38`) instead of pinning `"root"` (`pipeline-main.ts:241`), record it in the supervision record (`ownerRecordForRun`, `:61-66`), and enter `runRootSupervisionLoop` (`root-relaunch.ts:216-225`) around the stage loop only for `root`; for `supervise` it MUST take the pipeline code at a failed stage as today (`:275`). The root MUST feed the loop the engine's terminal record of the failed stage instead of `readTerminal: () => null` (`:267`), so that R-14 to R-16 and R-24 decide on `retryable`, `blocked` and the child exit (F123-FR-042; `relaunch-root.table.json:208-254`, `:356`). Every decision MUST be recorded as the loop records it (`recordDecision`, `root-relaunch.ts:235`, `:258`; events `supervisor.observed` and `supervisor.relaunch` with the rule id and the table version, F123-FR-029/033). No exit code, stop reason or run state is added.
  - origin: F123-FR-027; F123-FR-029; F123-FR-030; F123-FR-042; F123-FR-033
  - disposition: composed
  - test: PT-158-034; PT-158-035; PT-158-036
  - divergence: none

- **F158-FR-016**: Under the loop the budget MUST be the contract's within the user ceilings: default 2, at most 5 (`budget.ts:23`, `:26`; F123-FR-031); a quota pause spends none; counts survive a relaunch. A hold MUST park the run in `relaunching` without spending the budget until the inbox request `hold-relaunch` lifts it or the deadline passes (`root-relaunch.ts:257-268`; F123-FR-032); what `orchestrate` offers for hold and release follows CQ-158-03. A relaunch MUST do what F123-FR-033 states: end every owned process, wait the declared backoff, mint a new identity, start a fresh session, re-enter the entry after the lock.
  - origin: F123-FR-031; F123-FR-032; F123-FR-033
  - disposition: composed
  - test: PT-158-037; PT-158-038
  - divergence: none

- **F158-FR-017**: Under `SPECSTRIDE_PROFILE=parity` `orchestrate` MUST print no line on any compared stream: derive prints nothing (`derive.ts:655`), the judgment line is a product line (`lines.ts:88-94`, `:129-131`), and the refusal of the unnamed harness (row 47: `unset`, DV-096) goes to standard error as the library writes it (CQ-158-04). The root MUST honour `supervise` (row 14, DV-074) and enter no loop. The oracle MUST pass before and after the root wiring; FX-35 and FX-36 are the reference (S2).
  - origin: F141-FR-004; F100-FR-176
  - disposition: composed
  - test: CT-158-002 (the parity profile over the verb's refusals); CT-158-003 (the oracle before and after)
  - divergence: none

### The surface, the tests, the rebrand

- **F158-FR-018**: The module `commands/orchestrate.ts` MUST own no rule: it dispatches to the library functions, resolves the roots through the router's control plane and the layout, prints what each stage prints, and reaches `@specstride/pipeline`, `@specstride/runtime` and `@specstride/learning` by relative source path only (`handlers.ts:52-55`; LR-1, `architecture.md:90`). Every import loads lazily; nothing static is added to `route.ts` or `verbs.ts`; cold start stays at or below 150 ms p90 (F119-FR-015). Tests run at three levels with a stub harness on `PATH` and the environment scrubbed of `SPECSTRIDE_*` and `XDG_*`; their names start with the requirement id; one test proves that `orchestrate` cannot reach the handshake with a failing check; the oracle runs as its own check before and after the root wiring.
  - origin: F100-FR-003; F119-FR-015; L-R4g
  - disposition: composed
  - test: CT-158-004 (`check:imports`, the budget suite); PT-158-026
  - divergence: none

- **F158-FR-019**: The rebrand MUST be recorded in `docs/ecosystem/consolidation.md`: a glossary row (§1) whose term is **pipeline**, saying that `specstride orchestrate` is the native spelling of what "mixture-of-loops" named and that the host skill `specstride-run` is the skill (row 46, `:107`); and a divergence register row (§6, `:849`) with the id the owner assigns after reconciling DV-120 against `register-map.json` (`:1048`). Neither row renames a carrier.
  - origin: F100-FR-176 (an intended difference is a register row); ruling 2; ruling 6
  - disposition: decided
  - test: CT-158-005 (a static test pins both rows by their text)
  - divergence: none

- **F158-FR-020**: The legacy-name rule of `product-rules-packaging.ts` MUST name the old brand: `checkNoAsIsStateDirectory` (`:109-153`) MUST also report a file under `packages/` or `tools/` (`:97-101`) that carries `mixture-of-loops` as a word or `MOL-`/`MOL_` as a name, unless the file is on an explicit allow-list of the as-is carriers (CQ-158-01): the oracle (the prefix `packages/oracle/`: 662 of the 689 files under `packages/` and `tools/` that carry the old brand), and the twenty-one files outside `/test/`, `/tests/`, `/fixtures/` and `/old/` that carry it at the commit read: `packages/contracts/data/{layout-old-side,normalization,line-grammar}.json`, `packages/spec-formats/src/{adapters/native,model}.ts`, `packages/pipeline/src/contract/{commands/exit-codes,commands/lines,validate/rules}.ts`, `packages/cli/src/{contract-derive.ts,commands/supervise.ts}`, `packages/kernel/src/hasher/index.ts`, `packages/config/data/alias-table.json`, `packages/pipeline/src/supervisor/{lines,verbs,mode}.ts`, `packages/pipeline/src/launch-checks/checks.ts`, `packages/learning/src/{retro,selector}.ts`, `packages/contracts/src/grammar/line-keys.ts` and `packages/observability/{data/projection/projection-table.tsv,src/projection/pipeline-files/index.ts}` (the list is what `git grep -l -E 'mixture-of-loops|\bMOL[-_]' -- packages tools` prints outside those directories at the commit read). No carrier is renamed in 158; the tracked `.mixture-of-loops/{154,155}` stays where it is (outside `packages/`, which the rule does not walk).
  - origin: F100-FR-026; F110-FR-020
  - disposition: amends the static rule of F100-FR-026 (it names the legacy `.sh`/`.py` names and the as-is placeholders today, `:64-73`, `:119-136`; the old brand is added)
  - test: CT-158-006 (a finding for a planted carrier outside the list; none for the list)
  - divergence: none

## Clarifications

Open; work proceeds on the recommended answer. The owner answers them in one round.

| # | Question | A | B | C | Recommended | Anchors | Status |
|---|---|---|---|---|---|---|---|
| CQ-158-01 | How does the legacy-name rule treat the files that legitimately carry the old brand? | Name the old brand with an explicit allow-list of the carriers; rename none in 158 (F158-FR-020) | Rename the carriers behind the parity projection's vocabulary | Defer the rule to the PR that renames the host skills | **A** | F100-FR-026; F110-FR-020; `line-keys.ts:141`; `retro.ts:56`; L-R4h, L-R4i | answered A 2026-12-14 (the owner; recorded in packages/contracts/data/rulings-158.json) |
| CQ-158-02 | What may `orchestrate --dry-run` write, given that derive always writes the draft? | Promise "writes nothing" by running the exchange in memory | Promise "writes only the draft and the completion's verification-commands documents, at derive's names"; no promote, render, launcher, launch record, handshake or comment record (F158-FR-010) | Refuse `--dry-run` when a harness is named | **B** | XV `:406-407`; F107-FR-033; F154-FR-010; `derive.ts:7-8, 897, 497-510`; S1 | answered B 2026-12-14 (the owner; recorded in packages/contracts/data/rulings-158.json) |
| CQ-158-03 | With the `supervise` sub-verbs not carried, how does a consumer hold and release a root relaunch under `orchestrate`? | `orchestrate --hold` / `--release` write the inbox request of F123-FR-032; amend F123-FR-032's writer | Carry `supervise hold` and `supervise release` into 158 | Neither: a held relaunch waits to the deadline | **B** | F123-FR-032; `hold.ts:10, 123-129`; `root-relaunch.ts:257-268`; L-R2e | answered B 2026-12-14 (the owner; recorded in packages/contracts/data/rulings-158.json) |
| CQ-158-04 | Under `parity` the verb has no named harness: what does `specstride orchestrate` do there? | Refuse with the key named, exit 2, nothing on a compared stream | Refuse as unknown subcommand, exit 1 | Derive without judgment and stop, exit 20 | **A** | XVIII `:453-456`; row 47 (DV-096); `delegate.ts:158-167`; F119-FR-003 | answered A 2026-12-14 (the owner; recorded in packages/contracts/data/rulings-158.json) |
| CQ-158-05 | Must a delegation's `completion` call record the harness version, as a pass does under X? | Yes, from the registry, amending F107-FR-011's record | No: X binds passes; the id and the route are 107's record | Yes, but `null` where the adapter has no pin | **C** | X `:328-329`; XI `:344`; `delegate.ts:17-20, 202-210`; F123-FR-043 | answered C 2026-12-14 (the owner; recorded in packages/contracts/data/rulings-158.json) |
| CQ-158-06 | No adapter implements `complete` and no product code builds a `HarnessRegistryPort`: how does the delegation reach a harness? | Implement `complete` in the dsh adapter first (it declares its levels at registration, `levels.ts:11-16`); `orchestrate` lands after | The composition root builds the port: `holds` over the resolved registry; `completion` over the harness port's `complete` operation (`port.ts:233`, terms gate `:105`) backed by a one-shot pass of the named harness's `startPass` door with a fresh session, the prompt framed as data, the output cut at `outputCap` and read as a choice id | The port is a test double only in 158; the verb refuses `harness-not-in-registry` until an adapter lands | **B** | `ports.ts:130-139`; `port.ts:18-27, 105, 233, 239`; `adapter-dsh/src/start-pass/index.ts`; `delegate.ts:140-220` | answered B 2026-12-14 (the owner; recorded in packages/contracts/data/rulings-158.json) |
| CQ-158-07 | Which id does the rebrand's divergence register row take? | The next id after the owner reconciles DV-120 against `register-map.json` (DV-122) | DV-121 now, before the reconciliation | No register row; the glossary row alone | **A** | `consolidation.md:849, 1019, 1048`; XVIII `:459-460` | answered A 2026-12-14 (the owner; recorded in packages/contracts/data/rulings-158.json) |
| CQ-158-08 | `SPECSTRIDE_HARNESS` has no row in the alias table: does 158 add one? | Yes: a row aliasing `derive.judgment.harness` at rank 4, since `orchestrate` is the first reader | No: the variable stays documented in `harnessNameFrom` only | Drop the environment source from `orchestrate` until a row exists | **A** | `delegate.ts:96, 103-104`; `alias-table.json` (0 hits); L-T15; F110-FR-020 | answered A 2026-12-14 (the owner; recorded in packages/contracts/data/rulings-158.json) |
