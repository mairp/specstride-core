<!-- Tier-C slice of tasks.md (all phases; CQ-155-08=A, CQ-155-09=A): an exact excerpt; Phases 1 to 16 carry the earlier runs' checkbox state; edit tasks.md, then regenerate this file. -->
# Tasks: True rejections (feature 155)

**Input**: design documents from `specs/155-true-rejections/`

**Prerequisites**: spec.md (76 requirements, G0 to G10; 24 clarification rows, 9 open or
unverified), plan.md (its "Change map", "Rule-id sets", "Seams", "Ruling dependencies", "Phases in
build order"), data-model.md (D1 to D13), contracts/ (10 schemas, 11 rule tables,
`fixtures-155.json`, `closed-set-deltas.md`), quickstart.md, research.md, constitution-grounding.md.

**Tests**: requested. Each phase writes its failing test on its fixture first and makes it pass
next; a test task names the F155-FR or F155-SC it proves. A **guard test** proves something the
code already does and may pass at once.

**Granularity**: one task changes one file in one place and does one thing.

**Phase size**: at most 20 tasks; every phase ends at a checkpoint that can be verified alone. One
approval and one commit per approved phase. The proposer is given one phase at a time.

**Switches**: every phase names its switch. Every switch stays off by default and off under
`parity` until a register row turns it on; no task turns one on. No task adds an exit code; the
one stop reason and the one blocked reason exist only as proposals read from the ruling record.

**Ruling gates**: no task builds an open ruling as decided. A behaviour that waits on an open row
(CQ-155-03, -04, -07 ids, -08 form, -09, -16, -18, -20, -21, -24, -25, -26, -27) reads its answer from
`packages/contracts/data/rulings-155.json` (data-model.md D13), where it is `null` until the owner
rules; while it is `null` the switch refuses `on` with a configuration warning and reads `off`.
Phases 17 and 18 start only after CQ-155-08's form and CQ-155-09 are answered: they are marked ⏸.

**`[P]` markers**: only where two tasks touch different files with no dependency (Phase 1's table
copies). This repository measured the marker's ceiling at 2.04 marker-only against 1.25 with real
constraints; the engine's shared files (`run-feature.ts`, `limits.ts`, `run-loop.ts`) are changed
in order by one pass at a time.

**IDs**: T001 to T208, no gaps, in execution order.

## Format: `[ID] [P?] [Story] Description (file:symbol — what it serves — done when)`

## Path Conventions

- Pure tables (no file-system import): `packages/core/src/<group>/*.ts`, `packages/verification/src/summary/*.ts`.
- Wiring: `packages/cli/src/engine/*.ts`, `packages/cli/src/inspect/*.ts`, `packages/pipeline/src/contract/**/*.ts`.
- Tests: `tests/rejections/155/` (rule tests, property tests, replays), `tests/inertness/155/` (switches off, `parity`, governance), `tests/fixtures/155/` (stub fixtures), and each package's `test/`.
- Recorded fixtures: `packages/cli/test/fixtures/rejections/` (read-only copies).
- Contracts: `packages/<pkg>/data/` holds the copy of a `contracts/` file; a data test pins its bytes.

## Coverage map

Generated from the citations of this file. Every requirement and success criterion of spec.md has a task; one with no task is a defect of this file. **Result: 76 of 76 requirements and 17 of 17 success criteria covered; none without a task.**

- F155-FR-001: T011, T012, T016, T017, T032, T034, T035, T053, T055, T191, T192, T208
- F155-FR-002: T002, T012, T013, T014, T121, T193, T202
- F155-FR-003: T003, T004, T005, T006, T007, T008, T009, T010, T038, T084, T086, T103, T134, T140, T161, T190, T199, T208
- F155-FR-004: T036, T094, T101, T154, T201
- F155-FR-005: T036, T046, T190
- F155-FR-006: T036, T201
- F155-FR-007: T039, T087, T088, T169, T198
- F155-FR-008: T001, T002, T015, T056, T062, T111, T155, T197
- F155-FR-009: T045, T131, T132, T191, T205
- F155-FR-010: T018, T068, T110, T177, T200
- F155-FR-011: T013, T014, T015, T016, T100, T126, T127, T128, T129, T130, T131, T191, T195, T196, T203, T204, T205, T207
- F155-FR-012: T040, T042
- F155-FR-013: T037, T038, T039, T040, T041, T042, T043
- F155-FR-014: T046, T047, T053, T054
- F155-FR-015: T048, T049, T053, T054
- F155-FR-016: T048, T049, T053, T054
- F155-FR-017: T026, T050, T051, T052, T053, T054
- F155-FR-018: T044, T045
- F155-FR-019: T016, T017, T057
- F155-FR-020: T057, T058, T061, T062, T067
- F155-FR-021: T059, T060, T063, T064, T065, T142
- F155-FR-022: T018, T059, T060, T068
- F155-FR-023: T057, T058, T062, T066, T137, T180
- F155-FR-024: T059, T063, T065
- F155-FR-025: T069, T070, T076
- F155-FR-026: T071
- F155-FR-027: T077, T080
- F155-FR-028: T077, T078, T079, T081
- F155-FR-029: T074, T091
- F155-FR-030: T095, T096, T097, T098, T099, T100, T101
- F155-FR-031: T072, T073
- F155-FR-032: T083, T084, T087, T088, T089, T090, T091, T092
- F155-FR-033: T085, T086, T089, T090, T092
- F155-FR-034: T093, T094
- F155-FR-035: T010, T024, T025, T027, T082
- F155-FR-036: T018, T102, T110
- F155-FR-037: T027, T029, T102, T103, T104, T106, T108
- F155-FR-038: T029, T106, T107, T113, T114
- F155-FR-039: T118, T120
- F155-FR-040: T111, T112
- F155-FR-041: T030, T115, T116, T117, T119
- F155-FR-042: T115, T116, T118, T119
- F155-FR-043: T105, T108, T109
- F155-FR-044: T106, T107, T109
- F155-FR-045: T011, T122, T192
- F155-FR-046: T133, T134, T135, T136
- F155-FR-047: T133, T136
- F155-FR-048: T137, T138, T146
- F155-FR-049: T139, T140, T141, T142, T143
- F155-FR-050: T145
- F155-FR-051: T141, T143, T144
- F155-FR-052: T075
- F155-FR-053: T147, T148, T149, T150
- F155-FR-054: T151, T152, T153, T154
- F155-FR-055: T155, T156, T157, T158, T159
- F155-FR-056: T163, T170, T171, T200
- F155-FR-057: T160, T161, T162
- F155-FR-058: T160, T162, T165, T167
- F155-FR-059: T160, T162, T166
- F155-FR-060: T160, T162, T168
- F155-FR-061: T160, T161
- F155-FR-062: T163, T164, T165, T166, T170
- F155-FR-063: T172, T173, T174, T175, T176, T177
- F155-FR-064: T176, T194
- F155-FR-065: T180, T181
- F155-FR-066: T180
- F155-FR-067: T178, T179
- F155-FR-068: T182, T206
- F155-FR-069: T183
- F155-FR-070: T183
- F155-FR-071: T105, T180, T184
- F155-FR-072: T060, T185
- F155-FR-073: T109, T120, T186
- F155-FR-074: T035, T182, T187
- F155-FR-075: T074, T096, T188
- F155-FR-076: T037, T132, T189
- F155-SC-001: T020, T123, T124, T196
- F155-SC-002: T033, T034, T081, T125
- F155-SC-003: T023, T028
- F155-SC-004: T023, T069
- F155-SC-005: T136, T146
- F155-SC-006: T176, T206
- F155-SC-007: T093
- F155-SC-008: T036, T099
- F155-SC-009: T114
- F155-SC-010: T022, T121
- F155-SC-011: T196, T205
- F155-SC-012: T196, T205
- F155-SC-013: T065, T066, T130
- F155-SC-014: T019, T021, T042
- F155-SC-015: T019, T054
- F155-SC-016: T165
- F155-SC-017: T033, T035

## Phase 1: Setup — the contracts as data (core only)

**Goal**: every record, table, switch row and ruling row of the design exists as data with its bytes pinned.
**Switch**: none.
**Checkpoint**: `node tests/isolate.ts <node> --test packages/contracts/test/*155*.test.ts packages/core/test/tables-155.test.ts packages/verification/test/tables-155.test.ts packages/cli/test/engine/switches-155.test.ts packages/cli/test/engine/narrowing-155.test.ts` is green; no file under `packages/cli/src/engine/run-feature.ts` changed.

- [x] T001 Copy the 10 schemas of `specs/155-true-rejections/contracts/schemas/` into `packages/contracts/schemas/155/` byte for byte (F155-FR-008); done when `diff -r` is empty.
- [x] T002 Write `packages/contracts/test/schemas-155.test.ts`: parses each schema of T001, asserts draft 2020-12, a `$id` of the form `specstride.<name>/1`, `additionalProperties: false` on every record, and that no schema enumerates an exit code, run state, attempt kind or phase outcome other than `blocked` (F155-FR-002, -008); done when it passes.
- [x] T003 [P] Copy `attribution-table.json` and `rejection-class-table.json` into `packages/core/data/` and write `packages/core/src/report/tables-155.ts` exporting `ATTRIBUTION_TABLE` and `REJECTION_CLASS_TABLE` (F155-FR-003); done when T009 passes.
- [x] T004 [P] Copy `lever-bound-table.json` and `diagnostician-cap-table.json` into `packages/core/data/` and write `packages/core/src/lever/tables.ts` exporting `LEVER_BOUND_TABLE` and `DIAGNOSTICIAN_CAP_TABLE` (F155-FR-003); done when T009 passes.
- [x] T005 [P] Copy `baseline-mark-table.json`, `scope-mark-table.json` and `signature-source-table.json` into `packages/core/data/` and write `packages/core/src/gate/tables-155.ts` (F155-FR-003); done when T009 passes.
- [x] T006 [P] Copy `frozen-signature-table.json` and `phase-admission-table.json` into `packages/core/data/` and write `packages/core/src/stop/tables.ts` (`FROZEN_SIGNATURE_TABLE`, `PHASE_ADMISSION_TABLE`) (F155-FR-003); done when T009 passes.
- [x] T007 [P] Copy `slice-check-table.json` into `packages/core/data/` and write `packages/core/src/slice-check/tables.ts` (`SLICE_CHECK_TABLE`) (F155-FR-003); done when T009 passes.
- [x] T008 [P] Copy `notice-key-table.json` into `packages/verification/data/` and write `packages/verification/src/summary/tables-155.ts` (`NOTICE_KEY_TABLE`) (F155-FR-003); done when T010 passes.
- [x] T009 Write `packages/core/test/tables-155.test.ts`: pins the bytes of the ten tables of T003 to T007 against `specs/155-true-rejections/contracts/rule-tables/`, loads each through `packages/kernel/src/table/load.ts`, and asserts every rule id of plan.md "Rule-id sets" is a row (RA, RC, LB, BM, OS, FS, PA, DS, DC, SX) (F155-FR-003); done when it passes.
- [x] T010 Write `packages/verification/test/tables-155.test.ts`: pins the bytes of `notice-key-table.json` and asserts KY-1, KY-2, KY-3A, KY-3B, KY-4 (F155-FR-003, -035); done when it passes.
- [x] T011 Write the 13 switch rows of spec.md "Rows of the `parity` profile" into `packages/contracts/data/parity-profile.json` `switches[]` as numbers 154 to 166, each `default: "off"`, `parity: "off"`, `owner: "155"`, `registerRows: []`, its output fields named as in data-model.md "Switches and keys", and a `keyNote` saying the register ends at DV-120 and its map at DV-122 (F155-FR-001, -045; CQ-155-19 A).
- [x] T012 Write `packages/contracts/test/parity-155.test.ts`: asserts the 13 rows of T011, their parity value `off`, and that `frozen_signature` is not in `packages/contracts/data/stop-reasons.json`, `frozen-signature` is not a blocked reason of `packages/contracts/data/run-state-machine.json`, and the event types of `closed-set-deltas.md` row 8 are not in `closed-sets.json` (a proposal is not a member) (F155-FR-001, -002); done when it passes.
- [x] T013 Write `packages/contracts/data/rulings-155.json` (`specstride.rulings-155/1`) with the 13 rows of data-model.md D13, each `answer: null`, `ruledOn: null` (F155-FR-002, -011).
- [x] T014 Write `packages/contracts/src/rulings/rulings-155.ts`: `rulingOf(row, root?)` reading the record of T013, or the copy under `root` when the trial harness gives one; it never writes (F155-FR-002, -011); done when T015 passes.
- [x] T015 Write `packages/contracts/test/rulings-155.test.ts`: the record validates against `rulings-155.schema.json`, every answer is `null`, `rulingOf` returns `null`, and a copy under a temporary root is read in its place (F155-FR-008, -011); done when it passes.
- [x] T016 In `packages/cli/src/engine/loop-config.ts` add the readers of the 13 switches: each `off` by default, `off` under `parity`, and `off` with a configuration warning when a ruling row it needs (data-model.md D13) is `null` (F155-FR-001, -011, -019); done when T017 passes.
- [x] T017 Write `packages/cli/test/engine/switches-155.test.ts`: for each switch of T016, off by default; `parity` forces off with the switch asked on; a null ruling refuses `on` with the warning (F155-FR-001, -019); done when it passes.
- [x] T018 In `packages/cli/src/engine/loop-config.ts` add the narrowing readers of `loop.stop.frozenSignature.k` (default 3), the diagnostician cap (the `value` of CQ-155-24's ruling, no literal) and the lever bound: the value in force is the default layer's or the consumer's pin, lowered by a project file and never raised; write `packages/cli/test/engine/narrowing-155.test.ts` proving a project file that raises each is ignored with a warning and one that lowers it is used (F155-FR-010, -022, -036); done when it passes.

**Checkpoint**: Phase 1. The tests named above are green; `git diff --stat` shows no file under `packages/cli/src/engine/` other than `loop-config.ts`.

## Phase 2: Foundational — the seams, the key, the recorded fixtures

**Goal**: `runFeature`, `afterARejection` and `runLoop` take every input of the design by name with today's behaviour as default; the canonical failing-test-id list exists as a pure derivation; the recorded and stub fixtures exist.
**Switch**: none (defaults are today's behaviour; the derivation is unused under `parity`).
**Checkpoint**: the seam guard test, the inertness tests and the key tests pass; the existing tests of `packages/core/test/gate/` and `packages/cli/test/engine/` pass unchanged.

- [x] T019 Copy the workspace of feature 153 read-only into `packages/cli/test/fixtures/rejections/recorded-153-workspace/`: every run file with its `snapshot.json`, the `features/*/runs/*` links, `features/153-loop-feedback-speed/feedback/`, `…/verification/` and the feature's `tasks.md`, from `~/.specstride/workspaces/fbc656c3ba51cb79`; its `README.md` lists `<path> <bytes> <sha256>` and names the run directory attributable to neither feature (F155-SC-014, -015).
- [x] T020 Copy the workspace of feature 152 the same way into `packages/cli/test/fixtures/rejections/recorded-152-workspace/` with its README (F155-SC-001).
- [x] T021 Write `packages/cli/test/fixtures/rejections/recorded-workspaces.test.ts`: the digest tables of the two READMEs match the files (F155-SC-014); done when it passes.
- [x] T022 Write `tests/fixtures/155/README.md` and the directories `tap/`, `frozen/`, `moving/`, `deps/`, `bound/`, `slice/`, `oracle/`, `cgate/`, `quota/` from `contracts/fixtures-155.json`, each with its `tasks.md`, launch contract and stub configuration; `deps/tasks.md` declares phase 2 `depends-on: [1]` and phase 3 `depends-on: []` in the 154 comment line (F155-SC-010); done when each holds the files its entry names.
- [x] T023 Write `tests/fixtures/155/tap/fake-tap.mjs`: a fake `node --test` that prints `not ok` lines for a fixed failing set, one failing test whose path lies outside the phase's write scope, one failing on the base tree, and one command that fails in a batch and passes alone (F148-FR-016) (F155-SC-003, -004); done when `node tests/fixtures/155/tap/fake-tap.mjs` exits 1 with those lines.
- [x] T024 Write `packages/verification/test/failing-test-ids-155.test.ts`: the failing test of `failingTestIdsOf(notice)`: ids from the marker lines of each `### <id> — exit <n>` section, sorted, without repeats, as printed; the exit codes per command; a bare notice gives `digestPresent: false` (F155-FR-035).
- [x] T025 Write `packages/verification/src/summary/failing-test-ids.ts` `failingTestIdsOf(notice)` returning the `specstride.notice-digest/1` structure (pure, no file-system import) (F155-FR-035); done when T024 passes.
- [x] T026 In `packages/verification/src/summary/failing-test-ids.ts` add `namedFailingTestsOf(notice)`: the marker-section ids, or for a `v1` notice whose marker section is empty the `not ok` lines of its stdout tail (the L-5 form the record holds, research.md) (F155-FR-017); extend T024 with a v1 `node --test` notice; done when it passes.
- [x] T027 In `packages/verification/src/summary/failing-test-ids.ts` add `keyOf(digest, marks, rulings)` over `NOTICE_KEY_TABLE` (KY-1, KY-2, KY-3A/B by CQ-155-20's answer, KY-4; flaky ids by CQ-155-21's answer), returning the key and the rule id; with a ruling `null` it returns `{ key: null, reason: "ruling-open" }` (F155-FR-035, -037); extend T024 with each row; done when it passes.
- [x] T028 Write `tests/rejections/155/key-property.test.ts`: over the notices of T019, 100 derivations of `failingTestIdsOf` and `keyOf` give the same values (F155-SC-003); done when it passes.
- [x] T029 In `packages/core/src/gate/limits.ts` `AfterARejectionDependencies` add the optional seam `frozenStreakOf(facts)` (default: `{ choice: "continue" }`) and in `AfterARejectionOutcome` the member `go: "end-phase"` (F155-FR-037, -038); done when `packages/core/test/gate/` passes unchanged.
- [x] T030 In `packages/core/src/engine/run-loop.ts` `RunLoopDependencies` add the optional seam `phaseAdmission(phase, ended)` (default: `run`) and accept a phase outcome `blocked` that ends the run as today when the seam is absent (F155-FR-041); done when the run-loop tests pass unchanged.
- [x] T031 In `packages/cli/src/engine/run-feature.ts` add the seams of plan.md "Seams added" (`keyOfTheNotice`, `baselineOfThePhase`, `writeScopesOfThePhase`, `diagnosticianInputOf`, `leverBound`, `signatureSourceOf`, `diagnosticianCallAllowed`), each typed and defaulting to today's behaviour (plan.md "Seams"); done when the type check passes.
- [x] T032 Write `packages/cli/test/engine/seams-155.test.ts`: a **guard test** that with every seam at its default the stub engine on `tests/fixtures/155/frozen/` writes the same events and records as before (F155-FR-001); done when it passes.
- [x] T033 Record the run of `tests/fixtures/155/frozen/` and `tests/fixtures/155/tap/` with the feature absent (`main` @ `2cf13d15`, the stub engine, every switch off) into `tests/fixtures/155/parity-baseline/`, its README naming the commit (F155-SC-002, -017).
- [x] T034 Write `tests/inertness/155/switches-off.test.ts`: every switch off, the event files and records of both fixtures are byte-identical to T033, except a red-gate notice of a path T070 later delivers, which may differ only by its digest (row 126, a delivery on under `parity`), and no record of data-model.md D2, D3, D6, D7 exists (F155-SC-002, F155-FR-001).
- [x] T035 Write `tests/inertness/155/parity.test.ts`: under the `parity` profile, in both suites, no file, event or call of this feature exists, with each switch asked on (F155-SC-017, F155-FR-001, -074); done when it passes.
- [x] T036 Write `tests/inertness/155/governance.test.ts`: a **guard test** on `tests/fixtures/155/tap/`: one critic call per judged gate with a nonce-bound verdict; the gate runs every declared command; one approval record and one commit per approved phase; no critic input contains `Failing assertions / tests:`, a count or a history (F155-FR-004, -005, -006, F155-SC-008); it must pass before and after every later phase.

**Checkpoint**: Phase 2. T021, T024, T028, T032, T034, T035, T036 are green; the existing suites of `packages/core/test/gate/` and `packages/core/test/engine/` are unchanged.

## Phase 3: US1 — the reader attributes every run file (Priority: P1) 🎯 MVP

**Goal**: `specstride report` reads every run file of the feature by a durable record and names what it skips.
**Switch**: none (a delivery of F154-FR-016; on under `parity`, changing only runs the old rule could not attribute).
**Independent test**: on FX-155-REPLAY the report reads 336 attempt records and names every skipped run file; 0 are attributed by hash alone (F155-SC-014).

- [x] T037 [US1] Write `packages/core/test/attribution-155.test.ts`: the failing test of `attributionOf(facts)`: RA-1 to RA-4 and RA-0 on synthetic facts, and that a hash match alone never attributes (F155-FR-013, -076).
- [x] T038 [US1] Write `packages/core/src/report/attribution.ts` `attributionOf(facts)` over `ATTRIBUTION_TABLE`, returning `attribute`, `skip-hash-alone` or `skip-unattributable` with the rule id (F155-FR-013, -003); done when T037 passes.
- [x] T039 [US1] In `packages/cli/src/inspect/select.ts` add `runFactsOf(cp, runId)`: reads `runs/<id>/snapshot.json`'s tasks path, the `total` of the first `phase.started`, and the manifest hash; a missing or unreadable part is `null`, never a throw (F155-FR-007, -013).
- [x] T040 [US1] In `packages/cli/src/inspect/select.ts` `engineEventFilesOf` (:138-158) call `attributionOf` per run file and return the read files and the skipped ones with `{ file, reason, ruleId }`, RA-1 kept as today's rule (F155-FR-012, -013); done when T042 passes.
- [x] T041 [US1] In `packages/cli/src/inspect/report.ts` print each skipped run file by name with its reason, terse by default and in `--json`, and still answer (F155-FR-013); done when T042 passes.
- [x] T042 [US1] Write `packages/cli/test/inspect/report-attribution-155.test.ts` on `recorded-153-workspace/`, opened as the control plane through `controlPlaneOf` (the copy is a control root, not a workdir): 336 attempt records over 319 unique attempts, every skipped run file named, 0 attributed by hash alone (F155-SC-014, F155-FR-012, -013).
- [x] T043 [US1] Write `packages/cli/test/inspect/report-attribution-guard-155.test.ts`: a **guard test** that a workspace whose runs are all linked reads the same files in the same order as before (F155-FR-013).
- [x] T044 [US1] In `packages/cli/src/inspect/report.ts` label every total with the attributed run files it counts, so that no segment figure is printed as a feature total (F155-FR-018); done when T045 passes.
- [x] T045 [US1] Write `packages/cli/test/inspect/report-no-file-155.test.ts`: the report writes no file (a listing of the workspace and the repository before and after is equal) and prints none of the words of a forecast (`faster`, `save`, `speed-up`, `will`) (F155-FR-009, -018).

**Checkpoint**: Phase 3. On the copy of `recorded-153-workspace/` opened as the control plane, the report prints 336 attempt records and the skipped files; T042, T043, T045 green.

## Phase 4: US1 — source classes, notice rows, frozen runs, shares (Priority: P1)

**Goal**: the report prints the five source classes and `unclassified`, the notice rows, the frozen runs and the shares.
**Switch**: `loop.rejections.reportRows` (off; rows absent under `parity`).
**Independent test**: on FX-155-REPLAY with the switch on, 227 / 58 / 1 / 4 / 29, 219 bare notices, phase 4 at 92 and phase 12 at 50, "not derivable" for the bare notices (F155-SC-015).

- [x] T046 [US1] Write `packages/core/test/rejection-classes-155.test.ts`: the failing test of `rejectionClassOf(attempt)`: RC-1 to RC-5 and RC-0 (F155-FR-014, -005).
- [x] T047 [US1] Write `packages/core/src/report/rejection-classes.ts` `rejectionClassOf(attempt)` over `REJECTION_CLASS_TABLE` and `classCountsOf(attempts)` per run and per phase with `unclassified` (F155-FR-014); done when T046 passes.
- [x] T048 [US1] Write `packages/core/test/notice-rows-155.test.ts`: the failing test of `noticeRowsOf(notices)` (bytes, lines, digest present per notice) and `frozenRunsOf(notices)` (the longest run of consecutive equal keys per phase, bare notices compared by bytes, with first and last ordinal, labelled `count`) (F155-FR-015, -016).
- [x] T049 [US1] Write `packages/core/src/report/notice-rows.ts` `noticeRowsOf` and `frozenRunsOf`, using `failingTestIdsOf` for digest-bearing notices (F155-FR-015, -016); done when T048 passes.
- [x] T050 [US1] Write `packages/core/test/shares-155.test.ts`: the failing test of `actionabilitySharesOf`: out-of-scope, baseline and flaky shares among the named failing tests of digest-bearing notices, "not derivable" where no digest exists, never the words "not baseline" (F155-FR-017).
- [x] T051 [US1] In `packages/core/src/report/notice-rows.ts` add `actionabilitySharesOf(notices, writeScopes)` using `namedFailingTestsOf` and the OS rule (F155-FR-017); done when T050 passes.
- [x] T052 [US1] In `packages/core/src/report/notice-rows.ts` add `approvalSharesOf(events)`: approvals per attempt started (`rows.ts` `reportRowsOf:497`'s definition), and approvals on the attempt right after a hint and right after a critic rejection, each labelled `share` (F155-FR-017); extend T050; done when it passes.
- [x] T053 [US1] In `packages/cli/src/inspect/report.ts` print the rows of T047 to T052 when `loop.rejections.reportRows` is on, after the 154 rows; none under `parity` (F155-FR-001, -014, -015, -016, -017).
- [x] T054 [US1] Write `packages/cli/test/inspect/report-rows-155.test.ts` on `recorded-153-workspace/` with the switch on: 227 / 58 / 1 / 4 / 29 and `unclassified`; 227 notices, 219 under 400 bytes, 8 with a digest; phase 4 at 92 and phase 12 at 50; 10 of 25 named tests in scope and 15 out on the sample of 8; "not derivable" for the bare notices (F155-SC-015, F155-FR-014…-017).
- [x] T055 [US1] Write `packages/cli/test/inspect/report-rows-off-155.test.ts`: with the switch off and under `parity` none of the rows is printed (F155-FR-001).
- [x] T056 [US1] Write `packages/cli/test/inspect/report-rows-json-155.test.ts`: the `--json` output validates against `specstride.report-rows-155/1` (F155-FR-008).

**Checkpoint**: Phase 4. T054, T055, T056 green; the frozen read reproduces the ledger's rows T1, T2 and M1.

## Phase 5: US2 — the lever bound (Priority: P2)

**Goal**: every lever that adds a model call is counted, announced in calls and cost, and narrowed before anything pauses.
**Switch**: `budget.lever.bound` (off).
**Independent test**: on FX-155-BOUND the dry run prints the bound; at the minimum cap no diagnostician call is made beyond it and nothing pauses (F155-SC-013).

- [x] T057 [US2] Write `packages/core/test/lever-bound-155.test.ts`: the failing test of `leverBoundOf(facts)`: LB-0 to LB-4 (F155-FR-019, -020, -023).
- [x] T058 [US2] Write `packages/core/src/lever/bound.ts` `leverBoundOf(facts)` over `LEVER_BOUND_TABLE` (F155-FR-020, -023); done when T057 passes.
- [x] T059 [US2] In `packages/core/src/lever/bound.ts` add `leverBoundRecordOf(config)`: the default layer's per-attempt counts (1 proposer pass, ≤1 critic completion, ≤1 diagnostician call) and the multiplier against the serial loop, as `specstride.lever-bound/1` (F155-FR-021, -022, -024); extend T057; done when it passes.
- [x] T060 [US2] In `packages/core/src/lever/bound.ts` add `boundLineOf(record)`: one terse line in calls and in cost, no token field (F155-FR-021, -022, -072); extend T057 with a test that the line holds no `token`; done when it passes.
- [x] T061 [US2] In `packages/policy/src/budget/ceilings.ts` add `roleCallsCeilingOf(ceilings, role)` reading the `calls` dimension at role scope (`:93`) and run scope; write `packages/policy/test/budget/role-calls-155.test.ts` (F155-FR-020); done when it passes.
- [x] T062 [US2] In `packages/cli/src/engine/run-feature.ts` implement the `leverBound` seam: `allow(role)` reads the counts of the ledger kind `lever` (proposed, CQ-155-16) and `roleCallsCeilingOf`, and `record(call)` writes a `specstride.lever-call/1` record validated at the boundary (F155-FR-020, -023, -008).
- [x] T063 [US2] In `packages/cli/src/engine/run-feature.ts` print `boundLineOf` at launch beside the ceiling lines of `packages/policy/src/budget/announce.ts` `ceilingLines:123` when `budget.lever.bound` is on (F155-FR-021, -024).
- [x] T064 [US2] In `packages/pipeline/src/contract/launch/dry-run.ts` print the same line from the same record (F155-FR-021).
- [x] T065 [US2] Write `packages/cli/test/engine/bound-line-155.test.ts` on FX-155-BOUND: the launch and the dry run print identical lines; with a lever on, the multiplier equals the declared count of its calls; with the switch off neither prints (F155-FR-021, -024, F155-SC-013).
- [x] T066 [US2] Write `packages/cli/test/engine/bound-narrow-155.test.ts`: LB-3 refuses an optional call, writes a warning, enters no pause and the run goes on (F155-FR-023, F155-SC-013).
- [x] T067 [US2] Write `packages/cli/test/engine/bound-cap-155.test.ts`: LB-4 at a hard ceiling with every optional call refused ends through the existing `budget-cap` path and the run is resumable (F155-FR-020).
- [x] T068 [US2] Write `packages/cli/test/engine/bound-project-155.test.ts` on FX-155-BOUND: a project file that raises the bound is not used and one that lowers it is (F155-FR-010, -022).

**Checkpoint**: Phase 5. T057, T061, T065 to T068 green; quickstart.md step 2 prints the line.

## Phase 6: US3 — the digest on every gate death; the `flaky` line (Priority: P3)

**Goal**: every red-gate notice carries the digest from attempt 1, and the `flaky` condition is stated.
**Switch**: none (deliveries of F153-FR-016 and F148-FR-016; on under `parity`).
**Independent test**: on FX-155-TAP the first red-gate notice of the phase carries the digest (F155-SC-004).

- [x] T069 [US3] Write `packages/cli/test/engine/digest-every-gate-death-155.test.ts`: the failing test that each gate-death path of the engine (gate failed; gate could not run, with F153-FR-016's placeholder; the gate of an accelerated attempt) writes a notice holding `### <id> — exit <n>` or the placeholder, from attempt 1 (F155-FR-025, F155-SC-004).
- [x] T070 [US3] In `packages/cli/src/engine/run-feature.ts` `feedbackOfAFailedGate` (:7486-7522) hand the failed commands of every gate-death path to `redGateFeedbackOf` where a path hands none (F155-FR-025); done when T069 passes.
- [x] T071 [US3] Write `packages/verification/test/digest-caps-155.test.ts`: a **guard test** that the caps hold: at most 40 marker lines then `… <n> more`, the last 80 lines of stdout and 40 of stderr, no byte cap (F155-FR-026).
- [x] T072 [US3] Write `packages/verification/test/flaky-line-155.test.ts`: the failing test that a failed command whose check result carries F148-FR-016's `flaky` condition prints `flaky: [<batch>, <alone>]` in its section (F155-FR-031).
- [x] T073 [US3] In `packages/verification/src/summary/failure-summary.ts` render the `flaky` line per command (F155-FR-031); done when T072 passes.
- [x] T074 [US3] Write `packages/cli/test/engine/notice-ingress-155.test.ts`: every new line of the notice passes the one ingress (`checkOutputPortOf`, `gate-feedback.ts:85`), a redactor drop gives the mark and the frame stays, and the lines stand inside the engine-labelled frame (F155-FR-029, -075).
- [x] T075 [US3] Write `packages/cli/test/engine/rejection-block-155.test.ts`: a **guard test** that the next attempt's rejection block (F103-FR-032) carries the notice's full feedback, digest included (F155-FR-052).
- [x] T076 [US3] Write `tests/inertness/155/digest-parity.test.ts`: under `parity` the digest is delivered as row 126 rules (F155-FR-025).

**Checkpoint**: Phase 6. T069, T071, T072, T074 to T076 green.

## Phase 7: US3 — `not ok` as a marker (Priority: P3)

**Goal**: with the switch on, `node --test` failures are listed under `Failing assertions / tests:`.
**Switch**: `loop.digest.markerNotOk` (off; `v1` under `parity`).
**Independent test**: on FX-155-TAP the `not ok` lines are listed under the heading and not in the tail alone (F155-FR-028).

- [x] T077 [US3] Write `packages/verification/test/marker-vocabulary-155.test.ts`: the failing test that vocabulary `v2` lists `not ok ` lines under the heading (at most 40, then `… <n> more`) and `v1` gives the as-is bytes (F155-FR-027, -028).
- [x] T078 [US3] In `packages/verification/src/summary/failure-summary.ts` replace `MARKER_PREFIXES` (:59) by `MARKER_VOCABULARIES` (`v1`: the three prefixes; `v2`: `v1` and `not ok `) with `MARKER_PREFIXES` kept as `v1`, and let `renderFailureSummary` take the vocabulary, default `v1` (F155-FR-028); done when T077 passes.
- [x] T079 [US3] In `packages/cli/src/engine/gate-feedback.ts` `failureSummaryOf` (:138) pass the vocabulary given in `RedGateFeedbackInput` (F155-FR-028).
- [x] T080 [US3] In `packages/cli/src/engine/run-feature.ts` `feedbackOfAFailedGate` pass `v2` when `loop.digest.markerNotOk` is on (F155-FR-027).
- [x] T081 [US3] Write `packages/cli/test/engine/marker-not-ok-155.test.ts` on FX-155-TAP: with the switch on the `not ok` lines stand under the heading; off, the notice bytes equal the baseline of T033 (F155-FR-028, F155-SC-002).
- [x] T082 [US3] Extend `packages/verification/test/failing-test-ids-155.test.ts`: on a `v2` notice `failingTestIdsOf` returns the TAP titles as printed (F155-FR-035).

**Checkpoint**: Phase 7. T077, T081, T082 green.

## Phase 8: US3 — the marks: baseline capture and out of scope (Priority: P3)

**Goal**: failing tests are marked baseline, flaky or out of scope; the gate is unchanged.
**Switch**: `loop.digest.marks` (off; refuses `on` until CQ-155-26 is answered).
**Independent test**: on FX-155-TAP the notice marks the base-tree failure `baseline` and the outside test `out-of-scope`; the gate's commands and exit code are identical with the marks off (F155-SC-007).

- [x] T083 [US3] Write `packages/core/test/baseline-mark-155.test.ts`: the failing test of `baselineMarkOf`: BM-1 `not captured`, BM-2 `baseline`, BM-3 no mark; never `not baseline` (F155-FR-032).
- [x] T084 [US3] Write `packages/core/src/gate/baseline-mark.ts` `baselineMarkOf(id, capture)` over the BM rows (F155-FR-032, -003); done when T083 passes.
- [x] T085 [US3] Write `packages/core/test/scope-mark-155.test.ts`: the failing test of `scopeMarkOf`: OS-1, OS-2, OS-3 (`scope not derivable` where the id and its marker line hold no path) (F155-FR-033).
- [x] T086 [US3] Write `packages/core/src/gate/scope-mark.ts` `scopeMarkOf(id, markerLine, writeScopes)` over the OS rows (F155-FR-033, -003); done when T085 passes.
- [x] T087 [US3] Write `packages/cli/src/engine/baseline-capture.ts` `captureTheBaseline(phase)`: materializes the phase's base snapshot into a temporary tree, runs the phase's declared gate commands there through the check runner, derives the failing ids, writes `features/<slug>/verification/phase<N>.base.json` (`specstride.baseline-capture/1`), removes the tree; a failure writes nothing and returns `not-captured` (F155-FR-032, -007).
- [x] T088 [US3] Write `packages/cli/test/engine/baseline-capture-155.test.ts` on FX-155-TAP: the record validates, the base-tree failure is in it, the workspace is untouched and the tree is removed; a failing capture gives `not-captured` and the run goes on (F155-FR-032, -007).
- [x] T089 [US3] In `packages/cli/src/engine/run-feature.ts` call `captureTheBaseline` at the start of a phase's first attempt for each new base fingerprint when `loop.digest.marks` is on, and implement the seams `baselineOfThePhase` and `writeScopesOfThePhase` (the canonical model's `SpecPhase.writeScope`, `canonical-spec-model.ts:47`) (F155-FR-032, -033).
- [x] T090 [US3] In `packages/verification/src/summary/failure-summary.ts` render the marks' text form of data-model.md D4 after each command's marker lines (`marks: baseline …`, `marks: out-of-scope …`, `baseline: not captured`) (F155-FR-032, -033).
- [x] T091 [US3] In `packages/cli/src/engine/gate-feedback.ts` pass the marks from `RedGateFeedbackInput` to the renderer, through the one ingress (F155-FR-029, -032).
- [x] T092 [US3] Write `packages/cli/test/engine/marks-155.test.ts` on FX-155-TAP: the baseline and out-of-scope marks stand in the notice; `baseline: not captured` where no capture exists (F155-FR-032, -033).
- [x] T093 [US3] Write `packages/cli/test/engine/marks-gate-unchanged-155.test.ts`: with the marks on and off, the gate's argv, order and exit code are identical (F155-SC-007, F155-FR-034).
- [x] T094 [US3] Write `packages/cli/test/engine/marks-budget-155.test.ts`: every failure, marked or not, counts toward the red-gate budget or the reject limit as F153-FR-020 and F105-FR-005 rule, and no mark reaches a critic input (F155-FR-034, -004).

**Checkpoint**: Phase 8. T083, T085, T088, T092 to T094 green; `governance.test.ts` still green.

## Phase 9: US3 — the diagnostician's reduced input (Priority: P3)

**Goal**: under CQ-155-04 A the diagnostician receives failing ids and exit codes only.
**Switch**: `loop.diagnostician.idsOnly` (off; refuses `on` until CQ-155-04 is answered; under B this phase's wiring is not used).
**Independent test**: on FX-155-TAP with a trial ruling of A, the recorded diagnostician prompt holds ids and exit codes and no marker line, tail or stream text (F155-SC-008).

- [x] T095 [US3] Write `packages/core/test/diagnostician-input-155.test.ts`: the failing test of `reducedForTheDiagnostician(notice)`: `### <id> — exit <n>` and the failing ids, one per line; no marker line, tail or stream text (F155-FR-030).
- [x] T096 [US3] Write `packages/core/src/recovery/diagnostician-input.ts` `reducedForTheDiagnostician(notice)` using `failingTestIdsOf` (F155-FR-030, -075); done when T095 passes.
- [x] T097 [US3] In `packages/cli/src/engine/run-feature.ts` `diagnoseThePhase` (:4127) pass `feedback` through the `diagnosticianInputOf` seam for a gate-death record when the switch is on (F155-FR-030).
- [x] T098 [US3] In `packages/cli/src/engine/run-feature.ts` `diagnoseThePhase` (:4128-4130) pass each gate-death `history` entry through the same seam (F155-FR-030).
- [x] T099 [US3] Write `packages/cli/test/engine/diagnostician-ids-only-155.test.ts` on FX-155-TAP with the trial ruling of CQ-155-04 set to A in a temporary ruling record: the recorded prompt holds ids and exit codes only, in 100 % of the calls (F155-SC-008, F155-FR-030).
- [x] T100 [US3] Write `packages/cli/test/engine/diagnostician-ids-only-ruling-155.test.ts`: with the ruling `null` the switch refuses `on` and the prompt is today's (F155-FR-030, -011).
- [x] T101 [US3] Write `packages/cli/test/engine/critic-input-unchanged-155.test.ts`: a **guard test** that the critic's and the accelerated attempt's inputs are byte-identical with the switch on and off (F155-FR-030, -004).

**Checkpoint**: Phase 9. T095, T099 to T101 green.

## Phase 10: US4 — the frozen streak and its key (Priority: P4)

**Goal**: the post-rejection order ends a phase on K consecutive equal keys, over durable notices.
**Switch**: `loop.stop.frozenSignature` with `.k` (off; refuses `on` until CQ-155-03, -16, -20 and -21 are answered).
**Independent test**: on FX-155-FROZEN with trial rulings, the order returns `end-phase` at attempt 3 (F155-SC-001's rule).

- [x] T102 [US4] Write `packages/core/test/frozen-signature-155.test.ts`: the failing test of `streakOf(records, k, keyOf)` and the FS rows: FS-0 off; FS-1 a newest attempt that is not a gate death or has no key; FS-2 the last K gate deaths at consecutive ordinals with equal keys; FS-3 otherwise (F155-FR-036, -037).
- [x] T103 [US4] Write `packages/core/src/stop/frozen-signature.ts` `streakOf` and `frozenSignatureOf(facts)` over `FROZEN_SIGNATURE_TABLE` (F155-FR-037, -003); done when T102 passes.
- [x] T104 [US4] Extend `packages/core/test/frozen-signature-155.test.ts`: a critic rejection or a commit-blocked attempt between gate deaths breaks the streak; a renamed test makes a new key (F155-FR-037).
- [x] T105 [US4] Write `packages/core/test/frozen-signature-reset-155.test.ts`: records moved aside by `--reset-counts` (F153-FR-021) are not read, so only a reset sets a streak aside; ordinals never restart (F155-FR-043, -071).
- [x] T106 [US4] In `packages/core/src/gate/limits.ts` `afterARejection` (:436) add the place after place 2 (:519-532) and before place 3 (:534): call `frozenStreakOf`; on `end-phase` return `go: "end-phase"` with the counts already written, `stepsRun` naming the place, no planner `next` and no archive beyond F101-FR-014's rule (F155-FR-037, -038, -044).
- [x] T107 [US4] Write `packages/core/test/gate/limits-end-phase-155.test.ts`: the order calls the diagnostician before the stop; `end-phase` spends no outer count and calls no planner; with the seam's default the order is unchanged (F155-FR-038, -044).
- [x] T108 [US4] In `packages/cli/src/engine/run-feature.ts` implement `keyOfTheNotice` and pass `frozenStreakOf` to `handleARejection` (:8304), reading the phase's notices from `features/<slug>/feedback/` up to this ordinal and `keyOf` with the marks and the ruling record (F155-FR-037, -043).
- [x] T109 [US4] Write `packages/cli/test/engine/frozen-resume-155.test.ts` on FX-155-FROZEN: a kill after the third notice and before the phase's end leaves a state from which the resumed run reaches the same end; the ordinals do not restart (F155-FR-043, -044, -073).
- [x] T110 [US4] Write `packages/cli/test/engine/frozen-k-155.test.ts`: K is read through the narrowing reader of T018; a project file with K = 2 ends the phase at attempt 2, one with K = 5 at attempt 3 (F155-FR-036, -010).

**Checkpoint**: Phase 10. T102, T104, T105, T107, T109, T110 green; `packages/core/test/gate/` unchanged.

## Phase 11: US4 — the phase ends `blocked`; the run goes on (Priority: P4)

**Goal**: the frozen phase ends not approved with its trail; the run continues with the next admissible phase; dependants are skipped; the run never ends `finished`.
**Switch**: `loop.stop.frozenSignature` (off; the end's blocked reason is CQ-155-03's).
**Independent test**: on FX-155-DEPS phase 2 is skipped, phase 3 runs, the run ends `blocked-on-human` with exit 2 (F155-SC-010).

- [x] T111 [US4] In `packages/cli/src/engine/run-feature.ts` on `end-phase` write the trail `features/<slug>/stops/phase<N>.json` (`specstride.frozen-streak/1`: the key, K, the first and last ordinal, the marks, the decisions `amend`, `split`, `refuse`, one gist line per archived attempt) before the phase outcome returns (F155-FR-040, -008).
- [x] T112 [US4] Write `packages/cli/test/engine/frozen-trail-155.test.ts` on FX-155-FROZEN: the trail validates and holds the fields of data-model.md D7 (F155-FR-040).
- [x] T113 [US4] In `packages/cli/src/engine/run-feature.ts` `runOnePhase` map `end-phase` to the phase outcome `blocked` with no approval record, the attempts kept as `gate-failed` (F155-FR-038).
- [x] T114 [US4] Write `packages/cli/test/engine/frozen-no-calls-155.test.ts`: after the stop no proposer, critic or diagnostician call is made for the phase (F155-SC-009, F155-FR-038).
- [x] T115 [US4] Write `packages/core/test/phase-admission-155.test.ts`: the failing test of `phaseAdmissionOf`: PA-1 skip when an effective dependency is blocked or skipped; PA-2 run; PA-9 a run with a blocked phase ends `halt-blocked-on-human`; PA-8 otherwise as-is (F155-FR-041, -042).
- [x] T116 [US4] In `packages/core/src/engine/run-loop.ts` `runLoop` (:148-157) continue past a `blocked` outcome when the `phaseAdmission` seam is given, skip a phase PA-1 refuses, and end by PA-9 (F155-FR-041, -042); done when T115 passes.
- [x] T117 [US4] In `packages/cli/src/engine/run-feature.ts` implement `phaseAdmission` with `effectiveDependenciesOf` (`packages/core/src/phase-queue/validation-queue.ts:74`) over the canonical model and emit `phase.skipped` (`reason: prerequisite-blocked`) for each skip (F155-FR-041).
- [x] T118 [US4] In `packages/cli/src/engine/run-feature.ts` end a run with a blocked phase through the existing `blocked` event and terminal record: engine exit 2, the stop reason and blocked reason read from the ruling record (CQ-155-02 A; CQ-155-03), state `blocked-on-human`, `retryable` false (F155-FR-039, -042).
- [x] T119 [US4] Write `packages/cli/test/engine/frozen-deps-155.test.ts` on FX-155-DEPS with trial rulings: phase 2 skipped with its reason, phase 3 run, the run ends `blocked-on-human` with exit 2 and never `finished` (F155-FR-041, -042).
- [x] T120 [US4] Write `packages/cli/test/engine/frozen-no-relaunch-155.test.ts`: the supervisor's relaunch table reads the stop as non-transient and does not relaunch (F155-FR-039, -073).
- [x] T121 [US4] Write `packages/cli/test/engine/frozen-closed-sets-155.test.ts`: on the fixture set, the exit codes, stop reasons and run states with the switch on are a subset of those with it off plus the one ruled member (F155-SC-010, F155-FR-002).
- [x] T122 [US4] Write `packages/cli/test/engine/frozen-off-155.test.ts`: with every switch of this feature off, no phase of FX-155-FROZEN ends by a frozen signature (F155-FR-045).

**Checkpoint**: Phase 11. T112, T114, T115, T119 to T122 green; `governance.test.ts` and `parity.test.ts` still green.

## Phase 12: The tier-A trial on the stub engine (Priority: P1–P4)

**Goal**: tier A is trialled at no quota cost and its record written; nothing turns on.
**Switch**: none (the trial changes one switch per arm; the record turns nothing on).
**Independent test**: the replay of 153 counts 117 attempts against 319 under the rule (F155-SC-001).

- [x] T123 Write `tests/rejections/155/replay-153.test.ts`: an engine replay of the post-rejection order over the frozen notices of `recorded-153-workspace/` with K = 3 and the trial ruling CQ-155-20 = A in a temporary ruling record (the record holds bare notices, the form M1 was measured in; under B the count is not reproduced and the test says so): the rule fires on phases 4 and 12 at attempt 3 and on no phase that approved within 3 attempts; 8 phases end by it; 117 attempts against 319, asserted as a count (F155-SC-001).
- [x] T124 Write `tests/rejections/155/replay-152.test.ts`: the same over `recorded-152-workspace/`: 59 against 73 (F155-SC-001).
- [x] T125 Write `tests/rejections/155/replay-off.test.ts`: the replay of 153 with every switch off writes records byte-identical to today's (F155-SC-002).
- [x] T126 In `scripts/trial.mjs` add `--case <FX-id>` to run one fixture of the file `--fixtures` names (F155-FR-011).
- [x] T127 In `scripts/trial.mjs` add `--tier A` to run every switch of tier A in turn, one switch per arm (F155-FR-011).
- [x] T128 In `scripts/trial.mjs` add `--ruling CQ-155-nn=X`: writes a temporary ruling record into the fixture's control root, read through `rulingOf`'s root; the repository's record is never written (F155-FR-011).
- [x] T129 Write `scripts/test/trial-155.test.mjs`: `--case`, `--tier` and `--ruling` work on FX-155-FROZEN and the repository's `rulings-155.json` is unchanged afterwards (F155-FR-011).
- [x] T130 Run `node scripts/trial.mjs --tier A --fixtures specs/155-true-rejections/contracts/fixtures-155.json` with the trial rulings of quickstart.md and commit the records under `specs/155-true-rejections/trials/` (F155-FR-011, F155-SC-013).
- [x] T131 Write `specs/155-true-rejections/verified.md` in the form of `specs/154-concurrency-and-parallelism/verified.md`: the rows each arm measured, TRI-1 to TRI-3, the fixtures not exercised named, the trial rulings used, and the sentence that the record turns nothing on (F155-FR-009, -011).
- [x] T132 Write `tests/rejections/155/wording.test.ts`: the trial records, `verified.md`, the report's rows and the bound line contain no forecast word (F155-FR-009, -076).

**Checkpoint**: Phase 12. T123 to T125, T129, T132 green; the trial records exist. **Tier A's gate**: the owner reads `verified.md` and writes a register row per switch (after CQ-155-19's reconciliation); tier B is built next.

## Phase 13: US5 — the moving signature and the cap (Priority: P5)

**Goal**: a gate death's signature is its failing ids; the diagnostician runs on a new signature, capped.
**Switches**: `loop.diagnostician.signatureSource` (off); `loop.diagnostician.cap` (off; refuses `on` until CQ-155-24 is answered).
**Independent test**: on FX-155-MOVING the diagnostician is called twice; on FX-155-FROZEN once (F155-SC-005).

- [x] T133 [US5] Write `packages/core/test/signature-source-155.test.ts`: the failing test of `signatureSourceOf`: DS-0 to DS-3 (F155-FR-046, -047).
- [x] T134 [US5] Write `packages/core/src/gate/signature-source.ts` `signatureSourceOf(facts)` over the DS rows (F155-FR-046, -003); done when T133 passes.
- [x] T135 [US5] In `packages/cli/src/engine/run-feature.ts` `signatureOfTheRecord` (:8283-8299) for a gate death, when DS-1 holds, return the canonical list of `failingTestIdsOf` joined as F101-FR-019 joins ids; on DS-2 keep the `all-tasks` fallback and its event (F155-FR-046).
- [x] T136 [US5] Write `packages/cli/test/engine/signature-test-ids-155.test.ts`: a gate death with ids gets the `test-ids` signature; one with none gets `all-tasks` and `recovery.unmet-report-fallback`; a critic rejection and a commit-blocked approval keep F101-FR-019's form (F155-FR-046, -047, F155-SC-005).
- [x] T137 [US5] In `packages/cli/src/engine/run-feature.ts` `diagnoseThePhase` (:4061) record each call as `specstride.lever-call/1` with the signature source and the signature's hash (F155-FR-048, -023).
- [x] T138 [US5] Write `packages/cli/test/engine/stale-diagnosis-155.test.ts`: a repeated signature emits `recovery.stale-diagnosis` (:5995) and ends nothing (F155-FR-048).
- [x] T139 [US5] Write `packages/core/test/diagnostician-cap-155.test.ts`: the failing test of `diagnosticianCapOf`: DC-1 to DC-4 (F155-FR-049).
- [x] T140 [US5] Write `packages/core/src/lever/diagnostician-cap.ts` `diagnosticianCapOf(facts)` over `DIAGNOSTICIAN_CAP_TABLE` (F155-FR-049, -003); done when T139 passes.
- [x] T141 [US5] In `packages/cli/src/engine/run-feature.ts` `aDiagnosisIsDue` (at the `handleARejection` call, :8304) consult the `diagnosticianCallAllowed` seam after `theDiagnosisRule`; a refusal writes a warning and no hint (F155-FR-049, -051).
- [x] T142 [US5] In `packages/cli/src/engine/run-feature.ts` print the cap line at launch as a count and a multiplier when `loop.diagnostician.cap` is on (F155-FR-049, -021).
- [x] T143 [US5] Write `packages/cli/test/engine/diagnostician-cap-155.test.ts`: at the cap no call is made, no hint is written, only a warning is recorded, nothing pauses; with the ruling `null` the switch refuses `on` (F155-FR-049, -051).
- [x] T144 [US5] Write `packages/cli/test/engine/hint-reaches-155.test.ts`: a hint written on a new signature reaches the next attempt's rejection block (F103-FR-032) (F155-FR-051).
- [x] T145 [US5] Write `packages/cli/test/engine/oscillation-unchanged-155.test.ts`: a **guard test** that `checkForOscillation` receives today's input for gate deaths and the tier bump's K is untouched with the switch on (F155-FR-050).
- [x] T146 [US5] Write `packages/cli/test/engine/moving-155.test.ts` on FX-155-MOVING and FX-155-FROZEN: two diagnostician calls where the failing set changes once, one where it holds (F155-SC-005, F155-FR-048).

**Checkpoint**: Phase 13. T133, T136, T138, T139, T143 to T146 green.

## Phase 14: US6 — the handoff and the grounding docs (Priority: P6)

**Goal**: the next pass finds the failing output in its handoff; the critic is grounded in the docs the tasks name.
**Switches**: `loop.feedback.handoffOutput` (with `carry.ledger_handoff`); `loop.feedback.groundingDocs` (both off).
**Independent test**: on FX-155-TAP the handoff holds the digest's marker lines and ids beside the pointer; on a fixture with a docs file named by a task, the critic prompt holds its excerpt.

- [x] T147 [US6] Write `packages/core/test/carry/handoff-digest-155.test.ts`: the failing test that `buildHandoff` with a digest holds its marker lines and ids beside the pointer, cut to the cap (marker lines first, then ids, the pointer always kept) (F155-FR-053).
- [x] T148 [US6] In `packages/core/src/carry/handoff.ts` `buildHandoff` (:268) add the digest block of T147 (F155-FR-053); done when T147 passes.
- [x] T149 [US6] In `packages/cli/src/engine/run-feature.ts` (the handoff call by `carry.ledger_handoff`, :5319) pass the newest red-gate notice's digest when both switches are on (F155-FR-053).
- [x] T150 [US6] Write `packages/cli/test/engine/handoff-digest-155.test.ts` on FX-155-TAP: the handoff of the pass after a red gate holds the digest, within the cap; with either switch off it is today's (F155-FR-053).
- [x] T151 [US6] Write `packages/core/test/critic-input/grounding-docs-155.test.ts`: the failing test that the docs files the phase's tasks name join the path list after today's paths, under F117-FR-013's cap of 12 (F155-FR-054).
- [x] T152 [US6] In `packages/core/src/critic-input/grounding/resolve.ts` add the named docs files to the path list under the cap and the same budget (F155-FR-054); done when T151 passes.
- [x] T153 [US6] In `packages/cli/src/engine/run-feature.ts` pass the docs paths of the phase's tasks, read through the canonical model, when `loop.feedback.groundingDocs` is on (F155-FR-054).
- [x] T154 [US6] Write `packages/cli/test/engine/grounding-docs-155.test.ts`: the critic prompt holds the docs excerpt, the budget is unchanged, and no digest or count enters it (F155-FR-054, -004).

**Checkpoint**: Phase 14. T147, T150, T151, T154 green.

## Phase 15: US6 — the declared oracle (Priority: P6)

**Goal**: a declared oracle is pinned in the contract and a change by the proposer changes nothing the gate compares.
**Switch**: `loop.feedback.oracle` (off).
**Independent test**: on FX-155-ORACLE the contract holds the oracle's hash and a proposer edit halts the run as a changed source.

- [x] T155 [US6] Write `packages/pipeline/test/contract/oracle-155.test.ts`: the failing test that a plan's oracle declaration gives an `oracles[]` entry (`specstride.oracle-declaration/1`) with the expected content's hash and its source line (F155-FR-055, -008).
- [x] T156 [US6] In `packages/pipeline/src/contract/draft/complete.ts` `completeDraft` (:160) read the declared oracles and write `oracles[]`, hashed with the contract (F155-FR-055); done when T155 passes.
- [x] T157 [US6] In `packages/pipeline/src/contract/draft/complete.ts` add each oracle path to the contract's declared sources so the run's changed-source check reads it (F155-FR-055).
- [x] T158 [US6] Write `packages/cli/test/engine/oracle-change-155.test.ts` on FX-155-ORACLE: a stub proposer that edits the oracle halts the run as a changed source (`source-changed`, exit 3) and the pinned hash is unchanged (F155-FR-055).
- [x] T159 [US6] Write `packages/pipeline/test/contract/oracle-no-command-155.test.ts`: a **guard test** that no verification command is added by an oracle declaration (XIV) (F155-FR-055).

**Checkpoint**: Phase 15. T155, T158, T159 green.

## Phase 16: US7 — the slice check (Priority: P7)

**Goal**: a slice that cannot pass is refused at validation, before any model call.
**Switch**: `launch.sliceCheck` (off; refuses `on` until CQ-155-07's ids are answered; binds the product's path only until CQ-155-25 is answered).
**Independent test**: on FX-155-SLICE promotion exits 20 with the blockers named and 0 model calls (F155-SC-016).

- [x] T160 [US7] Write `packages/core/test/slice-check-155.test.ts`: the failing test of `sliceCheckOf`: SX-0 to SX-6, the finding ids read from the table's data and the ruling record (F155-FR-057, -058, -059, -060, -061).
- [x] T161 [US7] Write `packages/core/src/slice-check/slice-check.ts` `sliceCheckOf(phase, facts)` over `SLICE_CHECK_TABLE`, returning findings in F107's finding shape with severity, class (`verification-commands` or `open-blocker`), source line and provenance (F155-FR-057, -061, -003); done when T160 passes.
- [x] T162 [US7] In `packages/core/src/slice-check/slice-check.ts` add `sliceFactsOf(tasks, verificationPlan, exists)`: the declared expected result of a verification declaration from the field CQ-155-27 names (no such field exists today; while the row is `null` the fact is absent and SX-1 records `unchecked` with its reason), a prose request for failing tests, the repository-relative paths a task names and whether each exists (through the port `exists`), the declared oracles and the write scopes (F155-FR-057, -058, -059, -060).
- [x] T163 [US7] In `packages/pipeline/src/contract/draft/complete.ts` (:343-375) append the findings of `sliceCheckOf` for every phase when `launch.sliceCheck` is on, and write the `sliceCheck` block (`specstride.slice-check/1`) (F155-FR-056, -062).
- [x] T164 [US7] In `packages/pipeline/src/contract/launch/dry-run.ts` print every slice finding with its id, source line and provenance, and stop (F155-FR-062).
- [x] T165 [US7] Write `packages/pipeline/test/contract/slice-red-suite-155.test.ts` on FX-155-SLICE: the declared non-zero expectation gives an open blocker naming the task; the contract stays `draft`; validation exits 20 through `validate/rules.ts:945`; 0 model calls (F155-SC-016, F155-FR-058, -062).
- [x] T166 [US7] Write `packages/pipeline/test/contract/slice-artifact-155.test.ts`: an absent named path gives an open blocker whose source is the task's line, printed by the dry run (F155-FR-059, -062).
- [x] T167 [US7] Write `packages/pipeline/test/contract/slice-prose-155.test.ts`: a prose-only request gives a warning with provenance and the launch is not refused (F155-FR-058).
- [x] T168 [US7] Write `packages/pipeline/test/contract/slice-oracle-155.test.ts`: a declared oracle inside a write scope gives an open blocker; with no oracle declared the check is `unchecked` with its reason and refuses nothing (F155-FR-060).
- [x] T169 [US7] Write `packages/pipeline/test/contract/slice-unreadable-155.test.ts`: an unreadable canonical model gives `unchecked` with its reason and no refusal (F155-FR-007).
- [x] T170 [US7] Write `packages/pipeline/test/contract/slice-no-bypass-155.test.ts`: no comment, mode or setting clears a slice blocker, and the host's promotion does not resolve it (F155-FR-056, -062).
- [x] T171 [US7] Write `packages/cli/test/engine/slice-no-critic-155.test.ts`: a **guard test** that the slice check's pass reaches no critic input (F155-FR-056).

**Checkpoint**: Phase 16. T160, T165 to T171 green. **Tier B's gate**: one live run of one feature with tier B's switches on, read with P1's report by the owner (F155-SC-011, -012), then a register row per switch.

## Phase 17: US8 — the fixture exemption (Priority: P8) ⏸ CQ-155-08 (form)

**Goal**: a `cg-*` shape under a test or fixture path no longer blocks the approval commit; a registered secret still does.
**Switch**: `commitGate.fixtureExemption` (off; this phase starts only after CQ-155-08's form is answered A; under B Complexity Tracking records the deviation first; under C the phase is not built).
**Independent test**: on FX-155-CGATE the shape under a test path passes and the same shape under `src/` is blocked.

- [x] T172 [US8] Write `packages/kernel/test/commit-gate-exempt-155.test.ts`: the failing test of FE-1 to FE-3 on the fake commit-gate fixtures: a `cg-*` shape under a test path is exempt, under `src/` blocked, a registered secret under a test path blocked (F155-FR-063).
- [x] T173 [US8] In `packages/kernel/src/redactor/commit-gate-rules.ts` (:154-162) read the effect `exempt` and the fields `shapes`, `paths` and `never` of an engine rule; a project rule with `exempt` is refused as today (F155-FR-063); done when T172 passes.
- [x] T174 [US8] In `packages/kernel/data/commit-gate/engine-v1.json` add the rule `cg-fixture-exempt` of data-model.md D12, read only when `commitGate.fixtureExemption` is on (F155-FR-063).
- [x] T175 [US8] Write `packages/kernel/test/commit-gate-hash-155.test.ts`: the rule data's hash changes the launch contract's pinned hash (F152-FR-017) (F155-FR-063).
- [x] T176 [US8] Write `packages/cli/test/engine/commit-gate-exempt-155.test.ts` on FX-155-CGATE: the approval commit is not blocked by the shape under a test path, and `specstride scan` still reports it (the residual risk's backstop) (F155-FR-063, -064, F155-SC-006).
- [x] T177 [US8] Write `packages/kernel/test/commit-gate-project-155.test.ts`: a **guard test** that a project rule may still only add a block (F155-FR-063, -010).

**Checkpoint**: Phase 17. T172, T175 to T177 green.

## Phase 18: US8 — the capacity reply (Priority: P8) ⏸ CQ-155-09

**Goal**: a harness-capacity reply is waited out, never scored; the re-call is a fresh session with a fresh nonce.
**Switch**: the register row of CQ-155-09 (this phase starts only after it is answered; its state under `parity` stays unconfirmed until then).
**Independent test**: on FX-155-QUOTA no verdict is counted for the quota line and the next call carries a new nonce.

- [ ] T178 [US8] Write `packages/cli/test/engine/critic-quota-recall-155.test.ts`: the failing test that the re-call after a quota wait carries a new session id, a new nonce and the prompt rebuilt for that nonce (F155-FR-067).
- [ ] T179 [US8] In `packages/cli/src/engine/critic-quota.ts` (:122-150) and `packages/cli/src/engine/run-feature.ts` `callTheCriticThroughQuota` (:7048-7089) mint the new session id and nonce and rebuild the prompt on every re-call (F155-FR-067); done when T178 passes.
- [ ] T180 [US8] Write `packages/cli/test/engine/critic-quota-wait-155.test.ts` on FX-155-QUOTA: a quota line is classified before any verdict is looked for, the run pauses, nothing is spent, and the re-call's lever call record counts 0 (F155-FR-065, -066, -023, -071).
- [ ] T181 [US8] Write `packages/cli/test/engine/critic-quota-malformed-155.test.ts`: an unrecognised reply, and a reply after the wait ceiling, are MALFORMED and count as rejected (F155-FR-065).
- [ ] T182 [US8] Write `tests/inertness/155/quota-wait-parity.test.ts`: under `parity` the wait runs only as its register row rules, and this test reads the row's answer from the ruling record (F155-FR-074, -068).

**Checkpoint**: Phase 18. T178, T180 to T182 green. **Tier C's gate**: a live trial counting zero occurrences of both classes (F155-SC-006, F155-FR-068).

## Phase 19: US9 and G10 — the panel stays unbuilt; the red team's channels

**Goal**: no panel exists in any configuration; each re-opened channel has its test.
**Switch**: none.
**Checkpoint**: every test of this phase green.

- [ ] T183 [US9] Write `tests/inertness/155/one-critic.test.ts`: in every configuration of this feature's switches, one critic call exists per judged gate and no second critic-class call record exists for a gate (F155-FR-069, -070).
- [ ] T184 Write `tests/rejections/155/channel-v16.test.ts`: the streak restarts only by rule, and the quota re-call and the narrowing spend no count and no budget (F155-FR-071).
- [ ] T185 Write `tests/rejections/155/channel-v17.test.ts`: every bound record and line is in calls and cost; no token unit appears (F155-FR-072).
- [ ] T186 Write `tests/rejections/155/channel-v19.test.ts`: the stop lands between attempts with its records durable, and no supervisor relaunches it (F155-FR-073).
- [ ] T187 Write `tests/rejections/155/channel-v20.test.ts`: every switch of this feature is off in both suites (F155-FR-074).
- [ ] T188 Write `tests/rejections/155/channel-v21.test.ts`: test titles and paths written by a stub proposer enter the notice only through the one ingress, framed and capped, and reach the diagnostician as ids only under CQ-155-04 A (F155-FR-075).
- [ ] T189 Write `tests/rejections/155/channel-v27.test.ts`: no run file is attributed by hash alone and no share is printed as a speed-up (F155-FR-076).
- [ ] T190 Write `tests/rejections/155/no-classifier.test.ts`: a **guard test** that no model call classifies a rejection: every class of the report and every mark comes from a table with a rule id (F155-FR-005, -003).

## Phase 20: Polish — fixtures, trials, register-row drafts

**Goal**: the feature's records, documents and owner-facing drafts are complete; no switch is turned on.
**Switch**: none.
**Checkpoint**: the full test set of this feature passes serially (`node tests/isolate.ts <node> --test tests/rejections/155/*.test.ts tests/inertness/155/*.test.ts`), and no switch is on.

- [ ] T191 Write `docs/options/true-rejections.md`: each of the 13 switches, its default, its `parity` value, the ruling it waits on and the register row it needs; no saving promised (F155-FR-001, -009, -011).
- [ ] T192 Write `specs/155-true-rejections/register-rows-draft.md`: one draft register row per switch naming its output fields (spec.md "Rows of the `parity` profile"), with no id (CQ-155-19 A) (F155-FR-001, -045).
- [ ] T193 Write `specs/155-true-rejections/amendments-draft.md`: the 19 amendment rows of spec.md with the text each needs, the ruling it waits on, and the version bump of CQ-155-22 (F155-FR-002).
- [ ] T194 Write `specs/155-true-rejections/residual-risks.md`: the fixture exemption's residual risk in the form of spec 153's L-1 and L-2, and that the class is not at zero if CQ-155-08 is answered C (F155-FR-064).
- [ ] T195 Extend `tests/fixtures/155/README.md` with the trial rulings each fixture needs and the command of quickstart.md that runs it (F155-FR-011).
- [ ] T196 Write `tests/rejections/155/fixtures-index.test.ts`: every fixture of `contracts/fixtures-155.json` exists and every F155-SC-001 to -017 is served by a fixture or named a live-trial criterion (F155-SC-011, -012) (F155-FR-011).
- [ ] T197 Write `tests/rejections/155/schemas-boundary.test.ts`: every record this feature writes on the fixtures validates against its schema of `packages/contracts/schemas/155/` (F155-FR-008).
- [ ] T198 Write `tests/rejections/155/degrade.test.ts`: a digest that cannot be built keeps the frame and the placeholder; a baseline not captured prints `not captured`; a report row that cannot be derived prints "not derivable"; a slice check that cannot read the model records `unchecked`; none stops a run (F155-FR-007).
- [ ] T199 Write `tests/rejections/155/pure-tables.test.ts`: the modules of plan.md "Core purity" import neither `node:fs` nor `node:child_process` (F155-FR-003).
- [ ] T200 Write `tests/rejections/155/narrowing.test.ts`: no comment, mode or setting raises K, the cap or the bound, or bypasses the slice check (F155-FR-010, -056).
- [ ] T201 Write `tests/rejections/155/governance-final.test.ts`: re-runs `tests/inertness/155/governance.test.ts` with every switch of tiers A and B on under trial rulings: the critic is the only source of a verdict, the gate runs in full, one approval and one commit per approved phase (F155-FR-004, -006).
- [ ] T202 Write `tests/rejections/155/no-new-exit-code.test.ts`: the exit codes observed on every fixture with every switch on under trial rulings are members of `packages/contracts/data/exit-codes.json` (F155-FR-002).
- [ ] T203 Write `tests/rejections/155/tiers.test.ts`: the order of `tasks.md` phases matches plan.md "Phases in build order" and no tier B or C switch reads `on` in `parity-profile.json` (F155-FR-011).
- [ ] T204 Re-run `node scripts/trial.mjs --tier A --fixtures specs/155-true-rejections/contracts/fixtures-155.json` after Phases 13 to 19 and append to `specs/155-true-rejections/verified.md` that the tier-A records are unchanged (F155-FR-011).
- [ ] T205 Write `specs/155-true-rejections/live-trial-b.md`: the live trial of tier B as the owner runs it (one feature, tier B's switches on, the report of P1), the rows it must state (F155-SC-011, -012), and that it forecasts nothing (F155-FR-009, -011).
- [ ] T206 Write `specs/155-true-rejections/live-trial-c.md`: the fake-then-live trial of tier C (F155-SC-006, F155-FR-068).
- [ ] T207 Update `specs/155-true-rejections/quickstart.md` with the real output of steps 1 to 6 from T130 (F155-FR-011).
- [ ] T208 Write `tests/rejections/155/coverage.test.ts`: every F155-FR-001 to -076 is cited by a task of `specs/155-true-rejections/tasks.md` and by a test file of this feature (F155-FR-003).

**Checkpoint**: Phase 20. The full test set of this feature is green serially; `parity-profile.json` shows every switch of this feature `off`; the owner holds the register-row drafts, the amendment drafts and the trial records.

## Dependencies & Execution Order

- Phase 1 (data) before every other phase; Phase 2 (seams, the key, fixtures) before 3 to 19.
- Tier A in order: 3, 4 (P1); 5 (P2); 6, 7, 8, 9 (P3); 10, 11 (P4); 12 (the trial). The MVP is Phases 1 to 4.
- Tier B after Phase 12: 13 (P5) needs 7 and 10; 14 and 15 (P6) need 6; 16 (P7) needs only 1 and 2.
- Tier C: 17 and 18 need only 1 and 2, and start only after their rulings (⏸).
- 19 after 16, and after 17 and 18 where they are built (they may wait on their rulings); 20 last.

### Ruling gates

| Phase | Waits on | Until answered |
|---|---|---|
| 8 | CQ-155-26 | the code lands; `loop.digest.marks` refuses `on` |
| 9 | CQ-155-04 | the code lands; `loop.diagnostician.idsOnly` refuses `on` |
| 10, 11 | CQ-155-03, -16, -20, -21 | the code lands; `loop.stop.frozenSignature` refuses `on`; the trial uses `--ruling` |
| 12 | CQ-155-18 | the trial record says the dependency skip ran on FX-155-DEPS's declared dependencies |
| 13 | CQ-155-24 | the code lands; `loop.diagnostician.cap` refuses `on` |
| 16 | CQ-155-07 (ids), -25, -27 | the code lands; `launch.sliceCheck` refuses `on`; the skill path is unbound |
| 17 | CQ-155-08 (form) | the phase does not start ⏸ |
| 18 | CQ-155-09 | the phase does not start ⏸ |

CQ-155-23 (unverified) gates nothing: DS-0 and DS-2 keep the fallback as it is.

### Within each phase

ID order is execution order. A test task precedes the task that makes it pass. `run-feature.ts`,
`limits.ts`, `run-loop.ts`, `failure-summary.ts` and `complete.ts` are changed by one pass at a time.

## Parallel Examples

```text
# Phase 1 only: T003, T004, T005, T006, T007, T008 write different files with no dependency.
# Everywhere else the engine's shared files are changed in order by one pass.
```

## Implementation Strategy

1. **MVP**: Phases 1 to 4. The loop measures its rejections by source over the whole feature.
2. **Then the rest of tier A**: Phase 5 (the bound), Phases 6 to 9 (the failure named), Phases 10 and 11 (the stop), Phase 12 (the trial on the stub engine, at no quota cost).
3. **Tier B**, after the owner reads tier A's record: Phases 13 to 16, then the live trial.
4. **Tier C**, by ruling: Phases 17 and 18. **The panel** (Phase 19) is never built.
5. **Polish**: Phase 20.

Each phase is at most 20 tasks and ends at a checkpoint: run this feature through the engine one
phase at a time, and stop to check at each checkpoint.
