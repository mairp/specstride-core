# Implementation Plan: The verb `orchestrate`, composed (feature 158)

**Branch**: `feat/158-orchestrate-composed` | **Date**: 2026-12-15 | **Spec**: `specs/158-orchestrate-composed/spec.md`
**Input**: the owner's rulings of 2026-12-14/15 (`prompts/158-orchestrate-composed/README.md`), the eight answered clarifications (`packages/contracts/data/rulings-158.json`), `constitution-grounding.md`, `research.md`, the code of the worktree at `9405e832`.

## Summary

The pieces exist and nothing connects them: `delegateBatch` is imported by no product file and writes nothing, no product code builds a `HarnessRegistryPort`, the learning port and the ceilings reach none of the three contract commands, `launchCommand` launches the newest pipeline and returns no run id, and the runtime root pins `relaunchOwner: "root"` with `readTerminal: () => null`. This feature composes them: one verb module that calls the library functions in order and owns no rule, three small builders in the composition root (the registry port, the learning port, the configuration reading), one seam and two fields in `launch.ts`, the root's reading of `relaunch.owner` and its loop call, and the record (two data rows, the alias row, the legacy-name rule, the docs). Ten files change in `packages/cli`, four are added there, three files change in `packages/pipeline`, `adapter-dsh`, `testkit`, `config` and `contracts`, and ten test files prove it.

## Technical Context

- **Language**: TypeScript (Node ≥ 22, ESM, `verbatimModuleSyntax`, `isolatedModules`), no new dependency, no new package, no `package.json` change.
- **The pieces reused**, each with its path: `derive` (`pipeline/src/contract/commands/derive.ts:673`), `delegateBatch`, `harnessNameFrom` (`pipeline/src/contract/judgment/delegate.ts:140`, `:93`), `validateContract` (`commands/validate.ts:62`), `renderContract`, `launcherPathUnderState` (`commands/render.ts:72`, `:200`), `contractId`, `resolveFeatures` (`contract/inventory/features.ts`), `contractStateName`, `physicalPathOfLogicalName` (`contract/layout.ts:23`, `:42`), `launchCommand` and its injected `handshake` (`cli/src/commands/launch.ts:359`, `:271`), `runLaunchChecks` (`pipeline/src/launch-checks/checks.ts:370`), `workspaceLockState` (`launch-checks/lock-state.ts:88`), `runWait` (`cli/src/status/wait.ts:283`), `digestLineOfThePipeline`, `controlPathOf` (`cli/src/status/state-readers.ts:216`, `:44`), `EXIT_MAP` (`pipeline/src/supervisor/verbs.ts:256`), `createRegistry` (`harness/src/registry/registry.ts:186`), `resolveReference` (`registry/resolve.ts:40`), `createHarnessPort` (`harness/src/port/port.ts:239`), `dshStartPass` (`adapter-dsh/src/start-pass/index.ts:206`), `makeEvaluate`, `defaultTier` (`policy/src/terms/table.ts:221`, `:276`), `gateEntry` (`policy/src/terms/gate.ts:159`), `deriveLearningBlock`, `validateLearningBinding`, `learningDecisionsLogicalName` (`learning/src/binding.ts:224`, `:325`, `:66`), `loadConfigFiles`, `resolveConfiguration` (`config/src/load/files.ts:463`, `merge.ts:575`), `resolveRelaunchOwner`, `ownerRecordForRun` (`pipeline/src/relaunch/owner.ts:32`, `:61`), `runRootSupervisionLoop`, `budgetFromContract`, `loadRootTable` (`relaunch/root-relaunch.ts:216`, `budget.ts:153`, `root-table.ts:151`), `readTerminalRecord` (`pipeline/src/executor/outcome.ts:34`), `resolveHoldVerb` (`relaunch/hold.ts:126`), `superviseCommand` (`cli/src/commands/supervise.ts:209`).
- **Target platform**: Linux and macOS.
- **Pinned install**: `specstride@0.1.0` at `/usr/lib/node_modules/specstride` is not touched by any task; the build is exposed through `SPECSTRIDE_BIN` and the shim `specstride-dsh` (`/usr/bin/specstride-dsh`).

## Constitution Check

Checked against v3.0.3 in `constitution-grounding.md`: 13 principles apply, 7 are unchanged, none is deviated from, and Principles II, III and XVIII are not touched. The feature enters one closed set: a command row of annex G §G.1 and §G.4 (`verbs.ts`, `cli-protocol.json`, `specs/100-specstride/annexes/G-cli.md`), with the protocol integer at 1 (F100-FR-170). It adds no exit code, stop reason, run state or product line; its output is what the stages already print. The six divergences from the sources are DV-158-01 (a valueless flag exits 127), DV-158-02 (a held lock refuses 24), DV-158-03 (completion runs in the delegated call), DV-158-04 (ceilings reach validate only), DV-158-05 (a dry run leaves the draft and the completion's documents), DV-158-06 (`stopped` exits 2). Under `parity` the verb prints nothing on a compared stream and the root honours `relaunch.owner: supervise` (row 14, DV-074). Two clarifications widen the plan beyond stage 2's reading: CQ-158-03 = B carries `supervise hold` and `supervise release` (a route for two sub-verbs of a row §G.1 already holds), and CQ-158-08 = A adds one alias row, which amends the alias contract of 110 (`specs/110-config-and-terms/contracts/alias-table.tsv`, 159 rows).

## Project Structure

### Documentation (this feature)

```text
specs/158-orchestrate-composed/
├── spec.md                  # 21 requirements, 7 stories, 8 clarifications answered
├── constitution-grounding.md
├── research.md
├── plan.md                  # this file
└── tasks.md                 # T001–T046
```

### Source code additions

```text
packages/cli/src/
├── commands/orchestrate.ts           # T006–T008, T018, T019, T023, T031 — the composition of the verb
├── engine/harness-registry-port.ts   # T014 — the registry port the delegation receives
└── engine/learning-port.ts           # T012 — the learning binding port the three commands receive
```

### Source code modifications

```text
packages/cli/src/
├── router/verbs.ts                   # T001 — the row `orchestrate`
├── router/route.ts                   # T004, T033 — the route of `orchestrate`; `supervise hold|release`
├── engine/handlers.ts                # T005, T034 — orchestrateHandler; superviseHandler
├── engine/loop-config.ts             # T011 — settingOf
├── commands/launch.ts                # T021 — the pipelineId seam; pipelineId and runId in the result
├── commands/supervise.ts             # T035 — hold and release over resolveHoldVerb
└── runtime-root/pipeline-main.ts     # T026–T028 — relaunch.owner read and recorded; the loop called
packages/pipeline/src/contract/commands/derive.ts   # T016 — delegateTheNextBatch
packages/pipeline/src/contract/inventory/candidates.ts # T010 — the phase map under phase_map
packages/adapter-dsh/src/descriptor/index.ts        # T013 — dshRegistryEntry
packages/testkit/src/static/product-rules-packaging.ts  # T037 — the old brand and its allow-list
packages/contracts/data/cli-protocol.json            # T002 — the row `orchestrate`
specs/110-config-and-terms/contracts/alias-table.tsv  # T041 — the row SPECSTRIDE_HARNESS
specs/100-specstride/annexes/G-cli.md                # T039 — the rows of §G.1 and §G.4
docs/ecosystem/consolidation.md                      # T039 — the glossary row and the register row
README.md                                            # T043 — the verb line
```

### Test additions

```text
packages/cli/test/
├── commands/orchestrate-mount-158.test.ts        # T009, T020 — the route, the reader, the guards, derive to render
├── commands/orchestrate-launch-158.test.ts       # T024 — the launch over launchCommand, the checks, the handshake
├── commands/orchestrate-supervise-158.test.ts    # T032 — the foreground loop, the digest, SIGINT
├── commands/supervise-hold-158.test.ts           # T036 — hold and release
├── engine/harness-registry-port-158.test.ts      # T015 — the port over a stub pass
├── runtime-root/pipeline-main-relaunch-158.test.ts  # T029 — the root's loop
├── contract-derive-158.test.ts                   # T010 — the inventory record beside a document
└── docs/rebrand-158.test.ts                      # T040 — the two rows by their text
packages/pipeline/test/contract/delegate-next-batch-158.test.ts   # T017
packages/adapter-dsh/test/descriptor-registry-entry-158.test.ts   # T013
```

Also extended: `packages/cli/test/contract-launch-wiring.test.ts` (T022), `packages/contracts/test/protocol.test.ts` (T003), `packages/testkit/test/product-rules.test.ts` (T038), `packages/config/tests/parity/alias.test.ts` (T042).

## Design Decisions

- **D-158-01 — The orchestration is a command module that composes; the router routes it before the inspection parsers.** `commands/orchestrate.ts` dispatches to the library functions, resolves the roots through `call.controlPlane` and the layout, prints what each stage prints, and reaches `@specstride/pipeline`, `@specstride/runtime` and `@specstride/learning` by relative path, loaded inside the handler (`engine/handlers.ts:52-55` is the pattern; LR-1). F158-FR-002 makes the verb read its arguments itself, so `route.ts` branches on `orchestrate` where it branches on `reverse` (`:309`), before `parseInspectArgs` (`:319`); otherwise the front door would answer `--help` with the default usage and the 127 would be the router's.
- **D-158-02 — Five library calls in one process, and one new export for the exchange.** `derive` (`derive.ts:673`), then a new exported `delegateTheNextBatch` of the same module, then `validateContract` twice and `renderContract`, then `launchCommand`. The export is needed because the plain draft carries no `inventory.judgment` (the first `--next-batch` writes it, `derive.ts:545-558`), because `delegateBatch` writes nothing and discards the completion (`delegate.ts:212-218`), and because `runTheCompletion` and `writeExchangeDraft` are private (`derive.ts:476`, `:255`). `delegateTheNextBatch(input: DeriveArgs, draft, harnessPort, harnessName)` serves the first batch through `serveNextBatch` when the draft holds no judgment, calls `delegateBatch`, writes the answered draft back at `input.output` (or runs `runTheCompletion` when `completed`), and returns the `[SPECSTRIDE-JUDGMENT]` line with `delegated=delegated-harness`, empty under `parity` (`:655`). The library keeps the write; the verb keeps no copy of it (F158-FR-006).
- **D-158-03 — The registry port is built in the composition root over the harness port, as CQ-158-06 rules.** `engine/harness-registry-port.ts:buildHarnessRegistryPort({ profile, pass, termsGate? })` returns the `HarnessRegistryPort` of `pipeline/src/contract/ports.ts:130`: `holds(id)` is `resolveReference(createRegistry({ profile, sources: [() => [dshRegistryEntry()]] }), id).ok` (`registry.ts:186`, `resolve.ts:40`; under `parity` the profile's stub entries are registered first, `registry.ts:192`), and `completion(request)` is `createHarnessPort({ adapter, timeLimits, termsGate }).complete(request)` (`port.ts:249`; the gate is asked before the call at `:165`). The adapter's `complete` is the one-shot pass: `dshStartPass` with `session: { kind: "fresh" }`, the prompt framed as data by `completionRequestOf` (`delegate.ts:110`), the reply read after `ended`, cut at `outputCap` bytes; the first line, trimmed, is the choice id when it is one of `choiceIds`, else `""`, which `delegateBatch` refuses as `harness-failed` (`delegate.ts:188`). The dsh entry is declared by its adapter (`adapter-dsh/src/descriptor/index.ts:dshRegistryEntry`, over `loadedDshDescriptor`), so the verb names no harness. The gate handed to the port is `gateEntry(makeEvaluate(), { provider, authTier, audience })` of `policy/src/terms` (`gate.ts:159`, `table.ts:221`), the audience from `distribution.audience`; a refused decision degrades the call (`port.ts` "Failure of an implementation"), never a bypass (F147-FR-006). The verb's tests inject `pass` and `termsGate`.
- **D-158-04 — `launchCommand` is reused through its seams, with one seam and two fields added.** `LaunchCommandDeps.pipelineId` (`launch.ts:268`) replaces `newestPipelineId` in both the dry-run branch (`:390`) and the run branch (`:440`); `launch` passes nothing and keeps its default. `LaunchCommandResult` gains `pipelineId` and `runId` (`:293`, the id minted at `:495`), so the supervision reads the run it launched (F158-FR-011). `orchestrate` re-implements none of the six checks: it hands `controlRoot`, `workspaceRealPath`, `pipelineId` and, in tests, `handshake` and `launchCheckContext` (`:271`, `:289`). The terms gate is evaluated where it is today — before every harness-port call — and nowhere on `launch`'s path (`launch.ts`, `launch-handshake.ts`, `launch-checks/`: 0 hits for "terms").
- **D-158-05 — The foreground loop polls through `runWait` and prints only what it prints.** `superviseStep` builds the `WaitOptions` `waitHandler` builds (`handlers.ts:264-277`) with `write` on `call.io.out`, and repeats `runWait(["--until-change", "--cursor", token], …)` (`wait.ts:283`, the token of the previous call) until `digestLineOfThePipeline` answers a line (`state-readers.ts:216`, only for `completed`, `failed`, `stopped`) or the wall clock passes `supervise.wallClockSec`. One status line per change is `runWait`'s own guarantee (`wait.ts:364-372`); the digest is printed once and the exit is `EXIT_MAP[state]` (`supervisor/verbs.ts:256-266`). `SIGINT` ends the verb with 130 and `interrupted` and touches no record: the verb writes no state file and the root is detached (F122-FR-001).
- **D-158-06 — The root reads `relaunch.owner`, records it, and enters the loop only for `root`.** `pipeline-main.ts` reads the key through `settingOf` (D-158-07) and `resolveRelaunchOwner` (`owner.ts:32`); an unknown value is written to standard error and ends the root with 2 before the lock; `emptySupervisionRecord` receives `ownerRecordForRun(owner).relaunchOwner` instead of the literal `"root"` (`:241`). For `root` the stage loop becomes the `firstPass` and the `enterPipeline` of `runRootSupervisionLoop` (`root-relaunch.ts:216`): the loop resumes completed stages by postconditions (`stage-loop.ts:283-294`), so re-entering is a second `runStageLoop` over the same state file; `endOwnedProcesses` is a no-op (the stage child has ended, `stage-loop.ts:306-316`), `startEngine` records the fresh start (the runner starts a fresh child per stage), the budget is `budgetFromContract` over the contract, the table is `loadRootTable()`, the hold request path is `inbox:hold-relaunch`. `readTerminal` becomes `readTerminalRecord(controlPathOf(place, "run:<runId>:terminal", …))` (`outcome.ts:34`, `state-readers.ts:44`), so R-14 to R-16 and R-24 can fire. Under `parity` the key reads `supervise` (`catalogue-data.ts:2086-2093`), so the root takes today's path and no golden changes.
- **D-158-07 — One reader for the settings the verb and the root need; the learning port is built in the composition root.** `loop-config.ts:settingOf(input, key, scope)` reads the merged configuration as `proposerNameOf` does (`:67-93`) — `scope: "user"` reads the user file alone (the harness, F158-FR-007: the catalogue row has no layer P), `"merged"` reads user, project and environment with the alias table (the ceilings, `learning.mode`, `relaunch.owner`). `engine/learning-port.ts:buildLearningPort({ root, slug, learningMode })` returns the `LearningBindingRulesPort` (`ports.ts:185`) over `deriveLearningBlock` and `validateLearningBinding` (`binding.ts:224`, `:325`), the decisions file resolved by `learningDecisionsLogicalName(slug)` (`:66`) under `root`; `@specstride/learning` is outside the pipeline layer's `mayImport`, so the builder belongs in the CLI. The ceilings `supervise.maxRelaunches` and `supervise.wallClockSec` go to `validateContract` only (`ValidateArgs.ceilings`, `validate.ts:44`); `derive` and `renderContract` take none (`derive.ts:673`, `render.ts:72-75`; DV-158-04).
- **D-158-08 — The dry run stops after validate and hands the plan to `launchCommand`.** `--dry-run` runs derive, judge and `validateContract` without `promote`, then `launchCommand` in the mode `dry-run` with `deps.pipelineId`, which prints the bytes `launch --dry-run` prints and writes nothing (`launch.ts:375-431`); promote, render, the handshake and the loop are never called (F158-FR-010; DV-158-05).
- **D-158-09 — The reader's defaults and refusals.** `--repo` defaults to `call.workdir`, passed explicitly; a value-taking flag without a value exits 127 (`inspect-args.ts:17`); an unknown flag, a second positional or none prints the verb's usage line on standard error and exits 2; `--help` prints it on standard output and exits 0. The two guards run before any write: `--repo` and the feature directory must exist (2, the messages of F107-FR-002), a held live lock refuses 24 naming `specstride wait` (DV-158-02), a missing `spec.md`, `plan.md` or `tasks.md` is named (2).
- **D-158-10 — The legacy-name rule names the old brand with an explicit allow-list.** `product-rules-packaging.ts:checkNoAsIsStateDirectory` (`:109`) reports a file under `packages/` or `tools/` carrying `mixture-of-loops` or `MOL-`/`MOL_` outside `/test/`, `/tests/`, `/fixtures/`, `/old/`, unless it is in `OLD_BRAND_CARRIERS`: the prefix `packages/oracle/` and the twenty-one files F158-FR-020 enumerates (the nineteen it named at first, plus `packages/contracts/data/line-grammar.json` and `packages/observability/data/projection/projection-table.tsv`, which the rule's own pattern finds on 2026-12-15). No carrier is renamed (CQ-158-01 A).
- **D-158-11 — The record: two rows, an alias row, a route for hold and release.** Glossary row 12 (`consolidation.md:58`) is extended with the sentence that `specstride orchestrate` is the native spelling of what "mixture-of-loops" named; the register (§6) gains a row whose id cell reads `DV-nnn (assigned by the owner after the reconciliation of DV-120; CQ-158-07 A)`, pinned by its text and never by an id this feature assigns. `SPECSTRIDE_HARNESS` enters the alias contract as a row aliasing `derive.judgment.harness` (CQ-158-08 A); `alias-table.json` is the generator's output (`node packages/config/tools/alias-table-gen.ts`). `supervise hold` and `supervise release` reach `superviseCommand` through a route that accepts only those two words (CQ-158-03 B); the other sub-verbs stay unrouted as the spec says.
- **D-158-12 — No cold-start test exists; the budget is pinned structurally and measured once.** `grep` finds no test of the 150 ms p90 budget in the tree (F119-FR-015 is enforced by `check:imports` and review). The mount test asserts that `route.ts`, `verbs.ts` and `usage.ts` import statically nothing but one another, and the last phase measures `--protocol` thirty times and records the p90 in the Debug Log.
- **D-158-13 — The inventory record speaks the schema's names.** `verificationDocumentRecord` (`pipeline/src/contract/inventory/candidates.ts:227-262`) returns the phase map of a verification-commands document under `phases`, and the inventory schema names it `phase_map` (`pipeline/src/contract/schemas/inventory.schema.json`, `verification_documents.items.properties`); one composed schema is the validator (F107-FR-012), so `contract validate` refuses every draft derived beside a document (found on 2026-12-15: `/inventory/verification_documents/0: must NOT have additional properties`). The key is renamed on the writer's side, because the schema is the contract (F107-FR-004), and no reader uses the old name.

## Change Map

| Requirement | File | Symbol | Test |
|---|---|---|---|
| F158-FR-001 | `router/verbs.ts`, `router/route.ts`, `engine/handlers.ts`, `contracts/data/cli-protocol.json` | `VERBS` (row), `dispatch`, `composedHandler`, `orchestrateHandler`, `commands` (row) | PT-158-001, PT-158-039, CT-158-001 |
| F158-FR-002 | `commands/orchestrate.ts` | `ORCHESTRATE_USAGE`, `parseOrchestrateArguments` | PT-158-002 to PT-158-004 |
| F158-FR-003 | `commands/orchestrate.ts` | `refusalBeforeAnyWrite` | PT-158-005 to PT-158-007 |
| F158-FR-004 | `commands/orchestrate.ts` | `deriveAndJudge`, `launchStep` | PT-158-008, PT-158-009 |
| F158-FR-005 | `commands/orchestrate.ts` | `deriveAndJudge` | PT-158-010 |
| F158-FR-006 | `pipeline/.../derive.ts`, `commands/orchestrate.ts` | `delegateTheNextBatch`, `deriveAndJudge` | PT-158-011 to PT-158-013 |
| F158-FR-007 | `engine/harness-registry-port.ts`, `engine/loop-config.ts`, `adapter-dsh/.../descriptor/index.ts` | `buildHarnessRegistryPort`, `settingOf`, `dshRegistryEntry` | PT-158-014 to PT-158-017, PT-158-042 |
| F158-FR-008 | `engine/learning-port.ts`, `commands/orchestrate.ts` | `buildLearningPort`, `validatePromoteRender` | PT-158-018, PT-158-019 |
| F158-FR-009 | `commands/orchestrate.ts` | `validatePromoteRender` | PT-158-020, PT-158-021 |
| F158-FR-010 | `commands/orchestrate.ts` | `validatePromoteRender`, `launchStep` | PT-158-022, PT-158-023 |
| F158-FR-011 | `commands/launch.ts`, `commands/orchestrate.ts` | `LaunchCommandDeps.pipelineId`, `LaunchCommandResult`, `launchCommand`, `launchStep` | PT-158-024 to PT-158-027 |
| F158-FR-012 | `commands/orchestrate.ts` | `launchStep` | PT-158-028 |
| F158-FR-013 | `commands/orchestrate.ts` | `superviseStep` | PT-158-029 to PT-158-031 |
| F158-FR-014 | `commands/orchestrate.ts` | `superviseStep` | PT-158-032, PT-158-033 |
| F158-FR-015 | `runtime-root/pipeline-main.ts` | `main`, `relaunchPortsOf` | PT-158-034 to PT-158-036 |
| F158-FR-016 | `runtime-root/pipeline-main.ts`, `commands/supervise.ts` | `relaunchPortsOf`, `superviseCommand` (hold, release) | PT-158-037, PT-158-038, PT-158-040 |
| F158-FR-017 | `runtime-root/pipeline-main.ts` | `main` (the owner read) | PT-158-036, CT-158-002, CT-158-003 |
| F158-FR-018 | `commands/orchestrate.ts`, `engine/harness-registry-port.ts` | `orchestrateCommand` | CT-158-004, PT-158-026 |
| F158-FR-019 | `docs/ecosystem/consolidation.md` | row 12, the register row | CT-158-005 |
| F158-FR-020 | `testkit/src/static/product-rules-packaging.ts` | `OLD_BRAND_CARRIERS`, `checkNoAsIsStateDirectory` | CT-158-006 |
| F158-FR-021 | `pipeline/src/contract/inventory/candidates.ts` | `verificationDocumentRecord`, `VerificationDocumentRecord` | PT-158-043 |

## Verification declared per phase

The verification of this feature is declared in **`specs/158-orchestrate-composed/verification-commands.json`**,
the document the derivation reads beside the feature directory
(`packages/pipeline/src/contract/inventory/verification-source.ts:discoverDeclaredCommands`,
`:112-141`). It is the product's own source of declared commands (constitution XIV; F107-FR-008),
and it is written to satisfy three rules that source enforces:

- **A declared command is a fixed argument list with no shell** (`argvOfLine`, `:64-72`;
  `FIXED_SPAWN_OPTIONS.shell is false`): no `cd … && …`, no redirection, no variable.
- **A command's `cwd` is absolute or absent** (`packages/verification/src/plan/validate.ts:118-119`).
  Every command below omits it and so runs at the workspace root; the document stays portable.
- **The tests of this repository run through the isolator** (`tests/isolate.ts:1-13`: as root they
  signal process groups and must own a PID namespace), so each test command is
  `node tests/isolate.ts node --test <files>` from the root. A glob in that list is `node --test`'s
  own, never a shell's.

The multi-line `bash` blocks of the first draft of this plan were filed by the derivation as shell
candidates only (`classification: candidate-only`): one-line `bash` blocks inside a phase of
`tasks.md` declare at most one command per phase with a 600 s limit (`:143-171`), and `npm test`
takes longer than that. The document declares nineteen commands.

| Phase | Id | Command, as declared | Limit |
|---|---|---|---|
| 1 | `phase-1-verb-answers` | `node tests/isolate.ts node --test "packages/cli/test/commands/orchestrate-*.test.ts" "packages/cli/test/router/verbs.test.ts" "packages/contracts/test/protocol.test.ts" "packages/contracts/test/rulings-158.test.ts"` | 900 s |
| 2 | `phase-2-derives-natively` | `node tests/isolate.ts node --test "packages/cli/test/commands/orchestrate-*.test.ts" "packages/cli/test/engine/harness-registry-port-158.test.ts" "packages/pipeline/test/contract/delegate-next-batch-158.test.ts" "packages/adapter-dsh/test/descriptor-registry-entry-158.test.ts"` | 900 s |
| 2 | `phase-2-typecheck` | `npm run typecheck:src` | 1,200 s |
| 2 | `phase-2-inventory-record` | `node tests/isolate.ts node --test "packages/cli/test/contract-derive-158.test.ts"` | 900 s |
| 3 | `phase-3-launches` | `node tests/isolate.ts node --test "packages/cli/test/commands/orchestrate-*.test.ts" "packages/cli/test/contract-launch-wiring.test.ts"` | 900 s |
| 3 | `phase-3-import-boundary` | `npm run check:imports` | 600 s |
| 4 | `phase-4-oracle-golden` | `node tests/isolate.ts node --test "packages/oracle/test/golden/golden.test.ts"` | 900 s |
| 4 | `phase-4-supervise-and-the-root-loop` | `node tests/isolate.ts node --test "packages/cli/test/commands/orchestrate-*.test.ts" "packages/cli/test/runtime-root/pipeline-main-relaunch-158.test.ts" "packages/cli/test/runtime-root/pipeline-main.test.ts"` | 900 s |
| 5 | `phase-5-the-record` | `node tests/isolate.ts node --test "packages/cli/test/commands/orchestrate-*.test.ts" "packages/cli/test/commands/supervise-hold-158.test.ts" "packages/cli/test/docs/rebrand-158.test.ts" "packages/testkit/test/product-rules.test.ts" "packages/config/tests/parity/alias.test.ts" "packages/config/tests/unit/alias-table.test.ts"` | 900 s |
| 5 | `phase-5-lint` | `npm run lint` | 900 s |
| 5 | `phase-5-format` | `npm run format:check` | 900 s |
| 6 | `phase-6-typecheck` | `npm run typecheck:src` | 1,200 s |
| 6 | `phase-6-lint` | `npm run lint` | 900 s |
| 6 | `phase-6-format` | `npm run format:check` | 900 s |
| 6 | `phase-6-import-boundary` | `npm run check:imports` | 600 s |
| 6 | `phase-6-whole-suite` | `npm test` | 2,400 s |
| 6 | `phase-6-end-to-end` | `npm run test:e2e` | 2,400 s |
| 6 | `phase-6-pack` | `npm run pack:release` | 900 s |
| 6 | `phase-6-packed-cli-answers` | `specstride-dsh orchestrate --help`, with `SPECSTRIDE_BIN=packages/cli/.build/pack/bin/specstride` in its environment (the staging tree the packer names in its `packed … from` line) | 120 s |

Every command exists at the commit read or is created by a task of its own phase; each is hermetic
and calls no model. The `**Checkpoint**` lines of `tasks.md` are the same commands spelled for a
person's shell; the document is what the engine runs. Measured on the untouched tree on 2026-12-15
(`9405e832`): `typecheck:src` 283 s, `lint` 78 s, `format:check` 107 s, `check:imports` 10 s,
`npm test` 621 s, all green; and the root-level forms were run once each and passed
(`reverse-mount-156` 17 tests, the contracts pair 11, the oracle golden file 16, one pipeline and
one adapter file 10). The whole suite and the end-to-end check belong to phase 6 only.

## Risks / Trade-offs

| Risk | Mitigation |
|---|---|
| No adapter declares a registry entry for the harness a consumer names; `holds` refuses `harness-not-in-registry` | The honest state CQ-158-06 asks for: the refusal names the key; the dsh entry is declared by its adapter (T013); the verb adds no name |
| The one-shot pass answers prose, not a choice id | The reply's first line must be one of the item's choices or the batch refuses `harness-failed` and records nothing (`delegate.ts:188`); PT-158-017 |
| A second `orchestrate` overwrites a promoted contract at the same logical name | The lock guard before any write, exit 24 (DV-158-02); PT-158-007 |
| The root loop changes an exit a golden pins | The goldens pin the `supervise` path and never mention `owner` (S2); the root reads the key; the oracle runs before and after (T025, T030) |
| A relaunch storm | Table 2 is the only classifier; the budget is the contract's within the ceilings (default 2, at most 5); the deadline is fixed at the first launch |
| The legacy-name rule fires on legitimate carriers | The allow-list of F158-FR-020; a planted carrier is the positive test (T038) |
| The usage exceeds 2,240 bytes with a ten-letter verb | The row's `what` is one short sentence; `usageWithinLimit()` is pinned (PT-158-039) |
| The register row's id is not this feature's to assign | The row is pinned by its text, its id cell says who assigns it (CQ-158-07 A) |
| The flash proposer cannot pass a slice | One file and one thing per task, each with a settling "done when" (L-R3h) |

## Rollout

1. Review the branch; the PR's title is the `feat(cli): … (feature 158)` commit subject; Mergify merges with a merge commit (`.mergify.yml:17-19`).
2. `npm run pack:release`; install per `docs/PUBLISHING.md`; fast-forward the local `main` (ruling 7); verify `specstride orchestrate --help` on every session without touching the pinned install.
3. The host skill `specstride-run` (glossary row 46) is the skill that will call the verb; its prompt names `specstride orchestrate <FEATURE>` in a later PR (ruling 6), with the tracked `.mixture-of-loops/` directories and the mol repository.
4. `batch` follows as a second feature and PR (ruling 8).

## Debug Log

- 2026-12-14 — Stage 1: no deviation; three ruling requests raised (CQ-158-02, -03, -04) and answered.
- 2026-12-15 — Stage 2: the verb is `orchestrate`; eight clarifications answered in both places (`e7323744`).
- 2026-12-15 — Stage 3: read the sources the spec cites. Found: `delegateBatch` discards the completion and the plain draft carries no judgment (D-158-02); `launchCommand` uses the newest pipeline in both branches (D-158-04); no product code evaluates the terms gate on `launch`'s path (D-158-04); no cold-start test exists (D-158-12); `usageWithinLimit` has no test in the tree (PT-158-039 adds one).
- 2026-12-15 — Review before the run: the verification re-declared as
  `verification-commands.json` (the derivation had filed the plan's multi-line `bash` blocks as
  shell candidates only: `declarations=1 commands=1`; with the document, `declarations=18
  commands=18 mappings=18`); the carrier list of the legacy-name rule corrected from twelve to the
  twenty-one files the rule's own pattern finds; three citations corrected (`contractId` lives in
  `pipeline/src/contract/inventory/features.ts`, beside `resolveFeatures`; `budgetFromContract` and
  `loadRootTable` anchored). Orchestrator.
- 2026-12-15 — The native path refused at `contract validate` (exit 20):
  `/inventory/verification_documents/0: must NOT have additional properties`. The inventory record
  of a verification-commands document is written with `phases` where the schema names `phase_map`
  (`candidates.ts:verificationDocumentRecord`); no feature had declared a document before, so no
  draft had met it. Added as F158-FR-021 with task T010 at the head of phase 2 (PT-158-043); the
  tasks after it are renumbered, forty-six in all; the document declares a nineteenth command.
  Orchestrator.
- 2026-12-15 — Run `1f39d5d6` (05:58 to 09:44) stopped by the orchestrator after two rejected
  attempts of phase 1 and no task ticked. The engine's gate had added the discovered project
  test — the whole suite through `npm test` — to every attempt, and that failed twice on two
  tests of the CLI suite that end each other's holders when they run side by side under load
  (`host-hold-154`, `group-run`; the runner's own note at `scripts/ci-test-lib.mjs:37-49`
  records the same failure of 2026-11-13), each passing alone. Told to "fix the code it points
  at", the proposer spent four sessions editing the engine's hold code, which no task asks for.
  The rerun declares `"discovery": "none"` (F105-FR-016) in its commands document, so only the
  declared commands gate, and executes the phase-6 suite one workspace per command and one file
  at a time — the same files through the same isolator that `npm test` runs. The command of
  record in `verification-commands.json` stays `npm test`. Orchestrator.
