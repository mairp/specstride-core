# Tasks: The reverse verb, composed (feature 156)

**Input**: design documents from `specs/156-reverse-composed/`

**Prerequisites**: spec.md (17 requirements: F156-FR-001 to F156-FR-017; 7 divergences), plan.md
(its decisions D-156-01 to D-156-07, its change map).

**Tests**: requested. Every task names the test that proves it: `PT-156-NNN` are the test names of
the three test files below, `CT-156-001` is the pack check, `CT-156-002` the e2e.

**Granularity**: one task changes one file in one place and does one thing.

**IDs**: T001 to T017, no gaps, in execution order. Every task is done on the branch
`feat/156-reverse-composition`; nothing is merged.

## Format: `[ID] [Story] Description (file:symbol — what it serves — done when)`

## Path Conventions

- The composition of the verb: `packages/cli/src/commands/reverse.ts`.
- The flags of a launch: `packages/cli/src/engine/launch-flags.ts`.
- The engine entry: `packages/cli/src/engine/run-feature.ts`.
- The detached engine root: `packages/cli/src/runtime-root/engine-main.ts`.
- Tests: `packages/cli/test/commands/reverse-mount-156.test.ts`,
  `packages/cli/test/engine/reverse-launch-156.test.ts`,
  `packages/cli/test/commands/reverse-detach-156.test.ts`.

## Phase 1 — The verb answers (US1, US2)

- [x] T001 [US1] Mount the verb: `commands/reverse.ts` dispatches the four verbs and the wrapper form over `@specstride/reverse`, resolves the roots and the entry of the build, and prints default or compatibility output (`reverseCommand` — the composition of F156-FR-001 to F156-FR-007 — done when `route(["reverse", …])` answers and no verb refuses as not-in-build; PT-156-001, PT-156-002)
- [x] T002 [US1] Wire the mount in the composition root and the router, and empty the truthful refusal (`engine/handlers.ts:reverseHandler`, `router/route.ts:composedHandler`, `NOT_IN_THIS_BUILD` — F156-FR-001 — done when `reverse` reaches its handler; PT-156-001)
- [x] T003 [US2] Prove the mount over the real front door on fixture sources, home redirected: the plan writes its four files and prints one line by logical name under the cap, the plan JSON in compatibility output, the dry run launches nothing, a foreground launch prints first and starts the engine with the entry of this build (`test/commands/reverse-mount-156.test.ts` — F156-FR-002 to F156-FR-007, F108-FR-004/005/010/011/012/013/014/015/027/031, F140-FR-001/003/015 — done when 17 tests pass; PT-156-001 to PT-156-012)
- [x] T004 [US5] Carry the assets of the reverse package in the packed package (`scripts/pack.mjs`, the manifest's `files` — F156-FR-008 — done when the staging holds `data/` and `templates/`; CT-156-001)

## Phase 2 — The engine runs a reverse driver (US3)

- [x] T005 [US3] Read the flags of a launch: the value of a flag, the grammar a format name answers to, the refusals of `--set`, the export under the key's alias and its restore (`engine/launch-flags.ts` — F156-FR-009, F156-FR-013, F156-FR-014, F156-FR-015 — done when the four functions answer; PT-156-016, PT-156-017)
- [x] T006 [US3] Accept the flags on the engine call and refuse their values before any state is touched (`router/engine-args.ts:ENGINE_FLAGS_WITH_VALUE`, `ENGINE_FLAGS_WITHOUT_VALUE`, `engineUsageText`, `launchFlagsRefusalOf`, `runEngineCall` — F156-FR-009, F156-FR-011, F156-FR-013 — done when the five flags and the six pass-through flags parse and a bad value exits 3; PT-156-013, PT-156-014)
- [x] T007 [US3] Select the feature without its directory, read the phases with the grammar in force, tick nothing a grammar cannot tick, keep the commit switch and place the plan for people where the launch named it (`engine/run-feature.ts:featureDirectoryOf`, `runFeature`, `runFeatureOfTheLaunch`, `verificationPlanOfTheRun`, `placeThePlanForPeopleOfTheLaunch`, the critic and proposer prompts — F156-FR-010 to F156-FR-015, F108-FR-008 — done when a native driver runs to its approvals; PT-156-018, PT-156-019)
- [x] T008 [US3] Prove a reverse launch over the real executable with a stub for both roles: two approvals, no tick, no commit, the plan for people and the scaffolds placed, the critic told the format (`test/engine/reverse-launch-156.test.ts` — done when 5 tests pass; PT-156-013 to PT-156-019)

## Phase 3 — The run is detached (US4)

- [x] T009 [US4] The runtime root of a run request of kind `engine`: the lock and the lease of the handshake, the supervision record, the one engine start, the terminal state and the digest (`runtime-root/engine-main.ts:runEngineRoot`, `bundle-entry.ts` — F156-FR-017 — done when a detached run settles with `[DIGEST]`; PT-156-021, PT-156-022)
- [x] T010 [US4] Submit the run request through the handshake of feature 122 with the comment in the launch record (`commands/reverse.ts:submitDetachedEngineRequest`, the wrapper's held submission — F156-FR-016, F108-FR-009, F108-FR-010 — done when `reverse --detach` exits with the code of annex F §F.3; PT-156-020, PT-156-021)
- [x] T011 [US4] Prove the detached run end to end: the handshake line, the launch record with the comment and its hash, the root's `[DIGEST]`, the terminal record against its schema, the lock released (`test/commands/reverse-detach-156.test.ts` — done when 2 tests pass; PT-156-020, PT-156-021)

## Phase 4 — The pack and the record

- [x] T012 [US5] Build the packed CLI with the mount and the assets (`npm run pack:cli` — F156-FR-008 — done when the staged package answers `reverse plan` from a clean install; CT-156-001, CT-156-002)
- [x] T013 [US5] Run the e2e of the built plugin (`npm run test:e2e`) — CT-156-002 — done when `plugin e2e: passed`
- [x] T014 [US1] Run the whole suite of the CLI and of the reverse package (`packages/cli`, `packages/reverse`) — done when every file passes
- [x] T015 [US1] Run the gates of the PR (`typecheck:src`, `lint`, `format:check`, `check:imports`) — done when each exits 0
- [x] T016 [—] Record the specification, the plan and these tasks (`specs/156-reverse-composed/`) — done when the three files agree with the code
- [x] T017 [US5] Expose the build without touching the pinned install and verify it through the shim (`SPECSTRIDE_BIN=<pack>/bin/specstride specstride-dsh reverse <consumer repo> --dry-run`) — done when the shim answers with the dry run of the consumer repository

## Debug Log

- 2026-12-13 — Mount, engine, detached root implemented and proven (T001–T012, T016).
- 2026-12-13 — All gates green: `typecheck:src` 0, `lint` 0, `format:check` 0, `check:imports` 0 (6,480 imports), `packages/cli` 965/965, `packages/reverse` CI suite 129/129 + `check:codes`, `test:e2e` passed; packed CLI verified through `specstride-dsh` via `SPECSTRIDE_BIN` on both scratch repos (including `--detach` → `[DIGEST]`) and the consumer repository (`--dry-run` + `guard`) (T013–T015, T017).
