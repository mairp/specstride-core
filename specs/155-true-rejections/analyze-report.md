# Specification Analysis Report: 155-true-rejections

**Run**: 2026-12-08, `speckit-analyze` over `spec.md`, `plan.md` and `tasks.md`, with `data-model.md`, `quickstart.md`, `research.md`, `contracts/`, `checklists/requirements.md` and `constitution-grounding.md` as supporting artefacts. This repository has no `.specify/`; the artefacts were read directly. Constitution v3.0.3 (`/root/specstride-dsh/.specify/memory/constitution.md`), non-negotiable inside the run. `spec.md` is read-only to this stage (the prompt's guardrail: only the feature directory's new files are written), so a finding whose fix belongs in the spec stays here with its `CQ-155-nn` row.

**Result, first run**: 0 critical, 4 high, 6 medium, 3 low (13 findings). 7 were resolved the same day in `plan.md`, `data-model.md`, `tasks.md` and `quickstart.md`; 4 stay open with their ruling row; 2 are kept by design. Nothing was weakened to clear a finding.

**Result, second run** (after the fixes): 0 critical, 2 high, 2 medium, 2 low (6 findings), all of them the open or kept rows below; no new finding.

## Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation | Resolution |
|----|----------|----------|-------------|---------|----------------|------------|
| A1 | Ambiguity | HIGH | spec.md F155-FR-032 ("the tree before each attempt"); plan.md DQ-1; tasks.md T087, T089 | The engine keeps the proposer's changes between attempts, so a capture on the tree before attempt k > 1 marks every persistent failure `baseline`; KY-1 then empties the stop's key and F155-FR-037 never fires | Read "the tree before each attempt" as the phase's base tree, captured once per base | **Open → CQ-155-26** (raised by the plan; recommended A). `loop.digest.marks` refuses `on` until it is answered (data-model.md D13) |
| C1 | Underspecification | HIGH | spec.md F155-FR-058, US7 scenario 1; plan.md SX-1; tasks.md T162 | "A declared expected result" has no field: no verification declaration, task or contract schema of the tree carries an expected exit code (searched `packages/contracts/schemas/`, `packages/pipeline/src/contract/`) | A ruling on where the expectation is declared | **Open → CQ-155-27** (new; A: an optional field of the verification declaration; B: none, and SX-1 is never a blocker). Until answered SX-1 records `unchecked` with its reason (plan.md "Ruling dependencies"; tasks.md T162). Under the as-is grammar, phase 4's case (T10) is caught only as SX-2's prose warning |
| U1 | Underspecification | HIGH | spec.md F155-SC-001; plan.md KY-3; tasks.md T123 | SC-001's count (117 against 319) was measured on bare notices (M1), whose key is the open CQ-155-20; the replay could not reproduce it while the row is `null` | Run the replay under a trial ruling and say so | Resolved: T123 runs with the trial ruling CQ-155-20 = A in a temporary ruling record and states that under B the count is not reproduced; the repository's ruling record is never written (T128, T129) |
| I5 | Inconsistency | HIGH | spec.md F155-SC-002, F155-FR-025 (on under `parity`); tasks.md T033, T034 | A delivery that is on under `parity` changes the notice of a gate-death path that today has no digest, so "byte-identical with every switch off" fails on that path | Name the delivery as the one allowed difference | Resolved: T034 allows a notice of a path T070 delivers to differ only by its digest (row 126); the replay of SC-002 (T125) reads frozen records and is unaffected |
| G1 | Constitution (XI) / Inconsistency | MEDIUM | spec.md Edge Cases ("a baseline failure that never moves does not freeze"); plan.md stop design; data-model.md D5 | With `loop.digest.marks` off nothing is known to be baseline, so the edge case cannot hold; the plan was silent | State the condition, never impute | Resolved: plan.md "Baseline failures and the key": the edge case holds with the marks on; with them off every id stays in the key and the trail records `baseline: not captured` |
| I1 | Inconsistency | MEDIUM | data-model.md D1; plan.md measurement design; tasks.md T049 | The report's frozen-run rows were said to go "through `keyOf`", which reads open rulings (CQ-155-20, -21); T049 compares ids and bare bytes directly | One rule: F155-FR-016's own | Resolved: D1 and the plan say the report compares the canonical list and exit codes, or a bare notice's bytes, and reads no ruling row |
| I3 | Inconsistency | MEDIUM | quickstart.md step 1; tasks.md T042 and Phase 3 checkpoint | `specstride report --workdir` resolves a control root from a workdir (`report.ts:255-265`); the recorded copy is a control root, not a workdir | Open the copy as the control plane | Resolved: T042 and the checkpoint open it through `controlPlaneOf`; quickstart says the CLI form needs a workdir whose control root is the copy |
| I4 | Inconsistency | MEDIUM | tasks.md "Dependencies & Execution Order" | Phase 19 was ordered after 18, which waits on CQ-155-09 (⏸) and may never start | Order 19 after 16, and after 17 and 18 only where built | Resolved |
| C2 | Coverage | MEDIUM | spec.md F155-FR-056 (cites the Mixture of Loops skill); plan.md DQ-2; tasks.md Phase 16 | The skill derives its own draft in Python outside this repository; the product's check does not bind that path | A ruling on the skill path | **Open → CQ-155-25** (raised by the plan; A: the skill calls the product's check). Phase 16 binds the product's path only |
| E1 | Coverage | MEDIUM | spec.md Clarifications (counts: 9 open) | Three rows raised at this stage (CQ-155-25, -26, -27) are not in the spec's table; spec.md is read-only here | The owner copies them into the spec | **Open**: the rows stand in plan.md "Ruling dependencies", data-model.md D13 and `contracts/schemas/rulings-155.schema.json` |
| I2 | Inconsistency | LOW | plan.md Technical Context | The baseline capture's cost was said to be announced by the bound line; F155-FR-021 bounds model calls, and the capture makes none | Record it where it is spent | Resolved: the capture's time is in its record and inside the run's time cap; the bound does not count it |
| D1 | Duplication | LOW | spec.md G10 (F155-FR-071…-076) | Each restates an earlier requirement (-023/-043, -022/-024, -039/-044, -001/-065, -029/-030, -009/-013/-017) | Fold | Kept: one requirement per re-opened channel, as stage 1 asks; tasks.md Phase 19 tests each |
| E2 | Coverage | LOW | spec.md F155-SC-011, -012 | Live-trial outcomes; no build task can satisfy them | Name the trial | Kept: T205 writes the owner's live-trial procedure; T196 names them live-trial criteria |

## Coverage Summary

| Requirement group | Requirements | With a task | Task IDs (first, see tasks.md "Coverage map") |
|---|---|---|---|
| G0 across every slice | F155-FR-001…-011 | 11 of 11 | T011, T012, T016–T018, T036, T045, T191–T203 |
| G1 measure | -012…-018 | 7 of 7 | T037–T056 |
| G2 the bound | -019…-024 | 6 of 6 | T016, T057–T068 |
| G3 the failure named | -025…-035 | 11 of 11 | T024–T028, T069–T101 |
| G4 the stop | -036…-045 | 10 of 10 | T102–T125 |
| G5 the moving signature | -046…-051 | 6 of 6 | T133–T146 |
| G6 feedback that repairs | -052…-055 | 4 of 4 | T075, T147–T159 |
| G7 the slice check | -056…-062 | 7 of 7 | T160–T171 |
| G8 the false classes | -063…-068 | 6 of 6 | T172–T182 |
| G9 the panel | -069, -070 | 2 of 2 | T183 |
| G10 channels | -071…-076 | 6 of 6 | T184–T189 |
| Success criteria | F155-SC-001…-017 | 17 of 17 | (SC-011, -012: live trial, T205) |

Unmapped tasks: none. Every task cites at least one F155-FR or F155-SC, except the fixture and recording tasks of Phase 2 (T019–T023, T033), which cite the success criteria they serve.

## Constitution Alignment Issues

None at CRITICAL. II, III and XVIII hold in every phase: the stop's outcome is `blocked` and approves nothing; the marks are marks; every switch is off under `parity` with `registerRows: []`; the critic's inputs are guarded by T036, T101 and T201. G1 was a XI wording gap (a share or mark imputed where nothing is known), resolved.

## Metrics

| Metric | First run | Second run |
|---|---|---|
| Functional requirements | 76 | 76 |
| Success criteria | 17 | 17 |
| Tasks | 208 | 208 |
| Requirements with ≥ 1 task | 76 (100 %) | 76 (100 %) |
| Ambiguity count | 1 | 1 (A1, open) |
| Duplication count | 1 | 1 (D1, kept) |
| Critical | 0 | 0 |
| High | 4 | 2 (A1, C1: open) |
| Medium | 6 | 2 (C2, E1: open) |
| Low | 3 | 2 (D1, E2: kept) |

## Next Actions

- No critical finding: the tier-A phases (1 to 12) can be launched as planned. Phases 8, 10, 11 and 16 land their code with their switch refusing `on` until CQ-155-26, CQ-155-03/-16/-20/-21 and CQ-155-07/-25/-27 are answered; Phases 17 and 18 do not start before CQ-155-08's form and CQ-155-09.
- The owner copies CQ-155-25, -26 and -27 into spec.md's Clarifications table and answers them with the other open rows.
- Then: the Mixture of Loops dry run of quickstart.md, "The dry run that prints the plan".
