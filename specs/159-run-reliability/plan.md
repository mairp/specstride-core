# Implementation Plan: A run is reliable on a real host (159)

## Summary

Twenty-five requirements, three landing parts. The plan records what each part touches, in what
order, and how each part is verified. The details live in the specification; this file holds the
decisions the tasks follow, the change map, and the declared verification. Written 2026-12-15 in
`/root/specstride-core-159` on `feat/159-run-reliability` from `main` @ `779ed50e`, after the owner
ruled all eight clarifications (A each; `rulings-159.json`).

## Decisions

- **D-159-01 — Three parts, three pull requests, in order A, B, C.** Part A (the engine and its
  tests under load; the runner) needs no ruling and makes the suite trustworthy for everything
  after it. Part B (the front door and the wiring) is independent of C. Part C (the gate and the
  proposer) is the largest and reads the keys the other parts declare. Each part is one phase of
  the tasks, one pull request, and one pass of the oracle.
- **D-159-02 — One key per behaviour, declared together.** The seven keys of annex X §X.7 and their
  rows in `packages/config/data/config-keys-sources.json` are added by one task of part A, data
  only, so every later task reads a key that already exists. The config package's alias test pins
  the new rows.
- **D-159-03 — The gate keeps its arithmetic.** A gate failure spends the red-gate budget (one
  unit, F153-FR-020) and never the reject limit; the rerun of a batch of one annotates and never
  clears (F155-FR-034); the loop is bounded by the red-gate limit (F153-FR-021). Nothing in part C
  amends those three requirements.
- **D-159-04 — Attribution reads recorded locations.** The file of a failing test id comes from the
  check result's recorded TAP `location`; an id without one is in phase. The task-named set is
  frozen at the phase entry (row 66's `task-list-changed` makes the task list immutable mid-run).
  The changed-path set is `git diff --name-only` against the phase-entry commit plus the untracked
  paths at the scan.
- **D-159-05 — Detection, not refusal.** The out-of-scope change of part C is a tenth integrity
  kind in `packages/integrity` (annex X row 66) and a noted kind; `packages/layer-micro`'s breach
  set is untouched. `micro-layer.ts` stops hard-coding empty protected facts and passes the real
  comparison; `pathsNamedByTheTextOfATask` is imported from `packages/layer-parallel`, not copied.
- **D-159-06 — The runner reports as it does today.** `commandOf` gains the alone lane and the
  serial loop gains `commandOf`, but the line reported for a workspace stays byte-identical on both
  paths; `ci-test-parallel.test.mjs` and the serial golden keep pinning it.
- **D-159-07 — The front door follows the reference.** `-w` is already resolved; `-s` and the
  document join it, resolved against the directory of entry and made absolute before the plan is
  built; a missing, unreadable or empty document is refused with exit 3. `--live`/`--no-live` join
  the accepted-flag table as no-ops; the usage is re-measured.
- **D-159-08 — The wiring defect is fixed at the router.** `contractDeriveHandler` reads the three
  flags and passes them to `derive()`; a routed-command test proves each, in the same file that
  tests the other flags of the handler.

## Change map

| Requirement | File | Symbol | Test |
|---|---|---|---|
| F159-FR-016 | `packages/cli/test/engine/host-hold-154.test.ts`; `packages/cli/src/engine/run-feature.ts` | the test's hold horizon; the expired-hold line at the read | PT-159-019 |
| F159-FR-017 | `packages/cli/src/engine/worker-supervisor.ts`; `packages/cli/src/engine/group-run.test.ts` | `KILL_SETTLE_MS`, `stopTheWorker` | PT-159-020 |
| F159-FR-018 | `scripts/ci-test.mjs` | the serial loop's command | CT-159-002 |
| F159-FR-019 | `scripts/ci-test-lib.mjs` | `ALONE_FILES`, `commandOf` | CT-159-003 |
| F159-FR-020 | `packages/cli/src/router/engine-args.ts` | `ENGINE_FLAGS_WITHOUT_VALUE`, the usage | PT-159-021; CT-159-004 |
| F159-FR-021 | `packages/cli/src/engine/run-feature.ts` | `specsPathOfTheLaunch`, `verificationCommandsPathOfTheLaunch`, the document refusal | PT-159-022 |
| F159-FR-022 | `packages/cli/src/engine/handlers.ts` | `contractDeriveHandler` | PT-159-023 … 025 |
| F159-FR-023 | `packages/verification/src/sources/literal.ts` | `executableIsPathLike` | PT-159-026 |
| F159-FR-024 | `packages/spec-formats/src/adapters/speckit-tasks.ts` (the annex note), the template | the heading note | CT-159-005 |
| F159-FR-001 … 003 | `packages/cli/src/engine/run-feature.ts` (the discovery switch), `packages/verification/src/plan/create.ts` | `verificationPlanOfTheRun` | PT-159-001 … 003 |
| F159-FR-004 | `packages/verification/src/summary/failing-test-ids.ts`, `packages/cli/src/engine/` | the attribution | PT-159-004 |
| F159-FR-005 | `packages/cli/src/engine/run-feature.ts` (the batch-of-one rerun) | the gate's batching | PT-159-005, 006 |
| F159-FR-006 | `packages/cli/src/engine/run-feature.ts` (the red-gate stop line), the digest | the stop line | PT-159-007 |
| F159-FR-007, 008 | `packages/verification/src/gate/feedback.ts`; `packages/contracts/src/` (the kinds) | `preamble`, the kinds | PT-159-008, 009; CT-159-001 |
| F159-FR-009 … 012 | `packages/cli/src/engine/` (the scan), `packages/cli/src/engine/micro-layer.ts`, `packages/integrity/src/` | the comparison, the note, the fact block | PT-159-010 … 014 |
| F159-FR-013 … 015 | `packages/core/src/pass-loop/` (progress), `packages/core/src/pass-supervision/` (the ceiling), the digest | `iter_no_progress`, `progress_stall` | PT-159-015 … 018 |
| F159-FR-025 | `packages/config/data/config-keys-sources.json`, `specs/100-specstride/annexes/X-*.md`, the tests of every part | the keys, the rows | CT-159-006 |

## Verification declared per phase

Declared in `verification-commands.json` beside this feature: fixed argument lists from the
workspace root, each with its own time limit, read by the derivation and by the engine. Part A's
gate runs the touched engine and runner tests and the typecheck; part B's gate runs the front-door,
wiring and literal tests, the typecheck and the lint; part C's gate runs the gate, integrity,
pipeline and progress tests, the typecheck, the lint, the format check, the import boundary, the
whole suite (which is safe to run by then: part A made the runner deterministic), the end-to-end
plugin check, the generated-data check and the release pack. The document says `"discovery": "none"`
in the run-local plan of the engine run, so nothing discovered ever gates this feature's own phases.
