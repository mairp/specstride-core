# Implementation Plan: True rejections (feature 155)

**Branch**: `155-true-rejections` (a label; the directory is `specs/155-true-rejections`; the git branch is `feat/155-true-rejections`) | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md) | **Stage 1**: [constitution-grounding.md](constitution-grounding.md)

**Input**: `specs/155-true-rejections/spec.md` (76 requirements in G0 to G10, 17 success criteria, 19 amendment rows, 24 clarification rows), `prompts/155-true-rejections/feature-input.md` and its `grounding-ledger.md` (rows T, E, M, K, Q, C, D, G), `research-synthesis.md`. Code read on `feat/155-true-rejections` @ `ca23ad19`, which holds `main` @ `2cf13d15` (feature 154 merged, PR #46) plus the two spec commits; no source file differs from `main`.

## Summary

Feature 155 makes every rejection the loop hands back **true and actionable**, in nine stories and three tiers the owner fixed on 2026-12-06. Tier A is built and trialled first, on the stub engine, at no quota cost: the report reads the whole feature and measures the rejections by source (P1); every lever that adds a model call is bounded and announced (P2); the red-gate notice names the failing tests from attempt 1, with `not ok` as a marker and baseline, flaky and out-of-scope marked, never selected away (P3); and a phase whose gate fails K = 3 times in a row on the same failing tests ends by itself with Principle VIII's distinct signal while the run goes on (P4). Tier B (P5 the moving signature, P6 feedback that repairs, P7 the slice check at launch) is built behind a live trial the owner reads. Tier C (P8 the two false-rejection classes, P9 the critic panel, specified and not built) is by ruling.

The count that orders the work, quoted and never extrapolated: under the rule "the phase ends at the attempt on which the K-th consecutive identical rejected notice is recorded", at K = 3 feature 153 would have spent 117 attempts against 319 (M1, M1a). A count under the stated rule, never a forecast.

| Deliverable | What it is | Requirements |
|---|---|---|
| Across every slice | Switches, closed sets, pure tables, governance kept, degrade, schemas, no saving, narrowing only, the tiers | F155-FR-001…-011 |
| Measure (P1) | The reader attributes every run file by a durable record; five source classes and `unclassified`; notice rows; frozen-run rows; actionability shares with "not derivable" | F155-FR-012…-018 |
| The bound (P2) | Opt-in levers; counted at role and run scope; announced in calls and cost; narrows before anything pauses | F155-FR-019…-024 |
| The failure named (P3) | The digest on every gate death; `not ok` as a versioned marker; the canonical failing-test-id list; the `flaky` line; baseline and out-of-scope marks; the diagnostician's reduced input | F155-FR-025…-035 |
| The stop (P4) | K consecutive digests with the same ids and exit codes end the phase `blocked`; the trail; the run goes on; dependants skipped; never `finished`; durable streak | F155-FR-036…-045 |
| The moving signature (P5) | The test-id signature for a gate death; the diagnostician on a new signature, capped | F155-FR-046…-051 |
| Feedback that repairs (P6) | The digest in the handoff; named docs in the grounding snapshot; the declared oracle pinned at launch | F155-FR-052…-055 |
| The slice check (P7) | Three findings at validation; exit 20 through the existing blocker path | F155-FR-056…-062 |
| The false classes (P8) | The `cg-*` fixture exemption as engine rule data; the capacity reply waited out with a fresh nonce | F155-FR-063…-068 |
| The panel (P9) | Not built; the rule it would follow | F155-FR-069, -070 |
| The red team's channels | V-16, V-17, V-19, V-20, V-21, V-27 | F155-FR-071…-076 |

Approach: every decision is a pure table with a rule id in `core`, `verification` or `kernel`; the CLI engine, the inspect verbs and the pipeline contract code only wire. What exists is delivered before anything new is built: the digest exists and reached 8 of 227 notices (T17, M3); the report's reader exists and admits 7 of 34 run files (C20, C21, T16); a failure signature by command ids and exit codes exists at the micro-unit level and ends nothing (`packages/layer-micro/src/unit/signature.ts:31-61`, C8); the `calls` dimension exists at role scope in feature 127's ceilings (`packages/policy/src/budget/ceilings.ts:93`); the quota-line wait of the critic exists, unproven and unregistered (`run-feature.ts:7048-7089`, C22, C23, T27); and the phase-dependency reader of 154 exists (`packages/core/src/phase-queue/validation-queue.ts:74` `effectiveDependenciesOf`).

## Technical Context

**Language/Version**: TypeScript 5.x, `strict`, ECMAScript modules, on Node.js 22 or later. The trial reuses `scripts/trial.mjs` (feature 154) with a fixture file of this feature. The Language Ledger stays empty.

**Primary Dependencies**: `@specstride/contracts` and `@specstride/kernel` for the tables and schemas; `@specstride/verification` for the failure summary and its marker vocabulary (feature 105); `@specstride/policy` for the ceilings and the quota classifier (feature 127); the tree-store and check-runner ports (feature 100) for the baseline capture; the pipeline's contract code (feature 107) for the slice check. No npm dependency is added.

**Storage**: files only, written by the runtime root. New durable records, all behind their switch: the baseline capture record beside the verification record of the phase (`features/<slug>/verification/phase<N>.base.json`), the frozen-streak trail (`features/<slug>/stops/phase<N>.json`), the lever call records (in the control-plane ledger as a new kind, proposed under CQ-155-16). The canonical failing-test-id list is **not stored**: it is derived on every read from the durable notice (`features/<slug>/feedback/phase<N>.<k>.md`), so a resume reads the same streak (F155-FR-043, I). Nothing is written under the project's repository by a run, and the report writes no file (F155-FR-018).

**Testing**: `node:test` through `tests/isolate.ts`; the stub harnesses of `packages/cli/test/engine/loop-speed-helpers.ts`; fake binaries (XII); a fake TAP suite (`node --test` output with `not ok` lines). No test calls a model. Fixtures FX-155-REPLAY, -REPLAY152, -TAP, -FROZEN, -MOVING, -DEPS, -BOUND, -SLICE, -ORACLE, -CGATE and -QUOTA (`contracts/fixtures-155.json`; quickstart.md). The frozen record of 153 is the first case of the tier-A trial (F155-SC-001, -014, -015). The full suite is never run from this plan's tasks beside a live run.

**Target Platform**: Linux and macOS. Every macOS statement is `unverified` (feature 100, Decision 12).

**Project Type**: additions to existing packages only: `@specstride/core` (`report/`, `gate/`, `stop/` new, `lever/` new, `slice-check/` new, `engine/run-loop.ts`), `@specstride/verification` (`summary/`), `@specstride/kernel` (commit-gate rule data), `@specstride/policy` (the `calls` ceiling read), `@specstride/pipeline` (`contract/draft/`), `@specstride/cli` (wiring, `inspect/`).

**Terminology**: a *gate death* is an attempt whose verification gate failed (attempt kind `gate-failed`). A *bare notice* is a red-gate notice with no digest (no `### <id> — exit <n>` heading). The *key* of an attempt is what the stop compares: the canonical failing-test-id list and exit codes for a digest-bearing notice (F155-FR-035, -037), and under CQ-155-20 A the bytes of a bare notice. A *recorded read* is `specstride report` over a frozen copy of records; an *engine replay* re-runs the post-rejection order of a phase over its frozen notices with stub agents.

**Performance Goals**: starting values with low confidence, none of them a saving. The report over the frozen 153 workspace under 2 s (154's goal). The key of one notice derived in under 5 ms. The baseline capture costs one run of the phase's declared gate commands per base tree of a phase; it is no model call, so the bound of P2 does not count it, and its time is recorded in the capture record and counts inside the run's time cap.

**Constraints**: core, kernel and verification import neither `node:fs` nor `node:child_process` (`packages/contracts/data/package-graph.json`); no model classifies a rejection (F155-FR-005); no mark, digest, stop, hint or check reaches a verdict (F155-FR-004); no new exit code (F155-FR-002); no paid call in tests; no harness name in shared control flow.

**Scale/Scope**: 76 functional requirements in eleven groups (G0 11, G1 7, G2 6, G3 11, G4 10, G5 6, G6 4, G7 7, G8 6, G9 2, G10 6), 17 success criteria, 24 clarification rows (12 answered, 2 in part, 9 open or unverified, 1 not raised), 13 new switches plus the critic quota wait's row, 3 ruling rows raised at this stage (CQ-155-25, -26, -27), 19 cross-spec amendment rows, 10 new schemas, 11 rule tables, 11 fixtures.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution v3.0.3 of 2026-11-08, `/root/specstride-dsh/.specify/memory/constitution.md`, the newest engine copy (stage 1, "Constitution checked"). Each row is built from [constitution-grounding.md](constitution-grounding.md); "T-x" names its tension, "C n" its constraint carried into stage 2.

**The gate and the loop (I–V)**

- [x] I. ✅ PASS. The streak, the key and the stop are derived from durable notices and verification records on every read, never from events or a counter in memory (F155-FR-037, -043; C 1, 3). The baseline capture is a record written before the attempt it marks (F155-FR-032). The report reads records only.
- [x] II. ✅ PASS. Nothing in this feature approves. The stop ends a phase **not approved** with the existing outcome `blocked`; no approval record, no planner `next`, no outer count (F155-FR-038; C 1). The marks are marks: the gate runs its full declared set and every failure counts (F155-FR-034; C 13). The critic sees no digest, count or history (F155-FR-004, SC-008). A quota re-call mints a fresh session and nonce (F155-FR-067; C 19). The panel is not built (F155-FR-069). **Cannot be justified away; no deviation.**
- [x] III. ✅ PASS. Test output, test titles and paths enter only through the one ingress, redacted with fail-closed drop, capped, engine-labelled (F155-FR-029; C 7). The baseline is captured by the runtime, never by the proposer (C 14). Project configuration narrows only: K, the cap and the bound may be lowered, never raised (F155-FR-010; C 3, 20). The diagnostician gets ids and exit codes only under CQ-155-04 A (C 8). **Cannot be justified away; no deviation.**
- [x] IV. ✅ PASS. The out-of-scope mark, the slice check and the dependants' skip read task text, write scopes and dependencies through the canonical model (`SpecPhase.dependsOn`, `.writeScope`, `packages/contracts/src/records/generated/canonical-spec-model.ts:40, :47`); no private parser of `tasks.md` is added (C 5, 14).
- [x] V. ✅ PASS. The report is an observer; the stop decides on records, not events (T-l). A notice that cannot be digested keeps the frame and the placeholder; a failed part degrades (F155-FR-007).

**The product and its edges (VI–XII)**

- [x] VI. ✅ PASS. Strict TypeScript; ten new schemas (contracts/schemas/), each validated at its boundary (F155-FR-008; C 24); no package or dependency added.
- [x] VII. ✅ PASS. The capacity reply is read by the feature-127 classifier, never by a harness name (F155-FR-065).
- [x] VIII. ✅ PASS. The stop is what VIII asks of a run that cannot progress: "says so with a distinct signal; it does not loop" (K3). The signal is the stop reason of CQ-155-02 A (answered); its blocked reason is CQ-155-03 (open; both branches planned).
- [x] IX. ✅ PASS. The critic's form is untouched; the panel is not built; a future one needs F100-FR-138 amended and no deviation (F155-FR-070; C 21).
- [x] X. ✅ PASS. The quota wait and the fixture exemption are proven by fakes first and by a live trial on a pinned harness before their row turns them on (F155-FR-068).
- [x] XI. ✅ PASS. A share the record cannot give prints "not derivable"; a baseline not captured prints "not captured"; no token count is imputed: the bound is in calls and cost (F155-FR-017, -022, -032; C 20, 23).
- [x] XII. ✅ PASS. Stubs, fake binaries and recorded fixtures only. The fixture exemption is engine rule data under F152-FR-016, never for a registered secret, with a tracked residual risk, and **not** a deviation (C 17; CQ-155-08's form open). **Non-negotiable; no deviation.**

**The host skill (XIII–XVII, XX)**

- [x] XIII. ✅ PASS. Every decision is a pure table with a rule id, recorded before it takes effect (the rule-id sets below; F155-FR-003). The slice check's prose finding is a warning, never a status (F155-FR-058).
- [x] XIV. ✅ PASS. The slice check compares tasks with the declared verification plan and declares no command; an oracle is declared data, never computed by the engine from code (F155-FR-055, -060).
- [x] XV. ✅ PASS. The slice check is a launch check: binding at validation, before any model call, refusing through the existing blocker finding and exit 20, with no bypass (F155-FR-056; C 15). The bound is announced at launch and in the dry run (F155-FR-021).
- [x] XVI. ✅ PASS. The new stop is non-transient and `retryable` false; no supervisor relaunches it (F155-FR-039, -073). The quota wait is a pause that spends nothing (F155-FR-066). The streak survives a resume and is set aside only by a reset of the ledger (F155-FR-043).
- [x] XVII. ✅ PASS. A phase that depends on a frozen one is skipped with its reason (F155-FR-041). An undeclared oracle is unchecked, never a blocker (F155-FR-060).
- [x] XX. ✅ PASS (read for its closed-set rule only). The feature is serial and adds no parallel work.

**The rewrite (XVIII–XIX)**

- [x] XVIII. ✅ PASS. Every new behaviour has its own switch, off by default and off under `parity` in both suites; the four deliveries stay on (F155-FR-001; the spec's "Rows of the `parity` profile"). No row takes an id until the DV-120/DV-122 drift is reconciled (CQ-155-19 A; C 22). **Cannot be justified away; no deviation.**
- [x] XIX. ✅ PASS. The digest keeps F153-FR-016's caps (40 marker lines, 80 and 40 tail lines); no byte cap is added (F155-FR-026). The report and the bound line are terse.

**Governance, Workflow and Additional Constraints**

- [x] Governance. ✅ PASS. No deviation from a principle (Complexity Tracking holds amendments with a cost, not deviations). Every closed-set change is a ruling row (CQ-155-02, -03, -05, -06, -07, -16).
- [x] Development Workflow. ✅ PASS. Every failed part degrades (F155-FR-007); tests for every phase.
- [x] Additional Constraints. ✅ PASS. No exit code is added: the stop uses engine exit 2, the slice refusal uses the existing 20. "Stop reasons: a closed, versioned enumeration": the one member `frozen_signature` exists only by CQ-155-02 A and is versioned with annex E §E.3 and `stop-reasons.json` (CQ-155-22). "Project configuration narrows only" holds for K, the cap and the bound.

**The 25 constraints carried into stage 2** (constitution-grounding.md, "Constraints carried into stage 2"), each with where this plan honours it:

| # | Constraint (short) | Honoured by |
|---|---|---|
| 1 | The stop approves nothing; comparison over durable records | FS table; `stop/frozen-signature.ts`; Phase 10, 11 |
| 2 | Ids and exit codes, never bytes or a text hash | `failingTestIdsOf` (verification); KY table; CQ-155-20 for bare notices |
| 3 | K = 3 default, lowers only, durable streak, ordinals never restart | `loop.stop.frozenSignature.k` narrowing reader; streak derived from notices |
| 4 | Never `finished`; `blocked-on-human`; no exit code | `run-loop.ts` end rule PA-9; CQ-155-03 branch |
| 5 | Dependants skipped with their reason | PA table over `effectiveDependenciesOf` |
| 6 | Versioned member of §E.3 and §E.2; outcome existing | closed-set-deltas.md rows 1, 2 |
| 7 | One ingress, redacted, capped, engine-labelled | `gate-feedback.ts` unchanged port; new lines through it |
| 8 | Notice to the proposer only; diagnostician ids only | `diagnostician-input.ts` reduction; CQ-155-04 branch |
| 9 | `not ok` by versioned ruling and a row | `MARKER_PREFIXES` v2 behind `loop.digest.markerNotOk` |
| 10 | Gate-death signature = failing ids, else fallback | DS table |
| 11 | Diagnostician capped, announced, counted, narrows first | DC table; lever call record |
| 12 | Test-id signature feeds the diagnostician only | oscillation input unchanged (guard test) |
| 13 | Marks, never selections | governance guard tests; SC-007 |
| 14 | Baseline by the runtime; "not captured"; scope from write scopes | BM and OS tables; `baseline-capture.ts` |
| 15 | Slice check is a launch check; exit 20; no bypass | SX table at `completeDraft`; `validate/rules.ts:945` path |
| 16 | Only two deterministic checks refuse | SX-2 warning, SX-5 unchecked |
| 17 | Exemption is engine rule data, hashed, with a row | `engine-v1.json` rule `cg-fixture-exempt` (proposed) |
| 18 | Capacity reply classified first; else MALFORMED | `critic-quota.ts` unchanged order; guard tests |
| 19 | New session id and nonce per re-call | `callTheCriticThroughQuota` re-call path |
| 20 | Bound: finite default, calls and cost, announced, scopes, narrows, resumable | LB table; `lever/bound.ts` |
| 21 | Panel not built | guard test; F155-FR-070 kept as text |
| 22 | Switches off under `parity`; fields named; no id until drift reconciled | `parity-profile.json` rows 154–166 with `registerRows: []` |
| 23 | Report attribution by durable record; "not derivable"; no forecast, no file | RA table; RC table; report rows |
| 24 | Schemas; pure tables with rule ids in core | contracts/; Phase 1 |
| 25 | Tiers and gates as the owner decided | the phase order below; the tier gates in "Delivery slices" |

**Re-check after Phase 1 design**: unchanged. The design adds no package, no dependency, no exit code and no run state. It changes one core function's contract (`runLoop` may continue past a `blocked` phase, behind the switch), recorded under Complexity Tracking because it changes F101-FR-001's "the loop halts on the first halted phase" for a run with the stop on.

## Delivery slices

Each slice ships alone, in this order. "Acts on" uses the record's own measures; no slice promises a saving (F155-FR-009).

| Tier | Slice | What lands | Switch | `parity` | Acts on |
|---|---|---|---|---|---|
| A | P1 Measure | The reader's attribution rule; source classes; notice rows; frozen-run rows; shares | delivery (reader); `loop.rejections.reportRows` | reader on; rows absent | 7 of 34 run files read, 35 of 336 attempts (T16, C20) |
| A | P2 The bound | The lever bound, its line, its call record, its narrowing | `budget.lever.bound` | off | no usage record in either run (M5) |
| A | P3 The failure named | The digest on every gate death; the `flaky` line; `not ok`; the ids; the marks; the reduced diagnostician input | delivery (digest, `flaky`); `loop.digest.markerNotOk`; `loop.digest.marks`; `loop.diagnostician.idsOnly` | deliveries on; the rest off | 219 of 227 bare notices (T2) |
| A | P4 The stop | The streak, the stop, the trail, the run going on, the dependants skipped | `loop.stop.frozenSignature` (+ `.k`) | off | phase 4: 92 consecutive identical notices; phase 12: 50 (M1) |
| B | P5 The moving signature | The test-id signature; the diagnostician cap | `loop.diagnostician.signatureSource`; `loop.diagnostician.cap` | off | every fallback event carries `all-tasks` (T8) |
| B | P6 Feedback that repairs | The digest in the handoff; named docs in the grounding; the oracle | `loop.feedback.handoffOutput`; `loop.feedback.groundingDocs`; `loop.feedback.oracle` | off | phase 23 "not shown in the supplied diff" (T12); phase 11's oracle (T11) |
| B | P7 The slice check | Three findings at validation | `launch.sliceCheck` | off | phase 4's red-suite slice (T10); phase 23's missing artefacts (T12) |
| C | P8 The false classes | The fixture exemption; the quota wait registered and proven | `commitGate.fixtureExemption`; the row of CQ-155-09 | off; the wait unconfirmed | 4 of 4 blocks in 153, 4 of 5 in 152 (T4); one capacity reply (T5) |
| C | P9 The panel | Nothing built; a guard test | none | nothing | 227 of 290 files are red-gate notices (T2) |

**Tier gates** (F155-FR-011; CQ-155-15 A, CQ-155-17 A): tier A's switches turn on only after the stub-engine trial of Phase 12 is recorded and the owner writes a register row per switch. Tier B is built after tier A's trial is recorded; its switches turn on only after one live run of one feature with tier B's switches on, read with P1's report by the owner (the pattern of F154-FR-018). Tier C is built only after its ruling rows are answered (CQ-155-08's form, CQ-155-09); P9 is never built by this feature. A gate is a measurement read and a register row; it adds no exit code, stop reason or run state.

## Phases in build order

One approval and one commit per approved phase (the unit 154 kept). Each phase names its switch; every switch stays off under `parity` until a register row turns it on. The phase numbers are tasks.md's.

| Phase | Tier | Story | Title | Switch it lands behind |
|---|---|---|---|---|
| 1 | — | setup | The contracts as data | none (data and proposals) |
| 2 | — | foundational | The seams of `runFeature` and of the run loop; the recorded fixtures | none (defaults are today's behaviour) |
| 3 | A | P1 | The reader attributes every run file | delivery (F154-FR-016) |
| 4 | A | P1 | Source classes, notice rows, frozen runs, shares | `loop.rejections.reportRows` |
| 5 | A | P2 | The lever bound | `budget.lever.bound` |
| 6 | A | P3 | The digest on every gate death; the `flaky` line | delivery (F153-FR-016, F148-FR-016) |
| 7 | A | P3 | `not ok` and the canonical failing-test-id list | `loop.digest.markerNotOk` |
| 8 | A | P3 | The marks: baseline capture and out of scope | `loop.digest.marks` |
| 9 | A | P3 | The diagnostician's reduced input | `loop.diagnostician.idsOnly` (CQ-155-04 gated) |
| 10 | A | P4 | The frozen streak and its key | `loop.stop.frozenSignature` |
| 11 | A | P4 | The phase ends `blocked`; the run goes on | `loop.stop.frozenSignature` (CQ-155-03 gated end) |
| 12 | A | P1–P4 | The tier-A trial on the stub engine | none (trial record only) |
| 13 | B | P5 | The moving signature and the cap | `loop.diagnostician.signatureSource`, `loop.diagnostician.cap` (cap default CQ-155-24 gated) |
| 14 | B | P6 | The handoff and the grounding docs | `loop.feedback.handoffOutput`, `loop.feedback.groundingDocs` |
| 15 | B | P6 | The declared oracle | `loop.feedback.oracle` |
| 16 | B | P7 | The slice check | `launch.sliceCheck` (finding ids CQ-155-07 gated) |
| 17 | C | P8 | The fixture exemption | `commitGate.fixtureExemption` (CQ-155-08 form gated) |
| 18 | C | P8 | The capacity reply | the row of CQ-155-09 (gated) |
| 19 | C | P9, G10 | The panel stays unbuilt; the red team's channels | none |
| 20 | — | polish | Fixtures, trials, register-row drafts | none |

A phase never depends on a later one. Phases 13 to 16 need Phases 7 and 10 (the ids and the streak); Phase 17 and 18 need only Phase 1 and 2.

## Change map

"Delivered" means: the behaviour is demanded by an existing requirement and the engine path does not give it. "Wired" means: exists, no caller; the caller is added. "Changed" means: exists with a caller and is modified. "New" is justified in its design section. Anchors are `path:line` at `ca23ad19`.

| F155-FR | Lands in (file:symbol) | Package | New, changed, wired or delivered |
|---|---|---|---|
| -001, -045 | `packages/contracts/data/parity-profile.json` `switches[]` (13 new rows, numbers 154–166, `default: "off"`, `parity: "off"`, `registerRows: []`, fields named) | contracts | changed (data) |
| -002 | `contracts/closed-set-deltas.md` (proposals only; `closed-sets.json` and `stop-reasons.json` untouched until the owner applies the amendment rows) | — | new (proposal) |
| -003, -008 | Every table below as `specstride.table/1` under `contracts/rule-tables/`, copied into its package's `data/` with a byte-pin test; ten schemas under `contracts/schemas/` | core, verification, kernel, pipeline | new |
| -004, -005, -006 | No code: invariants, each a guard test in `tests/inertness/155/governance.test.ts` | — | new (tests) |
| -007 | Each new reader returns its degrade value with a reason (`not captured`, `not derivable`, `unchecked`, the placeholder) | as the slice | new |
| -009 | A wording test over the report and the launch line (no "faster", "save", "speed-up") | cli | new (test) |
| -010 | `packages/cli/src/engine/loop-config.ts`: the readers of `k`, the cap and the bound take `min(default-layer, project)` | cli | changed |
| -011 | The tier gates: no code; the order of tasks.md and the trial records | — | — |
| -012, -013 | `packages/cli/src/inspect/select.ts` `engineEventFilesOf:138-158` calls `packages/core/src/report/attribution.ts` (new: RA table) over `runs/<id>/snapshot.json`'s tasks path, the `phase.started` total, the manifest hash; skipped files returned by name | core, cli | delivered (F154-FR-016) |
| -014 | `packages/core/src/report/rejection-classes.ts` (new: RC table over `attempt.ended`, verdict events and the feedback kind) | core | new |
| -015, -016 | `packages/core/src/report/notice-rows.ts` (new: per notice bytes, lines, digest present; longest identical run per phase by key) | core | new |
| -017 | `notice-rows.ts` shares; `rows.ts:497` `reportRowsOf` approvals per attempt started (exists); shares after a hint and after a critic rejection | core | new, changed |
| -018 | `packages/cli/src/inspect/report.ts` prints; writes nothing; a segment figure is labelled with its segment | cli | changed |
| -019…-024, -072 | `packages/core/src/lever/bound.ts` (new: LB table); `packages/policy/src/budget/ceilings.ts:93` read for `calls` at role scope; the launch line beside `ceilingLines` (`packages/policy/src/budget/announce.ts:116-123`); the dry run (`packages/pipeline/src/contract/launch/dry-run.ts`) | core, policy, cli, pipeline | new, wired |
| -025, -026, -029 | `packages/cli/src/engine/run-feature.ts` `feedbackOfAFailedGate:7486-7522`: every gate-death path hands its failed commands to `redGateFeedbackOf` (`gate-feedback.ts:155`); a guard test over each path | cli | delivered (F153-FR-016) |
| -027, -028 | `packages/verification/src/summary/failure-summary.ts:59` `MARKER_PREFIXES` → a versioned vocabulary (`v1` the three prefixes, `v2` adds `not ok `), picked by the switch | verification | changed |
| -031 | `packages/verification/src/summary/failure-summary.ts` renders `flaky: [a, b]` per command where the check result carries F148-FR-016's condition | verification | delivered (F148-FR-016) |
| -032 | `packages/core/src/gate/baseline-mark.ts` (new: BM table); `packages/cli/src/engine/baseline-capture.ts` (new: runs the phase's declared gate commands on a tree materialized from the phase's base snapshot, through the check runner, once per base fingerprint) | core, cli | new |
| -033 | `packages/core/src/gate/scope-mark.ts` (new: OS table over `SpecPhase.writeScope` and the tasks' write scopes) | core | new |
| -034 | No code: guard tests (gate argv, order, exit code identical with marks on and off) | — | new (tests) |
| -030, -075 | `packages/core/src/recovery/diagnostician-input.ts` (new: reduce a notice to ids and exit codes); `run-feature.ts:4127` (`feedback: newest?.text`) and `:4128-4130` (`history`) call it when `loop.diagnostician.idsOnly` is on | core, cli | new, changed |
| -035 | `packages/verification/src/summary/failing-test-ids.ts` (new: `failingTestIdsOf(notice)` and `keyOf(notice)`, pure) | verification | new |
| -036…-040, -043, -044 | `packages/core/src/stop/frozen-signature.ts` (new: FS and KY tables, `streakOf(records, k)`); `packages/core/src/gate/limits.ts` `afterARejection:436`: a new place between the diagnostician (place 2) and the oscillation halt (place 3) returning `go: "end-phase"` | core | new, changed |
| -041, -042 | `packages/core/src/engine/run-loop.ts` `runLoop:111-160`: a `blocked` phase outcome continues; PA table over `effectiveDependenciesOf` skips dependants; the end rule never `all-approved` with a blocked phase | core | changed |
| -038, -040 | `run-feature.ts` `afterARejection` wrapper `:8212-8440`: writes the trail (`features/<slug>/stops/phase<N>.json`), maps `end-phase` to the phase outcome `blocked`, calls no planner | cli | changed |
| -046, -047, -048 | `run-feature.ts` `signatureOfTheRecord:8283-8299`: the DS table picks `test-ids` for a gate death with ids; `diagnoseThePhase:4061` records the source and hash | core, cli | changed |
| -049 | `packages/core/src/lever/diagnostician-cap.ts` (new: DC table); counted through the lever call record | core, cli | new |
| -050 | No code: guard tests that `checkForOscillation` and the tier bump's K read what they read today | — | new (tests) |
| -051 | Today's path (`writeHint`, F103-FR-032); a guard test that a refused call writes no hint | — | new (test) |
| -052 | No code: a naming in the amendment row; a guard test that the rejection block carries the digest | — | new (test) |
| -053 | `packages/core/src/carry/handoff.ts` `buildHandoff:268`: the digest's marker lines and ids beside the pointer, cut to the cap | core | changed |
| -054 | `packages/core/src/critic-input/grounding/resolve.ts`: the docs files the tasks name join the path list under F117-FR-013's cap of 12 | core | changed |
| -055 | `packages/pipeline/src/contract/draft/complete.ts` `completeDraft:160`: an `oracles[]` block hashed into the contract; the run's changed-source halt reads it | pipeline, cli | new |
| -056…-062 | `packages/core/src/slice-check/slice-check.ts` (new: SX table); `complete.ts:343-375` appends its findings; `validate/rules.ts:929-945` refuses on an open blocker as today (exit 20) | core, pipeline | new, wired |
| -063, -064 | `packages/kernel/data/commit-gate/engine-v1.json`: one rule with effect `exempt` (proposed); `packages/kernel/src/redactor/commit-gate-rules.ts:154-162` reads `effect` and `paths`; the residual risk row in this plan | kernel | changed (data) |
| -065…-068 | `packages/cli/src/engine/critic-quota.ts:122-150` and `run-feature.ts:7048-7089`: classification before the verdict (exists); the re-call path mints a session id and a nonce and rebuilds the prompt; the register row of CQ-155-09 | cli | wired, changed |
| -069, -070 | No code: a guard test that one critic call exists per judged gate | — | new (test) |
| -071…-076 | Each lands with its slice (see "The red team's channels") | as the slice | as the slice |

Core purity: every table file (`attribution.ts`, `rejection-classes.ts`, `notice-rows.ts`, `bound.ts`, `diagnostician-cap.ts`, `baseline-mark.ts`, `scope-mark.ts`, `frozen-signature.ts`, `slice-check.ts`, `failing-test-ids.ts`, `diagnostician-input.ts`) imports neither a file-system module nor a process. The composition roots (`run-feature.ts`, `baseline-capture.ts`, `select.ts`, `complete.ts`) read through ports, call the table, record the decision and act.

## Seams added to `runFeature` and to the run loop

Every seam is an optional parameter with today's behaviour as its default, so each later phase changes one seam.

| Seam | Type | Read from | Set by | Serves |
|---|---|---|---|---|
| `keyOfTheNotice(phase, ordinal)` | `() => Key \| null` | the durable notice, through `failing-test-ids.ts` | Phase 7 | F155-FR-035, -037 |
| `baselineOfThePhase(phase)` | `() => BaselineCapture \| "not-captured"` | the baseline capture record | Phase 8 | F155-FR-032 |
| `writeScopesOfThePhase(phase)` | `() => readonly string[]` | the canonical model | Phase 8 | F155-FR-033 |
| `diagnosticianInputOf(record)` | `(text) => string` | identity by default; the reduction when on | Phase 9 | F155-FR-030 |
| `frozenStreakOf(phase)` | `() => StreakVerdict` | `frozen-signature.ts` over the notices | Phase 10 | F155-FR-037, -043 |
| `leverBound` | `{ allow(role), record(call) }` | `bound.ts` and the ledger | Phase 5 | F155-FR-020…-024 |
| `phaseAdmission(phase, blocked)` (run loop) | `() => "run" \| { skip: reason }` | the PA table over `effectiveDependenciesOf` | Phase 11 | F155-FR-041 |
| `signatureSourceOf(record, kind)` | `() => "test-ids" \| "all-tasks" \| "as-is"` | the DS table | Phase 13 | F155-FR-046 |
| `diagnosticianCallAllowed(phase)` | `() => DcVerdict` | the DC table and the ledger | Phase 13 | F155-FR-049 |

## Rule-id sets fixed by this plan

Each set is a `specstride.table/1` file in `contracts/rule-tables/`, mirrored by a constant in the code that imports it. Members marked *proposed* are names this plan proposes; the register row fixes them.

| Set | Members | Where |
|---|---|---|
| RA, the attribution of a run file | RA-1 the feature links the run (`features/<slug>/runs/<id>`) or is the only feature (today's rule, unchanged) → attributed. RA-2 the run's `snapshot.json` names the feature's tasks path → attributed. RA-3 no snapshot tasks path, the run's `phase.started` total equals the feature's phase count **and** the manifest hash matches → attributed. RA-4 only the manifest hash matches → skipped, named, reason `hash-alone`. RA-0 otherwise → skipped, named, reason `unattributable` | `core/src/report/attribution.ts` |
| RC, the source class of an attempt | RC-1 the attempt ended `gate-failed` → `gate-death`. RC-2 the verdict was REJECTED → `critic-rejected`. RC-3 MALFORMED → `malformed`. RC-4 approved and the approval commit was blocked → `commit-blocked`. RC-5 approved and committed → `approved`. RC-0 otherwise → `unclassified` | `core/src/report/rejection-classes.ts` |
| LB, the lever bound | LB-0 no bound declared → no line, no count. LB-1 the call is not optional (proposer pass, the one critic completion) → allowed, counted. LB-2 an optional call and its role's count below the bound and the run's below its bound → allowed, counted. LB-3 an optional call at either bound → refused, warning, no pause. LB-4 a hard ceiling of F127-FR-024 reached with every optional call already refused → the existing `budget-cap` path (resumable) | `core/src/lever/bound.ts` |
| BM, the baseline mark | BM-1 no capture for the base fingerprint → `not captured`. BM-2 the id is in the capture's failing set → `baseline`. BM-3 otherwise → no mark | `core/src/gate/baseline-mark.ts` |
| OS, the out-of-scope mark | OS-1 the test's path is derivable and lies outside every write scope of the phase's tasks → `out-of-scope`. OS-2 inside one → no mark. OS-3 no path derivable from the id or its marker line → `scope not derivable` | `core/src/gate/scope-mark.ts` |
| KY, the key of a notice | KY-1 the notice carries a digest with at least one failing id → the ids that are neither `baseline` nor (under CQ-155-21 A) flaky, sorted, without repeats, with the exit codes of their commands. KY-2 a digest with no failing id → the empty list with the exit codes of its failed commands (F155-FR-037 read literally: equal empty lists and equal exit codes are equal keys). KY-3 a bare notice → under CQ-155-20 A its bytes' content hash; under B no key. KY-4 a key with every id marked baseline → no key (a baseline failure never freezes) | `verification/src/summary/failing-test-ids.ts` (`keyOf`) |
| FS, the frozen-signature stop | FS-0 the switch off → continue. FS-1 the newest attempt is not a gate death, or has no key → continue (the streak is broken). FS-2 the last K gate deaths of the phase are consecutive ordinals with equal keys → `end-phase`. FS-3 otherwise → continue | `core/src/stop/frozen-signature.ts` |
| PA, admission of a phase after a blocked one | PA-1 an effective dependency (declared, or the phase before under PQ-3) is blocked or skipped → skip, reason `prerequisite-blocked` (proposed). PA-2 otherwise → run. PA-9 (the end rule) the run had a blocked phase → `halted` with the blocked reason of CQ-155-03 and the stop reason of CQ-155-02, never `all-approved` | `core/src/engine/run-loop.ts` |
| DS, the signature source | DS-0 the switch off → as-is (F101-FR-019; the gate death's `all-tasks` fallback and its event). DS-1 a gate death whose notice yields ids → `test-ids`. DS-2 a gate death with none → `all-tasks`, the event `recovery.unmet-report-fallback`. DS-3 a critic rejection or a commit-blocked approval → F101-FR-019 unchanged | `core/src/gate/signature-source.ts` |
| DC, the diagnostician cap | DC-1 the signature equals the one diagnosed → no call, `recovery.stale-diagnosis`. DC-2 calls of the phase at the cap → refused, warning, no hint. DC-3 LB refuses → refused, warning, no hint. DC-4 otherwise → call, recorded against the cap and the bound | `core/src/lever/diagnostician-cap.ts` |
| SX, the slice check | SX-1 a task or verification declaration with a declared expected non-zero result against a gate that requires 0 → blocker `slice-requires-red-suite` (class `verification-commands`). SX-2 a requirement for failing tests read from prose alone → warning with provenance. SX-3 a named repository-relative path that is absent → blocker `slice-artifact-missing` (class `open-blocker`), source the task's line. SX-4 a declared oracle inside a proposer's write scope → blocker `slice-oracle-editable`. SX-5 no oracle declared → `unchecked`, reason recorded. SX-6 the canonical model cannot be read → `unchecked`, reason recorded, no refusal. SX-0 otherwise → pass | `core/src/slice-check/slice-check.ts` |
| FE, the fixture exemption (engine rule data) | FE-1 the hit matches a registered secret → block. FE-2 a `cg-*` shape under a test or fixture path of the rule's `paths` → exempt, recorded with the rule id. FE-3 otherwise → block | `kernel/data/commit-gate/engine-v1.json` (one rule, proposed id `cg-fixture-exempt`) |

## Designs

### Measurement design (P1)

- **The reader.** `engineEventFilesOf` (`select.ts:138-158`) admits a run file today only when `features/<slug>/runs/<id>` exists or the feature is the only one (`:153-161`). The RA table extends it in the spec's order: snapshot tasks path, then the `phase.started` total **and** the manifest hash, never the hash alone (F155-FR-013). Rows RA-1 to RA-3 only ever add a run file; RA-1 is today's rule, so under `parity` the change touches only runs the old rule could not attribute. Skipped files come back with their reason and the report prints them by name. Rejected: attributing by time window — a guess (constraint 23).
- **The source classes.** RC reads `attempt.ended` (`endCause`), the verdict event and the feedback kind (`gate-failed`, `commit-blocked`) of each attempt; one attempt, one class; the five and `unclassified` per run and per phase. On the frozen 153 workspace: 227 / 58 / 1 / 4 / 29 over 319 unique attempts and 336 attempt records (F155-SC-014, -015).
- **Notice rows.** Per notice: bytes, lines, digest present (a `### … — exit` heading). Frozen runs: the longest run of consecutive attempts of a phase whose canonical failing-test-id list and exit codes are equal, or, for a bare notice, whose bytes are equal (F155-FR-016's own rule; no ruling row is read, so the report's rows do not wait on CQ-155-20 or -21), printed with first and last ordinal and labelled a count. On the frozen record: phase 4 at 92, phase 12 at 50.
- **Shares.** Out of scope, baseline and flaky among the named failing tests of digest-bearing notices; "not derivable" where no digest exists (the 219 bare notices), never "not baseline"; approvals per attempt started (`rows.ts` `reportRowsOf:497`, PR #40's definition), and the approvals on the attempt right after a hint and right after a critic rejection, each labelled a share.
- **No forecast, no file.** The report writes nothing and never prints a segment figure as a feature total (F155-FR-018). Under `parity` the rows of `loop.rejections.reportRows` are absent; the reader's fix is a delivery and is on.

### The bound (P2)

- **Unit.** Calls and cost, never tokens: the two runs hold no usage record (M5), so a token bound would be a bound on nothing (CQ-155-14 A). Feature 127's ceilings already carry `calls` at role scope (`ceilings.ts:93`).
- **Default.** The default layer's bound is the serial loop's counts: per attempt 1 proposer pass, at most 1 critic completion, and on a rejected attempt at most 1 diagnostician call: a multiplier of 1 (F155-FR-021). A consumer raises it by contract pin or flag; a project file only lowers it (F155-FR-022).
- **Narrowing.** Every optional call (the diagnostician on a new signature, a quota re-call) asks `leverBound.allow(role)` first. LB-3 refuses the call and writes a warning; nothing pauses. Only when a hard ceiling of F127-FR-024 is reached after every optional call is refused does the existing `budget-cap` path end the run resumable (LB-4). A quota wait and its re-call spend no count (F155-FR-023, -066).
- **The line.** At launch and in the dry run: the count per attempt and the multiplier, per lever that is on, in calls and in cost (F155-FR-021, -024). Under `parity` the line and the record are absent.

### The failure named (P3)

- **Delivery of the digest.** `feedbackOfAFailedGate` (`run-feature.ts:7486-7522`) builds the notice through `redGateFeedbackOf` with the failed commands; the record says the digest reached 8 of 227 because the run built its own feature mid-run (T17, M3). The task is a guard test over every gate-death path of the engine (gate failed; gate could not run, F153-FR-016's placeholder; the gate of an accelerated attempt), and a fix where a path hands no commands. The caps do not move; no byte cap is added (F155-FR-026).
- **`not ok`.** `MARKER_PREFIXES` (`failure-summary.ts:59`) becomes a versioned vocabulary: `v1` = `FAILED `, `ERROR `, `E   `; `v2` = `v1` + `not ok ` (CQ-155-05 A, CQ-155-22). The switch picks the version; under `parity` `v1` stands. The 40-line cap holds (F155-FR-027, -028).
- **The canonical list.** `failingTestIdsOf(notice)` reads the marker lines of each `### <id> — exit <n>` section of the durable notice and returns the sorted list without repeats, each id as printed (for `not ok N - title` the title after the ordinal; for `FAILED path::name` the token after the prefix), with its command's exit codes. Because it reads the durable notice, the same notice gives the same list on every derivation (F155-SC-003), a resume reads the same list, and no new store is needed (I). Rejected: storing the list in the hashed verification record — it would change bytes under `parity` and duplicate a derivable fact.
- **The `flaky` line.** Where the check result carries F148-FR-016's `flaky` condition, the command's section prints `flaky: [<batch>, <alone>]` (delivery; on).
- **The baseline.** With `loop.digest.marks` on, the runtime captures the failing set of the phase's declared gate commands on the phase's base tree: a tree materialized from the base snapshot of the phase (the last approved tree), never the workspace, through the check runner (III). The capture is keyed by the base fingerprint and taken once per base; every attempt of the phase reads it, since the base of a phase does not move between its attempts (design question DQ-1 below). The capture decides nothing and selects nothing: it marks (BM). Its cost is one run of the gate commands per base, announced by the bound line when the switch is on.
- **Out of scope.** OS reads the write scopes of the phase's tasks through the canonical model; a test whose path cannot be derived from its id or marker line is `scope not derivable` (XI).
- **Marks, never selections.** The gate's argv, order and exit code are identical with marks on and off (F155-SC-007); every failure counts toward the red-gate budget or the reject limit; no mark reaches a critic input (F155-FR-034).
- **The diagnostician's input (CQ-155-04, open).** Today the diagnostician receives the newest notice in full (`run-feature.ts:4127`) and a gist per record (`:4128-4130`). Under A, with `loop.diagnostician.idsOnly` on, `diagnostician-input.ts` reduces each gate-death record to its failing ids and exit codes; under B no code changes and F153-FR-019 is amended by name. The switch cannot be turned on until CQ-155-04 is answered (its register row names the answer).

### The stop (P4)

- **The streak.** `streakOf(notices, k)` reads the durable notices of the phase from `features/<slug>/feedback/phase<N>.<k>.md`, from the newest backwards, while each is a gate death with a key equal to the newest's; ordinals must be consecutive (a critic rejection or a commit block breaks the streak: FS-1). Records moved aside by `--reset-counts` (F153-FR-021) are not read, so only a reset of the ledger sets a streak aside (F155-FR-043).
- **Where it is evaluated.** A new place in `afterARejection` (`limits.ts:436`) after the diagnostician (place 2) and before the oscillation halt (place 3): F101-FR-017's amendment row says "after the diagnostician step and before the archive". Its outcome `go: "end-phase"` carries no counts change beyond the rejection already counted, calls no planner `next`, and spends no outer count (F155-FR-038). The archive rule of the last attempt is F101-FR-014's (B-0336: the last attempt of a halt is not archived), F155-FR-044.
- **The phase end.** The engine wrapper writes the trail (`specstride.frozen-streak/1`: phase, key, K, first and last ordinal, the marks on its failures, the three owner decisions `amend`, `split`, `refuse`, one gist line per archived attempt) and returns the phase outcome `blocked` (an existing member, `closed-sets.json:3940-3951`). No proposer, critic or diagnostician call is made for the phase afterwards (F155-SC-009).
- **The run goes on.** `runLoop` (`run-loop.ts:148-157`) halts today on the first halted phase. With the switch on, a `blocked` phase is recorded and the loop continues; for each later phase PA asks whether an effective dependency (`effectiveDependenciesOf`, `validation-queue.ts:74`) is blocked or skipped. Under PQ-3 a phase with no declaration depends on the phase before it, so **without declarations every later phase is skipped and the run ends at once**; the run goes past a frozen phase only where `tasks.md` declares a phase independent (CQ-155-18, open, asks whether FX-154-PHASES must land first).
- **The run's end.** PA-9: a run with a blocked phase ends `halted`, never `all-approved`, with engine exit 2, the stop reason `frozen_signature` (CQ-155-02 A, answered, versioned with §E.3 and `stop-reasons.json`) and the blocked reason of CQ-155-03 (open): under A the new §E.2 member `frozen-signature`, under B the existing reason the ruling names. `retryable` false; no supervisor relaunches it (F155-FR-039, -042, -073). Until CQ-155-03 is answered, `loop.stop.frozenSignature` cannot be turned on: the switch's reader refuses `on` with a configuration warning and reads `off`.
- **Baseline failures and the key.** The spec's edge case "a baseline failure that never moves does not freeze the signature" holds only where the baseline is known: with `loop.digest.marks` on, KY-1 and KY-4 drop `baseline` ids from the key. With the marks off nothing is marked `baseline`, every failing id stays in the key, and the trail records `baseline: not captured`, so the owner reads that a frozen phase may be frozen on a pre-existing failure (analyze-report.md G1).
- **`parity`.** Off; no streak is read, no trail written, `runLoop` unchanged (F155-SC-002).

### The moving signature (P5)

- **Source.** The DS table: for a gate death whose notice yields ids, the signature is the canonical list (F155-FR-046, CQ-155-06 A); else `all-tasks` and its event, as today (`run-feature.ts:8283-8299`). Critic rejections and blocked commits keep F101-FR-019's form (F155-FR-047).
- **The trigger and the cap.** The diagnostician runs when the signature differs from the one diagnosed (F101-FR-021, the markers); DC caps calls per phase. The cap's default is CQ-155-24 (open; A: 3, B: 1, C: another finite number); `loop.diagnostician.cap` cannot be turned on until the default is ruled, and the code reads the default from the ruling's register row, never a literal.
- **What it does not touch.** `checkForOscillation` keeps today's input for gate deaths; the tier bump's K is untouched (F155-FR-050; guard tests).

### Feedback that repairs (P6)

- **The handoff.** `buildHandoff` (`carry/handoff.ts:268`) gains, with both `carry.ledger_handoff` and `loop.feedback.handoffOutput` on, the newest red-gate notice's marker lines and failing ids beside the pointer, cut to the handoff's existing cap: marker lines first, then ids, the pointer always kept (the spec's edge case).
- **The grounding docs.** The documentation files the phase's tasks name (paths under the repository with a documentation extension, read through the canonical model) join the grounding path list under F117-FR-013's cap of 12 and the same budget (F155-FR-054). Order: today's paths first, docs after; the cap cuts from the end.
- **The oracle.** A task declares an oracle in the plan (`oracle: <path>` with its expected content as declared data, CQ-155-16's field). `completeDraft` computes the expected content's hash at derivation and pins it in the contract's `oracles[]`; the run's changed-source check reads the oracle path like any declared source, so a change during the run halts as a changed source does (`source-changed`, exit 3, F155-FR-055). The engine invents no command (XIV).

### The slice check (P7)

- **Where.** A pure table (`slice-check.ts`) run by the product's contract completion (`complete.ts` `completeDraft`, `:343-375` where findings are built), over each phase's tasks read through the canonical model and the declared verification plan. A blocker joins `findings[]` as an open blocker; `validate/rules.ts:945` refuses promotion and the launch check `contract-validated` refuses with `open-blocker` (`launch-checks/checks.ts:59`): exit 20, the contract stays a draft (F155-FR-056, -062).
- **The Mixture of Loops skill.** The skill derives its own draft in Python (`bootstrap_contract.py`) and refuses on any open blocker at `validate_contract.py:931`. It lives outside this repository and is read-only here; whether it must call the product's check, or carry the same table, is design question DQ-2 (raised as CQ-155-25). Until it is answered, the slice check binds the product's `specstride contract` path only.
- **Finding ids (CQ-155-07, the ids open).** The three ids are proposed; whether finding ids are a closed set of 107 is unverified. The code reads them from the table's data; under a refusal the ruling names other ids and only the data changes.

### The false classes (P8)

- **The fixture exemption (CQ-155-08: substance answered, form open).** One engine rule with effect `exempt`, a `paths` field naming test and fixture paths, and a `shapes` field naming the `cg-*` rules it exempts (`cg-sk-prefix` among them, `engine-v1.json:46-55`); never applied to a hit matched as a registered secret (FE-1). Versioned and hashed into the launch contract by F152-FR-017. The kernel's rule reader (`commit-gate-rules.ts:154-162`) learns the effect. **Residual risk**, tracked as spec 153's L-1 and L-2 were: a real credential echoed by the proposer's harness into a file under a test path passes the gate; `specstride scan` and the corrective block of F152-FR-010 remain the backstop. If CQ-155-08 is answered C, this phase is not built and the class is not at zero (F155-FR-064).
- **The capacity reply (CQ-155-09 open).** The wait exists (`callTheCriticThroughQuota`, `maxWaits: 3`, rule id `critic-quota-wait-154`). This plan adds: the re-call mints a new session id and a new nonce and rebuilds the prompt for that nonce (F155-FR-067); a reply the classifier does not recognise, and one after the ceiling, stays MALFORMED (F155-FR-065); a fake proves both. Its register row is CQ-155-09; its state under `parity` is unconfirmed until then (F155-FR-074).

### The panel (P9)

Not built (F155-FR-069). A guard test proves one critic call per judged gate in every configuration of this feature. F155-FR-070's rule stays text for a future ruling.

## The red team's channels

The 27 channels of R29v (154's plan, "Integrity and leak analysis"), with their status under this plan. "Closed" means a serial feature that writes no tick, starts no worker, borrows no object and changes no path, cache or file-system rule leaves the channel as it is.

| Channel | Rule | Status under this plan | Lands with |
|---|---|---|---|
| V-01 integrity kinds tell the critic a group ran | PU-83 | closed (unchanged) | — |
| V-02 worker path travels into the merged tree | PU-82 | closed (unchanged) | — |
| V-03 a group kept with no merge check | PU-79 | closed (unchanged) | — |
| V-04 concurrent verification depends on interleaving | PU-101 | closed (serial); the baseline capture runs before the attempt, in its own tree, one at a time | Phase 8 |
| V-05 runtime git runs worker-chosen code | PU-81 | closed (unchanged) | — |
| V-06 worker git dir in the control plane | O-4 | closed (unchanged) | — |
| V-07 symlinks in the base | PU-84 | closed (unchanged) | — |
| V-08 caches, config home, ports, tmp outside trees | PU-85, PU-97 | closed; the capture tree uses the run's temporary root of F154-FR-043 where `host.limits` is on, else its own `mkdtemp`, removed after the capture | Phase 8 |
| V-09 write into a sibling's tree | PU-96, O-3 | closed (unchanged) | — |
| V-10 composition admits unaudited content | PU-80 | closed (unchanged) | — |
| V-11 ticks, a third write | PU-94, O-2 | closed: a stopped phase writes no tick | Phase 11 |
| V-12 workers outlive the engine | PU-90 | closed (unchanged) | — |
| V-13 PU-63 holds the critic back | PU-91 | closed (unchanged) | — |
| V-14 a job of an earlier yield voids groups | PU-92 | closed (unchanged) | — |
| V-15 group size against the time cap | PU-86 | closed (unchanged); the capture's time counts inside the run's time cap | Phase 8 |
| V-16 cycle accounting against the pause rule | PU-87 | **re-opened → F155-FR-071**: the streak restarts only by rule; the quota re-call and the narrowing spend no count and no budget | Phases 5, 10, 18 |
| V-17 a cap crossed unseen | PU-88 | **re-opened → F155-FR-072**: the bound counts calls and cost, units the tree records | Phase 5 |
| V-18 harness errors pass the breaker | PU-89 | closed (unchanged) | — |
| V-19 stop in the middle of work | PU-93, PU-95 | **re-opened → F155-FR-073**: the stop lands between attempts with durable records; no supervisor relaunches it | Phases 10, 11 |
| V-20 off is not quite absent | PU-98 | **re-opened → F155-FR-074**: every switch off in both suites; the quota wait's state under `parity` confirmed by CQ-155-09 before it runs there | Phases 1, 18, 20 |
| V-21 the proposer is a channel | PU-103 | **re-opened → F155-FR-075**: test titles and paths enter only through the one ingress, framed, capped; ids only to the diagnostician | Phases 6, 7, 9 |
| V-22 task made serial: order undefined | PU-102 | closed (unchanged) | — |
| V-23 mtimes cluster at application | O-7 | closed (unchanged) | — |
| V-24 PU-56 says more than the architecture allows | PU-98 | closed (unchanged) | — |
| V-25 case-insensitive file systems | PU-99 | closed (unchanged) | — |
| V-26 objects borrowed through alternates vanish | PU-100 | closed (unchanged) | — |
| V-27 arithmetic and experiment design | O-8, PU-104 | **re-opened → F155-FR-076**: runs attributed by a stated rule, never by hash alone; no share printed as a speed-up | Phases 3, 4, 12 |

Breaches of the governance invariants, by phase: "nothing approves but the critic" — closed in every phase (the stop's outcome is `blocked`, the marks never reach a verdict); "the gate runs once, in full" — closed (the baseline capture is a separate recorded comparison on another tree, like 154's merge baseline, MG-2); "the critic sees no history" — closed (the reduced input goes to the diagnostician only; the panel is not built).

### Determinism analysis

- Every new decision is a pure function with a rule id over records: the notices, the verification records, the baseline capture, the canonical model, the ledger, the contract.
- What is derived, not stored: the canonical list and the key (from the durable notice), the streak (from the notices of the phase), the source classes and the report rows (from events and records).
- Property tests (planned): the same notice gives the same list over 100 derivations (F155-SC-003); a kill after the notice is written and before the stop's trail is written leaves a state from which the resumed run reaches the same end (F155-FR-043, -044); every permutation of the order in which the report reads run files gives the same rows.

### Cost design

| Unit | Model calls | Disk | Quota | Recorded in |
|---|---|---|---|---|
| The digest, the marks, the key | none | none (derived) | none | the notice |
| The baseline capture | none (commands) | one tree per base, removed after | its time, inside the run's time cap | `specstride.baseline-capture/1` |
| A diagnostician call on a new signature | 1 critic-class call | the hint | counted against the cap and the bound | `specstride.lever-call/1` |
| A quota wait and its re-call | 1 critic completion, re-made | none | none (a pause) | the pause record; the lever call record |
| The stop | none afterwards for the phase | the trail | none | `specstride.frozen-streak/1` |
| The slice check | none (before any model call) | none | none | the contract's findings |

## Ruling dependencies

The answered rows are built as answered. The open rows are **not decided here**: each is a design question with the recommended answer and what the plan does under the other; no task builds an open row as decided (tasks.md "Ruling gates").

| CQ | State | Recommended | What the plan builds now | If the owner rules otherwise |
|---|---|---|---|---|
| CQ-155-03 | open | A: new §E.2 member `frozen-signature` → `frozen_signature`, exit 2 | The end rule PA-9 reads the blocked reason from the ruling record (`packages/contracts/data/rulings-155.json`, data-model.md D13); the switch cannot turn on while it is unset | B: the ruling names an existing reason; only the ruling record changes |
| CQ-155-04 | open | A: ids and exit codes to the diagnostician | `diagnostician-input.ts` behind `loop.diagnostician.idsOnly`, inert until ruled | B: the module is not wired; F153-FR-019 amended by name |
| CQ-155-07 (ids) | open | the three ids | Ids read from the SX table's data | Other ids: a data change |
| CQ-155-08 (form) | open | A: engine rule data, a row, a tracked risk | Phase 17 built only after the form is ruled | B: a deviation under XII is recorded in Complexity Tracking first; C: Phase 17 not built, F155-FR-064's fallback stands |
| CQ-155-09 | open | A: a row with the ruling, new nonce and session | The fake proves the re-call path; nothing turns the wait on under `parity` | B: a switch off under `parity` wraps `callTheCriticThroughQuota` |
| CQ-155-13 | answered A | one spec | — | — |
| CQ-155-16 | open | A: the new records and fields, versioned | Every new record and event exists only behind its switch, as a proposal in `closed-set-deltas.md`; `closed-sets.json` untouched | B: the behaviour whose record is refused is not turned on |
| CQ-155-18 | open | A: FX-154-PHASES lands first | The skip reads `effectiveDependenciesOf`; the tier-A trial exercises FX-155-DEPS, which declares one independent phase | B: the skip reads PQ-3's default unproven, and the trial record says so |
| CQ-155-20 | open | A: a bare notice's bytes are its key | KY-3 holds both rows; the ruling record (data-model.md D13) picks; while it is null the stop refuses `on` | B: a bare notice has no key; the streak does not grow on it |
| CQ-155-21 | open | A: flaky out of the key | KY-1 holds both branches; the ruling record picks; while it is null the stop refuses `on` | B: flaky stays in the key |
| CQ-155-23 | open (unverified) | — | Nothing: the all-tasks fallback is kept as it is under DS-0 and DS-2 | If it is a registered difference, the register row is cited; if not, the owner rules whether it needs one |
| CQ-155-24 | open | A: cap 3 | DC reads the default from the ruling record; the switch cannot turn on while it is unset | B: 1; C: the number ruled |
| CQ-155-25 (new) | open | A: the skill calls the product's slice check | Phase 16 binds the product's path only | B: the skill carries a copy of the SX table, pinned by hash; C: the skill does nothing and the check is advice on the skill path |
| CQ-155-27 (new) | open | A: an optional field of the verification declaration naming the expected exit code, declared by the plan's author | SX-1 reads the field CQ-155-27 names; while it is null SX-1 is not evaluated and the slice records it `unchecked` with its reason, so only SX-2's prose warning and SX-3, SX-4 can fire | B: no field; SX-1 is never a blocker and phase 4's case stays a warning |
| CQ-155-26 (new) | open | A: one capture per base tree of a phase | Phase 8 captures once per base fingerprint | B: a capture before every attempt, at one gate run per attempt |

**Design questions raised by this plan** (new rows CQ-155-25 and -26, and CQ-155-27 raised by analyze-report.md C1; spec.md is read-only to this stage, so they stand here and in analyze-report.md until the owner copies them into the spec's Clarifications table):

- **DQ-1 → CQ-155-26.** F155-FR-032 says "capture the gate's failing set on the tree before each attempt". The engine does not revert the workspace between attempts, so the tree before attempt k > 1 holds the proposer's earlier changes; a capture there would mark every persistent failure `baseline` and, by KY-1, empty the stop's key, so the stop would never fire (against F155-FR-037). The plan reads "the tree before each attempt" as the phase's base tree, which is the same before every attempt of the phase. Recommended A. Under B the capture runs on the workspace before each attempt and KY-1 must not drop baseline ids from the key.
- **DQ-2 → CQ-155-25.** The slice check's refusal must hold on the Mixture of Loops path too (F155-FR-056 cites the skill), but the skill is outside this repository.

## Project Structure

### Documentation (this feature)

```text
specs/155-true-rejections/
├── spec.md                      # stage 3
├── constitution-grounding.md    # stage 1
├── checklists/requirements.md   # stage 3
├── research.md                  # learnings (stage 3) and decisions (this stage)
├── plan.md                      # this file
├── data-model.md                # D1…D12
├── quickstart.md                # the tier-A trial on the stub engine; the dry run
├── contracts/
│   ├── README.md
│   ├── closed-set-deltas.md     # ALL PROPOSALS, each tied to its ruling row
│   ├── rule-tables/             # RA, RC, LB, BM, OS, KY, FS, PA, DS, DC, SX (specstride.table/1)
│   ├── fixtures-155.json        # FX-155-REPLAY, -REPLAY152, -TAP, -FROZEN, -MOVING, -DEPS, -BOUND, -SLICE, -ORACLE, -CGATE, -QUOTA
│   └── schemas/                 # 10 new records (draft 2020-12)
└── trials/                      # written by scripts/trial.mjs, one record per switch
```

### Source Code (repository root)

```text
packages/core/src/
├── report/attribution.ts            # new: RA
├── report/rejection-classes.ts      # new: RC
├── report/notice-rows.ts            # new: notice rows, frozen runs, shares
├── lever/bound.ts                   # new: LB
├── lever/diagnostician-cap.ts       # new: DC
├── gate/baseline-mark.ts            # new: BM
├── gate/scope-mark.ts               # new: OS
├── gate/signature-source.ts         # new: DS
├── gate/limits.ts                   # the stop's place in afterARejection
├── stop/frozen-signature.ts         # new: FS, streakOf
├── engine/run-loop.ts               # PA; a blocked phase continues
├── recovery/diagnostician-input.ts  # new: the reduction (CQ-155-04)
├── carry/handoff.ts                 # the digest beside the pointer
├── critic-input/grounding/resolve.ts# the named docs
└── slice-check/slice-check.ts       # new: SX
packages/verification/src/summary/
├── failure-summary.ts               # versioned markers; the flaky line
└── failing-test-ids.ts              # new: failingTestIdsOf, keyOf (KY)
packages/kernel/
├── data/commit-gate/engine-v1.json  # the exempt rule (proposed)
└── src/redactor/commit-gate-rules.ts# effect `exempt`, `paths`
packages/pipeline/src/contract/draft/complete.ts   # slice findings; oracles[]
packages/cli/src/
├── engine/run-feature.ts            # wiring: key, marks, stop, trail, signature, cap, bound
├── engine/baseline-capture.ts       # new: the capture on the base tree
├── engine/critic-quota.ts           # the re-call's fresh session and nonce
├── engine/loop-config.ts            # the narrowing readers
├── inspect/select.ts                # the attribution
└── inspect/report.ts                # the new rows
packages/contracts/                  # schemas, parity rows, table copies
tests/
├── inertness/155/                   # every switch off; `parity`; governance guards
├── rejections/155/                  # rule tests, property tests
└── fixtures/155/                    # the fixtures with stub agents
```

**Structure Decision**: no package is added. The pure tables live in `core`, `verification` and `kernel` under the core import rule; files and processes stay in the CLI engine and the pipeline's contract code.

## Complexity Tracking

| Deviation | Why needed | Simpler alternative rejected because |
|---|---|---|
| None against the constitution | — | — |
| `runLoop` (F101-FR-001) continues past a `blocked` phase, behind `loop.stop.frozenSignature` | F155-FR-041: after the stop the run goes on with the next admissible phase; VIII forbids looping on a phase that needs a human | Ending the run at the stop would be the reject limit under another name and would waste the phases that do not depend on the frozen one |
| One new stop reason (`frozen_signature`) and, by CQ-155-03, one new blocked reason | VIII's distinct signal; CQ-155-02 A answered | Mapping onto `max_rejects` (B) hides the cause in the terminal record; kept as the fallback branch |
| A gate run on the base tree per phase when `loop.digest.marks` is on | F155-FR-032: the baseline must be captured by the runtime (III) | Reading the previous attempt's record as the baseline would empty the stop's key (DQ-1) |
| Spec amendments with a cost: F101-FR-017 (a new place in the order), F101-FR-019 (the signature source), F117-FR-013 (docs in the grounding), F105-FR-037 (the marker vocabulary) | the answered rows CQ-155-02, -05, -06 and the open row CQ-155-16 | Keeping the texts leaves the 219 bare notices and the once-per-phase diagnostician as they were |

## Out of scope (the spec's)

| Follow-up | Why out | The seam it gets |
|---|---|---|
| The swarm; N candidates for one unit | Refuted by measurement; 29 approvals per 319 attempts | 154 owns parallelism; P2's bound is the form any lever takes |
| A2A or any agent-to-agent protocol | II, IX | none |
| Scoped selection or reuse at the gate | CQ-153-08 A, CQ-153-02 B | the marks give the measurement a scoping proposal would need (M3) |
| A model that classifies a rejection | II; E13 | RC is a pure table over records |
| A critic retry or re-ask | IX: MALFORMED counts as rejected | the quota wait, proven by a trial |
| An "invalid" finding state for the critic | F101-FR-020 | the diagnostician's hint |
| Speed-up forecasts | F154-FR-008 | counts, shares, ceilings |
| The Mixture of Loops skill's own copy of the slice check | outside this repository | CQ-155-25 |

## Anchors re-pinned

Read on `ca23ad19`; every line number below was verified with `sed`.

| Anchor | Spec says | Is |
|---|---|---|
| The diagnostician's call | `run-feature.ts:4067`, `:4093-4185` | `diagnoseThePhase` opens at `:4061`; its prompt `feedback: newest?.text` at `:4127`, `history` at `:4128-4130` |
| The signature's fallback | `run-feature.ts:8283-8298` | `signatureOfTheRecord` at `:8283-8299`; `handleARejection` called at `:8304`; the diagnostician at `:8384` |
| The stale diagnosis | `run-feature.ts:5995` | same |
| The critic's quota wait | `run-feature.ts:7048-7055`, `:7089` | same (`maxWaits: 3` at `:7055`, `ruleId` at `:7089`) |
| The red-gate notice | `gate-feedback.ts:85-115`, `:145-155` | port `checkOutputPortOf:85-115`; `failureSummaryOf:138-149`; `redGateFeedbackOf:155`; engine call `run-feature.ts:7486-7522`; feedback write `:7525-7531` |
| The marker prefixes | `failure-summary.ts:41-63` | `MARKER_PREFIXES` `:59`; caps `:41-50` |
| The rejection order | — | `packages/core/src/gate/limits.ts` `afterARejection:436`; place 2 `:519-532`; place 3 `:534-565`; red gate `:567-610`; commit-gate table `:612-661`; reject limit `:663-690`; place 5 `:692` |
| The run loop | — | `packages/core/src/engine/run-loop.ts` `runLoop:111`; halts on a halted phase `:148-157` |
| The verification record | — | `run-feature.ts:6783-6792` (`features/<slug>/verification/phase<N>.<k>.json`) |
| The report's reader | `select.ts:153-161` | `engineEventFilesOf:138-158` (the filter at `:153-161`) |
| The blocker path | Mixture of Loops skill `:159-161`, `:192-197` | product: `contract/draft/complete.ts:343-375`, `validate/rules.ts:929-945`, `validate/classes.ts:131-134`, `launch-checks/checks.ts:59`; skill: `validate_contract.py:49, :931` |
| The phase dependency | — | `canonical-spec-model.ts:40` (`dependsOn`), `:47` (`writeScope`); `validation-queue.ts:74` (`effectiveDependenciesOf`) |
| The `calls` dimension | — | `packages/policy/src/budget/ceilings.ts:93`; the launch lines `announce.ts:116-123` |
| The handoff | — | `packages/core/src/carry/handoff.ts` `buildHandoff:268`; the switch at `run-feature.ts:5319` |
| The commit-gate rule | `engine-v1.json:46-55` | same (`cg-sk-prefix`) |
| The parity rows | — | `parity-profile.json` `switches[]`, 153 rows, the last number 153 (`loop.speculate`) |

## Validation pass

Run on 2026-12-08 after the design artefacts existed.

| Check | Result |
|---|---|
| Change map: every F155-FR-001…-076 has a row | 76 of 76 |
| Rule tables: members equal the sets of this plan | 11 tables |
| Schemas: every `$id` named in data-model.md; none holds an exit code or a run state; the one stop reason appears only as a proposal | 10 schemas |
| Switches: the same 13 names and defaults in spec.md, plan.md and data-model.md | 13 of 13 |
| Numbers against the spec and its ledger (227/58/1/4/29, 319, 336, 219, 8, 92, 50, 117, 7 of 34, 35 of 336, 10 of 25) | unchanged |
| Success criteria: every F155-SC-001…-017 served by a fixture and a section of quickstart.md | 17 of 17 |

`speckit-analyze` then ran over spec.md, plan.md and tasks.md (its report is `analyze-report.md`).

## Open after planning

The rulings CQ-155-03, -04, -07 (ids), -08 (form), -09, -16, -18, -20, -21, -23 and -24, and the three rows raised at this stage, CQ-155-25, -26 and -27. None blocks tier A's build: each gates the switch it names, and the tasks build both branches' data or the inert reader, never the decision.
