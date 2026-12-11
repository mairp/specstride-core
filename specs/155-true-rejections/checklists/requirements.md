# Specification Quality Checklist: True rejections

**Purpose**: Validate the completeness and quality of `spec.md` before planning. Each item is a unit test of the requirements as written, not of any implementation.
**Created**: 2026-12-06 (stage 3; the requirements-quality pass of `speckit-checklist`, resolved from the feature input, its ledger, the constitution grounding and the synthesis; re-read after the anchor validation of the same day)
**Feature**: [spec.md](../spec.md)

Ownership: `[x]` means the reviewer found the requirements-quality criterion satisfied in the text of the spec. It does not mean any work is built. Items left `[ ]` name a gap the sources cannot close; each carries the `CQ-155-nn` row that holds it.

## Content quality

- [x] CHK001 The spec states WHAT and WHY; file paths appear only in Sources and Assumptions (the skill's step 7 and the Mixture of Loops skill lines are cited as anchors, never as locations of code to write). [Clarity, Spec §Sources, §Assumptions]
- [x] CHK002 Every requirement carries a *Why* clause (76 of 76, each one clause). [Completeness, Spec §Requirements]
- [x] CHK003 Every requirement names its switch and its behaviour under `parity` (76 `switch:` and 76 `parity:` lines; G0 states that its rules are invariants over every switch). [Consistency, Spec §Requirements, §Rows of the `parity` profile]
- [x] CHK004 Every switch key named in a requirement is a row of "Rows of the `parity` profile", and every row names the fields the register must hold (13 proposed keys, 3 deliveries, 2 unconfirmed or absent). [Consistency, Spec §Rows of the `parity` profile]
- [x] CHK005 No requirement, success criterion or report row promises a saving; every number is a count under a stated rule, a share, a ceiling under stated assumptions, a cost or an invariant (F155-FR-009; F154-FR-008). [Clarity, Spec §F155-FR-009, §Success Criteria]
- [x] CHK006 The mandatory sections are present: user stories with priority, "Why this priority", "Independent Test" and Given/When/Then scenarios; functional requirements; success criteria. [Completeness]
- [x] CHK007 The ten ruling seeds of the synthesis, stage 1's CQ-155-02 to -09 and the new event, closed-set, fixture and register-id questions are each a Clarifications row with options, a recommendation, a status and anchors (22 rows, CQ-155-02 to -23; -01 not raised). [Completeness, Spec §Clarifications]
- [x] CHK008 The three deviations the repository forces are stated and respected: no `.specify/`, the template read from the engine copy, the constitution read through stage 1's grounding and never edited. [Assumption, Spec §Sources]

## Requirement completeness

- [x] CHK009 The nine behaviours of the feature input map to stories P1 to P9 and groups G1 to G9, with behaviour 6 at P7 and behaviour 7 at P6 as the input numbers them (the in-scope table carries the mapping). [Completeness, Spec §What this feature is]
- [x] CHK010 All 25 constraints carried from stage 1 appear as requirements ("Constraints carried from stage 1", one "Where" per row; every row names at least one F155-FR id that exists). [Completeness, Spec §Constraints carried from stage 1]
- [x] CHK011 Every ruling stage 1 raised appears as a ruling request, and each row states what the spec does under the other answer (CQ-155-02 to -09, -16 to -23). [Completeness, Spec §Clarifications]
- [x] CHK012 Every red-team channel stage 1 marked re-opened or widened has a requirement (V-16, -17, -19, -20, -21, -27: F155-FR-071 to -076), and the 21 unchanged channels are named in one statement. [Coverage, Spec §G10]
- [x] CHK013 Behaviours an existing requirement already demands are written as "deliver", add no behaviour and stay on under `parity`: F153-FR-016 (digest), F148-FR-016 (`flaky`), F154-FR-016 (the reader), F153-FR-003 and -017 (the ingress). [Consistency, Spec §Where the spec already requires it]
- [x] CHK014 Governance is restated as a requirement and never weakened: one source of verdicts, nonce-bound, the full gate before the critic, no digest, count or history in a critic input, no tools, one approval and one commit, the single ingress, closed sets by ruling, off under `parity` (F155-FR-004). [Completeness, Spec §F155-FR-004]
- [x] CHK015 The out-of-scope list of the feature input is reproduced with a one-line reason and the seam this spec leaves (the swarm, N candidates, A2A, scoped selection, reuse at the gate, a classifier of rejections, a critic retry, an "invalid" verdict state, speed-up forecasts). [Completeness, Spec §Out of scope]
- [x] CHK016 Every record the requirements and the register rows name is a Key Entity: notice digest, canonical failing-test-id list, frozen-streak record, phase-end record, diagnostician call record, baseline capture record, lever bound, lever call record, slice finding, oracle declaration, source-class table (11 rows). [Completeness, Spec §Key Entities, CQ-155-16]
- [ ] CHK017 Is the rule id of each pure table (the stop, the signature source, the marks, the source classes, the slice checks, the bound) named in the spec, or left to the register row, as the proposed switch keys are? [Gap, Spec §F155-FR-003, CQ-155-16]

## Requirement clarity

- [x] CHK018 The stop rule is fully specified: K and its key (the canonical failing-test-id list and exit codes), what is compared and what is never compared, the bare-notice key until the digest lands (CQ-155-20), the outcome and stop reason by ruling, the trail's content, the counts' fate, and that no model call follows. [Clarity, Spec §F155-FR-036 to -045]
- [x] CHK019 The digest's content and budget are specified: per failed command the exit code, argv, failing lines (at most 40), 80 and 40 tail lines, the failing test ids, F153-FR-016's caps unchanged and no byte cap added; the `not ok` marker row is a ruling (CQ-155-05). [Clarity, Spec §F155-FR-026 to -028]
- [x] CHK020 The signature's sources are specified for a gate death (the digest's failing test ids, else the all-tasks fallback and its event), for a critic rejection (F101-FR-019 unchanged) and for a commit-blocked approval, with the event that records each call and its source. [Clarity, Spec §F155-FR-046 to -048]
- [x] CHK021 The three slice checks are each specified with where they run (validation, before any model call), what refuses (a declared non-zero expected result; an absent named path; an editable declared oracle), what warns (prose) and what is recorded unchecked (no oracle declared), and what the dry run prints. [Clarity, Spec §F155-FR-056 to -062]
- [x] CHK022 "Not derivable" is defined as the print for a share the record cannot give, and "not captured" as the print for a baseline the runtime did not take; neither is ever a number. [Clarity, Spec §F155-FR-017, -032]
- [x] CHK023 The tiers are defined (A now; B behind a live trial read by the owner; C by ruling) and a tier's gate is defined as a measurement read and a register row, adding no exit code, stop reason or run state. [Clarity, Spec §F155-FR-011, CQ-155-15, -17]
- [x] CHK024 The quota bound is defined in its unit (calls and cost, never tokens), its default (the serial loop's counts), who may raise it (contract pin or flag) and who may only lower it (a project file). [Clarity, Spec §F155-FR-020 to -022]

## Requirement consistency

- [x] CHK025 The stop rule never approves, rejects on its own, spends an outer counter or adds an exit code, and it never chooses what the gate runs; F155-FR-006 and -034 hold the same line for marks. [Consistency, Spec §F155-FR-006, -034, -038]
- [x] CHK026 The critic's input is protected consistently: no digest, mark, count, history or slice-check pass reaches it; the diagnostician's reduced input under CQ-155-04 A and its full input under B are both stated. [Consistency, Spec §F155-FR-004, -030, -056, -075]
- [x] CHK027 The closed sets table agrees with the requirements and the Clarifications rows: no exit code, one stop reason (CQ-155-02), one blocked reason or a mapping (CQ-155-03), no new outcome, attempt kind, rejection kind, check condition or `endCause`. [Consistency, Spec §Closed sets, §F155-FR-002, -039, -042]
- [x] CHK028 Every cross-spec change is a row of "Cross-spec amendments" with its ruling, and no other spec is edited (20 rows; F101, F103, F105, F107, F117, F127, F148, F152, F153, F154, annex E, F100-FR-138, spec 153 L-5). [Consistency, Spec §Cross-spec amendments]
- [x] CHK029 The requirement text and the Clarifications rows agree on what is answered and what is open: 12 answered by the owner, 2 answered in part (-07, -08), 8 open or unverified (-03, -04, -09, -16, -18, -20, -21, -23), and the requirement text states both branches of each open row. [Consistency, Spec §Clarifications, §F155-FR-030, -039, -042, -060, -061, -065, -067]
- [x] CHK030 The Rationale's figures agree with the feature input and its ledger row by row (T1 to T17, M1 to M5, E1 to E3, E7, E10, E13, E15, E16), and the success criteria use the same figures. [Consistency, Spec §Rationale, §Success Criteria]

## Acceptance criteria quality

- [x] CHK031 Every success criterion is measurable from a record, a fixture or a live trial, and none is a speed-up guess; F155-SC-011 and -012 state the trial must report which way the figure moved. [Measurability, Spec §Success Criteria]
- [x] CHK032 The replay criterion is stated as a count under the stated rule with the phases it names (4 and 12 at attempt 3; 8 phases; 117 against 319), traceable to M1a. [Measurability, Spec §F155-SC-001]
- [x] CHK033 Each story's "Independent Test" names the fixture or record it runs on and the single fact it observes. [Measurability, Spec §User Scenarios & Testing]

## Scenario coverage

- [x] CHK034 Primary, alternate and exception flows are covered: a notice with and without a digest, a phase that freezes and one whose failure moves, a frozen phase with and without a later admissible phase, a resume after the stop, a report that cannot attribute a run file, a slice check that cannot read the model. [Coverage, Spec §Edge Cases]
- [x] CHK035 Recovery is covered: the streak survives resume and relaunch and is set aside only by a ledger reset; the bound keeps the run resumable through `budget-cap`; a quota wait pauses and re-calls with a new nonce. [Coverage, Spec §F155-FR-020, -043, -066, -067]
- [x] CHK036 The parity scenario is covered from both sides: with every switch off the records are byte-identical (F155-SC-002) and no file, event or call of this feature exists (F155-SC-017), while the deliveries stay on. [Coverage, Spec §Rows of the `parity` profile]

## Edge case coverage

- [x] CHK037 The named edge cases each have a requirement that decides them: a digest that cannot be built (F155-FR-007, -029), a failure that changes every attempt, a renamed test, a baseline that never moves (CQ-155-21), a digest too large for the handoff, an unattributable run file, an unreadable model. [Coverage, Spec §Edge Cases]
- [x] CHK038 A malformed or unrecognised critic reply is covered in both directions: MALFORMED counts as rejected (F155-FR-065) and a recognised quota line is waited out and counted as nothing. [Edge Case, Spec §F155-FR-065 to -067]
- [ ] CHK039 Is a failing test marked flaky kept out of the stop's key, and is the answer stated in the requirement text once ruled? [Edge Case, Spec §F155-FR-037, CQ-155-21]

## Non-functional requirements

- [x] CHK040 Determinism is specified as a requirement: the same notice gives the same digest and the same list on every derivation, and every decision gives the same result on the same durable inputs (F155-FR-003, -035; F155-SC-003). [Clarity, Spec §F155-FR-003, -035]
- [x] CHK041 Security and injection are specified: test output enters by the one ingress, is redacted with fail-closed drop, capped and engine-labelled; the fixture exemption never exempts a registered secret; the residual risk is tracked. [Coverage, Spec §F155-FR-029, -063, -064, -075]
- [x] CHK042 Degrading never stops a run: a failed part keeps the as-is output, records the reason and never halts (F155-FR-007); every new record has a schema validated at every boundary (F155-FR-008). [Coverage, Spec §F155-FR-007, -008]
- [x] CHK043 Terse output is a requirement: the digest stays inside F153-FR-016's caps, the report prints rows, the bound is announced as one line. [Clarity, Spec §F155-FR-026, -027, -021]

## Dependencies & assumptions

- [x] CHK044 The dependencies on 153 and 154 are stated as rulings that bind (CQ-153-02 B, -05 A, -08 A, -14 A, CQ-154-07 A, CQ-154-15 A) and not re-specified. [Dependency, Spec §Rationale, §F155-FR-004, -041, -053]
- [x] CHK045 The assumptions name what is proposed and what is open: the switch keys and rule ids are names awaiting a register row; the diagnostician cap's default is the one `[NEEDS CLARIFICATION]`; the 153 and 152 workspaces are the replay fixtures. [Assumption, Spec §Assumptions, §F155-FR-049]
- [x] CHK046 The register-id drift (DV-120 against DV-122) is carried as a blocker, not a ruling, and no row takes an id before it is reconciled (CQ-155-19; `consolidation.md` :1048). [Dependency, Spec §F155-FR-045]

## Ambiguities & conflicts

- [ ] CHK047 Does the default diagnostician cap per phase exist in any source, or is the proposed 3 (equal to K) the owner's to rule? No source states one. [Ambiguity, Spec §F155-FR-049, CQ-155-16]
- [ ] CHK048 Is the quota wait's state under `parity` confirmed by a register row, before F155-FR-065 to -067 run there? None was found (C23). [Conflict, Spec §F155-FR-074, CQ-155-09]
- [ ] CHK049 Is the all-tasks fallback a registered difference from F101-FR-019's `text:` hash? Unverified; no register row was found or excluded. [Ambiguity, Spec §F155-FR-046, CQ-155-23]
- [x] CHK050 The one conflict between a spec note and the data (spec 153 :880's "15" stop reasons against 16 in `stop-reasons.json` and annex E) is recorded as a stale note, not a live drift (Q27). [Conflict, Spec §Assumptions]

## Notes

- Items left `[ ]`: CHK017, CHK039, CHK047, CHK048, CHK049. Each names its `CQ-155-nn` row; none could be resolved from the feature input, its ledger, the constitution grounding or the synthesis, because each asks the owner or the register.
- Resolved during this pass (not listed as gaps): the two records CQ-155-16 names without an entity row (the baseline capture record and the lever call record) are added to Key Entities; the Status line names this pass.
- Check items off as completed: `[x]`. Items are numbered sequentially. `/speckit-implement` reads checklist state and does not modify markers.
