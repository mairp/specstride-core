# Implementation Plan: The reverse verb, composed (feature 156)

**Branch**: `feat/156-reverse-composition` | \*\*Date\*\*: 2026-12-13 | \*\*Spec\*\*: `specs/156-reverse-composed/spec.md`
**Input**: the owner's route A (compose `reverse` in `specstride-core`), the three read-only briefs of 2026-12-13, the code of `main` @ `f42ed303`.

## Summary

`@specstride/reverse` is complete and imported by nothing. This feature composes it: the CLI mounts the verb over the library (no rule restated), the engine call accepts and runs the one engine start the wrapper builds, and `reverse --detach` goes through the handshake every detached run uses and through a runtime root of the kind `engine`. Four files change in `packages/cli`, three are added, three test files prove it.

## Technical Context

- **Language**: TypeScript (Node ≥ 22, ESM, `verbatimModuleSyntax`, `isolatedModules`), no new dependency.
- **The library composed**: `@specstride/reverse` (features 108 and 140; ~13.8k lines): `runReverse`, `plan`, `runInventory`, `runLint`, `runGuard`, `default-output`.
- **The pieces reused**: the router (`route.ts`), the composition root (`engine/handlers.ts`), the engine call (`router/engine-args.ts`), the engine entry (`engine/run-feature.ts`), the spec-format registry (`@specstride/spec-formats`: `GRAMMARS`, `grammarOf`, `FORMAT_NAMES`), the configuration loader (`@specstride/config`: `flagOffers`, `variablesOfKey`), the handshake (`commands/launch-handshake.ts:runLaunchHandshake`), the detach strategy (`runtime/src/detach/spawn-detached.ts`), the lock and lease (`runtime/src/root/start.ts:startTheRoot`), the supervision record (`pipeline/src/supervisor/record.ts`), the digest line (`pipeline/src/output/lines.ts:digestLine`).
- **Target platform**: Linux and macOS (the kernel's `startDetached`; no shell).
- **Pinned install**: `specstride@0.1.0` at `/usr/lib/node_modules/specstride` is not touched by any task; the build is exposed through `SPECSTRIDE_BIN`.

## Constitution Check

No constitution of this repository is amended. The feature adds no exit code, no stop reason, no product line and no closed set: it composes requirements already fixed by 108, 140, 119 and 122. The one requirement it amends is F119-FR-005 ("every other argument stays unknown"), recorded as the divergence DV-156-03 in spec.md.

## Project Structure

### Documentation (this feature)

```text
specs/156-reverse-composed/
├── spec.md      # 17 requirements, 5 user stories, 7 divergences
├── plan.md      # this file
└── tasks.md     # T001–T017
```

### Source code additions

```text
packages/cli/src/
├── commands/reverse.ts          # T001, T010 — the composition of the verb and the detached submission
├── engine/launch-flags.ts       # T005 — the flags of a launch, their variables, their refusals
└── runtime-root/engine-main.ts  # T009 — the runtime root of a run request of kind engine
```

### Source code modifications

```text
packages/cli/src/
├── engine/handlers.ts           # T002 — reverseHandler; NOT_IN_THIS_BUILD emptied
├── router/route.ts              # T002 — composedHandler routes reverse
├── router/engine-args.ts        # T006 — the flags, the usage, launchFlagsRefusalOf
├── engine/run-feature.ts        # T007 — feature, grammar, prompts, plan for people, commits
├── bundle-entry.ts              # T009 — runEngineRoot exported from the bundle
└── scripts/pack.mjs             # T004 — data/ and templates/ of the reverse package
```

### Test additions

```text
packages/cli/test/
├── commands/reverse-mount-156.test.ts    # T003 — 17 tests
├── engine/reverse-launch-156.test.ts     # T008 — 5 tests
└── commands/reverse-detach-156.test.ts   # T011 — 2 tests
```

## Design Decisions

- **D-156-01 — Reach the reverse package by relative path.** The package graph gives the CLI "every package above" in prose and names no import of `@specstride/reverse` (L6 → L6); a package-name import fails rule LR-1 of the import boundary, a relative one is what the boundary leaves alone and is the pattern `engine/handlers.ts` already uses for `@specstride/view`. Editing the graph means editing the annex it is generated from.
- **D-156-02 — The product's own entry is `bin/specstride` of the build in force, absolute.** The baseline resolved the bare name through the search path; on the development machine that name is the REFERENCE engine (`/usr/local/bin/specstride`), so the inventory call, the engine start and the verification commands must re-enter the build that planned the run. Three directories up from the module is the packed package root and the source package alike.
- **D-156-03 — Default output is the library's module, never restated.** `default-output.ts` owns the one line, the failing items and the cap of F108-FR-034; the composition only decides which stream and when. The message of a refusal stays on standard error in both modes, as the router's own guard does (F119-FR-030).
- **D-156-04 — A flag reaches the engine as its alias, for the life of the run.** The engine reads its settings from the environment and the files, never from argv (42 call sites of `loopConfigurationOf`). Exporting `--set` under the key's alias is the smallest faithful bridge; it is restored when the run ends so an in-process launch leaves nothing behind. The limit is stated in the code: the flag then ranks as the environment (DV-156-05).
- **D-156-05 — The four pass-through flags the engine already reads are accepted; the other eight stay unknown.** A reader for each of the eight would be twelve new settings paths for flags no host skill passes (DV-156-06).
- **D-156-06 — A foreground launch prints first and starts second.** `runReverse` runs its foreground runner before it returns; the composition holds the start, prints the line, then spawns, so F108-FR-007's order holds.
- **D-156-07 — The detached root is a module of its own, reached by URL.** No launcher file exists for a run request of kind `engine` (a launcher is rendered from a launch contract); the handshake starts `[node, --input-type=module, -e, <bootstrap>]`, and the bootstrap imports `engine-main.ts` by the URL the environment names — the bundle when packed, the source otherwise. The root takes the lock and the lease exactly as `pipeline-main.ts` does.

## Change Map

| Requirement | File | Symbol | Test |
|---|---|---|---|
| F156-FR-001 | `router/route.ts`, `engine/handlers.ts` | `composedHandler`, `reverseHandler`, `NOT_IN_THIS_BUILD` | PT-156-001, PT-156-002 |
| F156-FR-002 | `commands/reverse.ts` | `parsePlanArguments`, `PLAN_USAGE` | PT-156-003, PT-156-004, PT-156-005 |
| F156-FR-003 | `commands/reverse.ts` | `rootsOfTheWorkspace`, `sourceOf` | PT-156-003 |
| F156-FR-004 | `commands/reverse.ts` | `entryOfThisBuild` | PT-156-006 |
| F156-FR-005 | `commands/reverse.ts` | `refuse`, `writeStreams`, `writeLines` | PT-156-007 to PT-156-012 |
| F156-FR-006 | `commands/reverse.ts` | `wrapperForm` (held) | PT-156-011 |
| F156-FR-007 | `commands/reverse.ts` | `wrapperForm` (lint mode) | PT-156-012 |
| F156-FR-008 | `scripts/pack.mjs` | `copyAsset`, `files` | CT-156-001, CT-156-002 |
| F156-FR-009 | `router/engine-args.ts` | `ENGINE_FLAGS_WITH_VALUE`, `runEngineCall` | PT-156-013, PT-156-014 |
| F156-FR-010 | `engine/run-feature.ts` | `featureDirectoryOf` | PT-156-018 |
| F156-FR-011 | `engine/run-feature.ts`, `engine/launch-flags.ts` | `grammarNamed`, the two prompts | PT-156-016, PT-156-018 |
| F156-FR-012 | `engine/run-feature.ts` | `ticking`, `keepTicksOf` guard | PT-156-018 |
| F156-FR-013 | `engine/launch-flags.ts` | `exportFlagsOfTheLaunch`, `setFlagsRefusalsOfTheLaunch` | PT-156-017 |
| F156-FR-014 | `engine/launch-flags.ts` | `FLAGS_AND_THEIR_VARIABLES` | PT-156-013, PT-156-017 |
| F156-FR-015 | `engine/run-feature.ts` | `placeThePlanForPeopleOfTheLaunch` | PT-156-018 |
| F156-FR-016 | `commands/reverse.ts` | `submitDetachedEngineRequest` | PT-156-020, PT-156-021 |
| F156-FR-017 | `runtime-root/engine-main.ts` | `runEngineRoot` | PT-156-021, PT-156-022 |

## Risks / Trade-offs

| Risk | Mitigation |
|---|---|
| The search path holds another `specstride` (the reference engine) | D-156-02: every command names the build's own entry by absolute path; pinned by PT-156-003 |
| A `--set` flag ranks below a carried snapshot or resume | Stated in the module and as DV-156-05; a first run holds it exactly as a flag |
| The critic reads a native phase as "tasks" | The prompts name the format for every grammar but the engine's own; pinned by PT-156-018 |
| The packed package lacks the schemas or the templates | `pack.mjs` copies both; CT-156-001 checks the staging tree |
| Two runs share one workspace | The detached root takes the same lock and lease as a pipeline run; the handshake answers `attached` or exit 24 |

## Rollout

1. Review the branch; merge behind the owner's PR.
2. `npm run pack:release`; publish or install per docs/PUBLISHING.md.
3. The host plugin's skill `specstride-reverse` already names these commands; `scripts/build-plugin.ts` still removes it from the Claude plugin build (line 45) and the dsh host ships it — the owner decides whether the Claude plugin ships it again.

## Debug Log

- 2026-12-13 — Root cause found: the verb was never mounted and the engine call refused the launch's flags; no build on any machine carried it.
- 2026-12-13 — Mount, engine and detached root implemented and proven on the branch.
