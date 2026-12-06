# Constitution grounding: 155-true-rejections

**Stage**: 1 of 3 (`prompts/155-true-rejections/1-constitution.md`). This is a check only: no
constitution is amended, nothing is written under `.specify/`.
**Date**: 2026-12-06
**Feature input**: `prompts/155-true-rejections/research-synthesis.md` ("The shape the evidence
supports": nine behaviours, three tiers, ten ruling seeds) and its ledger. The owner answered the
ten seeds by recommendation on 2026-12-06 (the prompt's "The owner's answers"; the README's "Decided
by the owner"). Every answered seed is judged against the principles below all the same.
"Behaviour n" means behaviour n (1–9) of the synthesis. "T-n" is a tension of this file; "CQ-nnn-nn"
a ruling request. Constitution line numbers (`L`) are those of the file named under "Constitution
checked".

## Constitution checked

- **Checked against**: `/root/specstride-dsh/.specify/memory/constitution.md`, **v3.0.3**,
  ratified 2026-07-27, last amended 2026-11-08 (L522: "**Version**: 3.0.3 | **Ratified**:
  2026-07-27 | **Last Amended**: 2026-11-08"). Its Sync Impact Report (L4-5): "Version change:
  3.0.2 → 3.0.3 (2026-11-08)", "Bump rationale: PATCH."
- **It is the newest engine copy.** The claude copy is v3.0.2
  (`/root/specstride-claude/.specify/memory/constitution.md`, footer :496). The hermes copy is
  v3.2.0 (`/root/specstride-hermes/.specify/memory/constitution.md`, footer :729); its Host Annex H
  says of itself (:554): "This annex binds the specstride-hermes repository only. It reads
  principles I–XX for the Hermes host and narrows them; it never widens or overrides one." A diff of
  the text from `# Specstride Constitution` to the end of the file, dsh against hermes, differs only
  by the inserted annex block and the footer line: no engine principle differs.
- **Delta summary** (the three steps after 3.0.2; the 154 grounding's table "Constitution checked"
  is the source for the first row, re-checked for the others):

| Change | What changed | Touches spec 155? |
|---|---|---|
| 3.0.2 → 3.0.3 (2026-11-08, PATCH) | The licence: Additional Constraints, Licence row (L492), MIT → Apache-2.0; Principle VI's dependency-licence bullet (L245). "no principle is added, removed or redefined" (L11) | No |
| hermes 3.0.3 → 3.1.0 (2026-11-08, MINOR) | "Added sections: Host Annex H — Hermes" (hermes :60); "Modified principles: none." (:59) | No (host annex) |
| hermes 3.1.0 → 3.1.1 (2026-11-08, PATCH) | "Modified principles: H2 (wording), H8 (wording)." (:40) | No (host annex) |
| hermes 3.1.1 → 3.2.0 (2026-11-11, MINOR) | "Modified principles: H2 (expanded), H6 (expanded)." (:20) | No (host annex) |

No `CQ-155-01` is raised on the baseline. Both the dsh and the hermes file are git-ignored in their
repositories, so their versions rest on their footers and reports; a constitution copy outside the
directories searched was not looked for.

- **Tree this check was made on**: `feat/155-true-rejections` @ `2cf13d15174f559b1c6f3a33b4afe7c9a47d89e8`,
  equal to `main` (`2cf13d15`, "Merge pull request #46 from mairp/feat/154-concurrency-and-parallelism"),
  no tracked file modified. Every `specs/…` line this file cites was read on that tree; the prompt's
  precondition held, so nothing needed re-pinning.
- **Baseline of this repository's specs**: specs 148 to 154 were planned against the same v3.0.3
  (the 154 grounding, "Constitution checked").

Three structural facts this check rests on (as in the 154 grounding):

- **NON-NEGOTIABLE** principles are I, II, III, VI, VII, VIII, IX, XII and XVIII (headings L128 to
  L451). "Principles II, III and XVIII cannot be justified away" (L515-516).
- The Additional Constraints row "Micro-loops and parallel units add no exit code and no stop reason"
  (L488) and Principle XX's last sentence, "Parallel work never produces a verdict, never spends an
  outer counter, and adds no exit code and no stop reason" (L445-446), bind **micro-loops and
  parallel work**. Spec 155 is serial and adds neither. The row that binds it is "Stop reasons: A
  closed, versioned enumeration, part of the interface" (L489): a member changes only by a recorded
  ruling, versioned.
- Governance gives a path only for deviations from NON-NEGOTIABLE principles (Complexity Tracking,
  L514-516). A deviation from a plain principle is designed out or raised.

## Principle-by-principle check

Verdicts: **applies** (a MUST for spec 155) · **n/a** (read, and nothing binds it) · **tension**
(see "Tensions"). NN = NON-NEGOTIABLE. II, III and XVIII cannot be justified away.

| Principle | What it requires of spec 155 (constitution fragment) | Behaviour it binds (1–9) | Tension or conflict | Ruling needed? |
|---|---|---|---|---|
| I. Durable state on disk, no watcher in the control path (NN) | "All progress of a run is coordinated through durable files on disk." "A gate is handed an evidence path only after the pass that produced it has exited." "Resume position is derived from verified records on disk, never from a counter held in memory." The frozen-signature count, the digest comparison and the phase-end record are derived from durable feedback and ledger records, never from events or a count in memory (F153-FR-006, -021) | 3, 4, 5 | none | No |
| II. Adversarial, non-self-approving gate (NN) | "The phase gate with the independent critic is the **only** source of a verdict. An inner check, a micro-loop result, a routing decision or a host model's judgment never approves anything". "Missing, duplicated, wrong-nonce or malformed verdicts fail safe: they count as rejected." "It starts a fresh session every time." "No model output may change workflow state directly. Models propose; the engine disposes." A stop, a mark, a digest and a slice check approve nothing; the gate stays red; the quota re-call is one call per nonce and per session | 3, 4, 5, 6, 7, 8, 9 | **T-a**, **T-c**, **T-d**, **T-e**, **T-g**, **T-h** | Yes (T-g is fixed by design; T-h only if ever built) |
| III. Grounded, read-only, injection-proof verification (NN) | "Inner checks are deterministic commands, fixed before work starts, and run by the runtime, never by the proposer's own harness." "Text that originates outside the runtime is data, never instruction". "Project configuration may narrow a run but never widen it." Test output enters only through the one ingress; a test title or a slice rule never steers a run; the exemption and the bounds narrow only | 3, 4, 5, 6, 7, 8 | **T-b**, **T-c**, **T-f** | Yes (CQ-155-04, CQ-155-08) |
| IV. Single source of truth for spec grammar | "All spec grammar lives behind one canonical model and one adapter registry… A new spec format is a new adapter, never a second parser. Every consumer reads the canonical model". The slice check, the out-of-scope mark and the dependency test read task text through the canonical model | 3, 6 | **T-e** | No |
| V. Best-effort observability that never breaks the loop | "A bad line, a full disk, a dead collector or a missing component must never stall or fail a run." "Telemetry describes a run; it is never the workflow's event bus." The report and the measurement are observers; the stop rule decides on records, not on events | 1, 4 | **T-l** | No |
| VI. Typed core, replaceable edges (NN) | "Data is validated against a schema at every process, file, network and provider boundary." "The core depends on no provider SDK". The phase-end record, the stop's terminal cause, the marks and the new report rows have schemas | all | none | No |
| VII. One open harness registry (NN) | "No requirement, check or control path may assume a closed list of harnesses." "Shared control flow never tests a harness name." The capacity classifier reads the quota classifier of feature 127, never a harness name | 8 | none | No |
| VIII. Unattended, hermetic proposer passes (NN) | "**Never wait for a human.** No pass blocks on a permission prompt or an interactive login… A run that is blocked on a human decision says so with a distinct signal; it does not loop." "**Fresh session per attempt.**" The frozen-signature stop is what this principle asks of a run that cannot progress; after it, a pass never waits and the run rests on its signal | 4, 8 | **T-a** | Yes (CQ-155-02, CQ-155-03) |
| IX. The critic has no tools and a known budget (NN) | "**No tools, by any route.**" "**Known budget.**" Nothing of 155 touches the critic's form; the panel would multiply tool-less calls and grounding budgets | 9 | **T-h** | No (not built) |
| X. Recorded harness versions | "Every tested adapter pins a version range with a `verified-on` date." The capacity classifier's proof is a recorded trial on a pinned harness | 8 | none | No |
| XI. Truthful stream telemetry | "Unknown values are `null`, never invented". A share the record cannot give prints "not derivable"; a token count the tree does not record is never imputed | 1, 2 | **T-l**, **T-i** | No |
| XII. Verifiable here, lawful everywhere (NN) | "Tests use fake binaries, stub agents and recorded fixtures." "**Secrets by reference.** Secrets are stored only as `env:`, `file:` or keychain references and never appear in prompts, events, evidence, the digest or a UI." "**Unavailable means deferred.**" The exemption, the classifier and the stop rule are proven by fakes or marked unverified; the digest carries no secret (the ingress drops) | 3, 6, 8 | **T-f**, **T-g** | Yes (CQ-155-08) |
| XIII. Facts and judgment are separated | "The model never writes a status: only validation promotes a launch contract". "A routing or classification decision is made by a pure table and recorded with its rule id." The stop, the marks, the source classes and the slice checks are pure tables with rule ids | 1, 3, 4, 6, 8 | **T-e** | No |
| XIV. Declared verification is preserved, never invented | "Verification commands come only from an existing verification declaration or from commands literally declared in the plan or tasks." The slice check compares tasks with the declared plan; it declares no command; the oracle it checks is declared, never computed by the engine | 6 | **T-e** | No |
| XV. Invocation is consent; dry-run withholds it | "`dry-run`… derives and validates, reports what would be launched, and stops." "No comment, mode or setting bypasses a launch check, the terms gate or a budget." The slice check is a launch check; the multiplier bound is a budget | 2, 6 | **T-e**, **T-i** | No |
| XVI. The supervisor only reads | "A relaunch happens only for a stop that the run's own records classify as transient". "A pause for quota is not a stop and spends no budget of any kind." "Counts and attempt numbers survive a resume or relaunch unless the consumer resets them on purpose." The new stop is non-transient; the quota wait is a pause; the frozen-signature count is durable | 4, 8 | **T-a**, **T-g** | No (by design) |
| XVII. Missing prerequisites are skips, never passes | "A missing prerequisite is reported as a skip with its reason, never as a pass." A phase that depends on a frozen phase is skipped with its reason; an oracle the engine cannot locate is unchecked, not a blocker | 4, 6 | **T-a**, **T-e** | No |
| XX. Deterministic parallelism | "Parallel work never produces a verdict, never spends an outer counter, and adds no exit code and no stop reason." Read for its closed-set rule only: spec 155 is serial | none | none (see "Constitution checked") | No |
| XVIII. Parity before capability (NN) | "An intended difference is a row in the divergence register with the owner's ruling. It is never discovered as a test failure." "Documented defects and accidental behaviours are preserved unless a register row fixes them." "A second suite runs every fixture with the layer on and stub agents that never complete a unit of work; its output is identical apart from fields the register names." Every switch of 155 is off under `parity`; deliveries are on | all | **T-j**, **T-k** | Yes (register rows; the id drift) |
| XIX. Context is budgeted | "Command output is terse by default; verbose output is opt-in." The digest keeps the caps of F153-FR-016 (40 failing lines, 80 and 40 tail lines); the report is terse; the bound is announced as a count | 1, 2, 3 | **T-b** | No |
| Additional Constraints | "Micro-loops and parallel units add no exit code and no stop reason". "Stop reasons: A closed, versioned enumeration, part of the interface". "Project configuration narrows only". "Exit codes 20 to 24 of the pipeline runtime are part of the interface". The stop's cause is a ruled member; exit code 2 is reused; the refusal before launch is the existing code 20 | 2, 4, 6 | **T-a**, **T-e**, **T-k** | Yes (CQ-155-02, CQ-155-03) |
| Development Workflow | "Every code path degrades instead of failing: a failing proposer pass must not kill the run." "Tests are required for every feature." A digest that cannot be built keeps the frame (F153-FR-016's placeholder); a reader that cannot attribute a run says so | all | none | No |
| Governance | "A deviation from a non-negotiable principle is recorded in the plan's Complexity Tracking table with its justification, or the plan is rejected." "Amendments are made by the owner." "PATCH for wording and citations" | all | **T-f** (the recording form) | No constitution amendment |

## Tensions

Each verdict is one of: `no conflict` / `resolved by design: …` / `deviation → Complexity
Tracking` / `needs owner ruling` / `needs amendment → CQ-155-nn`.

### (a) The frozen-signature stop against VIII, XVI, the Additional Constraints and XX (behaviour 4)

- **Is the frozen signature a human decision?** Yes, by the record. The three exits the synthesis
  names are the owner's: amend, split or refuse. Phase 4's frozen run ended only by "the human
  amendment of 2026-11-15" (ledger T10, OK); phase 12's ended at attempt 71 (the synthesis §1; T9, OK). The engine
  cannot make that decision, and VIII L277-279 says what a run must do then: "A run that is blocked
  on a human decision says so with a distinct signal; it does not loop." F153-FR-021 already cites
  VIII ("it does not loop") for a spent budget. The stop is therefore **required** by VIII, not in
  tension with it: without it, the 92 and 69 identical notices are the loop VIII forbids.
- **What is the distinct signal today?** A run-level one. The halt banner of F101-FR-014 (spec 101
  :264: "the limit, that a person is needed, the latest phase evidence and feedback, the hint and
  the acceleration note where they exist, the history of phase attempts, and a rejection trail of
  one gist line of at most 100 characters per archived phase attempt"), the stop reason, exit 2, and
  the run state `blocked-on-human` (annex E §E.2 L109: "The run cannot go on without the consumer.
  It rests until `resume`"), reached through a blocked reason (§E.2 L149: "A closed set. Each ends
  the engine with a stop reason of §E.3 and the state `blocked-on-human`."). The red-gate budget's
  halt uses it: F153-FR-022 (spec 153 :471) "MUST halt the run with the halt banner and rejection
  trail of F101-FR-014, the stop reason `max_rejects` and exit code 2".
- **The owner's answer (seed 1): the phase ends, the run continues, K = 3, a new stop-reason member
  by ruling, no new exit code.** Three things follow from the principles, not from preference:
  1. **The run cannot end `finished`.** §E.2 L110: `finished` means "Every phase approved,
     release verification passed, remaining stages complete". A run with an unapproved phase ends
     in another state, so the stop reason is written at the run's end even under the owner's
     answer. The only question is which member.
  2. **A later phase runs only if admissible** (XVII L429-430: "A missing prerequisite is reported
     as a skip with its reason, never as a pass."). A phase whose work needs the frozen phase's
     change is skipped with its reason; its approval later would be an approval of nothing (II:
     an approval is "bound to the verdict that produced it", L171). The dependency source is the one
     CQ-154-07 asked for (the 154 grounding, T-g); this check does not re-ask it.
  3. **No deviation is recorded.** VIII is NON-NEGOTIABLE and is met, not bent.
- **XX's last sentence and the "add no exit code and no stop reason" row** bind micro-loops and
  parallel units (L445-446, L488). The stop rule is neither, so neither forbids a member; the row
  that governs is L489, "A closed, versioned enumeration", with F153-FR-004 (spec 153 :375):
  closed vocabularies "MUST change only by the owner rulings named in 'Closed sets'". The owner's
  answer is that ruling.
- **The three designs and their cost:**

| Design | What it is | Cost |
|---|---|---|
| Reuse the red-gate halt cause (F153-FR-022) | The run halts with `max_rejects`, exit 2, cause `verification-failed` in the terminal record | Contradicts the owner's answer: one frozen phase ends the whole run and no later admissible phase runs. The stop reason says "rejects exceeded" for a cause that is not the reject limit (CQ-153-05 A accepted that for a limit halt, spec 153 :823). No new member |
| Park the phase as 154 parks a stage | A durable phase-end record; the run goes on | 154's park is a stage of a pipeline in a run of its own, "exit 22 for that stage" (the 154 grounding, T-e). Inside one run there is no parked-phase state, and the run states of §E.2 are a closed set (F153-FR-004). The park itself adds no state; but at run end a stop reason is still needed, and the nearest existing member is `max_rejects`, which misnames the cause. The phase outcome exists already: the closed set "Outcomes of a phase (`phase.ended`, field `outcome`)" holds `approved`, `halted`, `blocked`, `stopped`, `crash` (`packages/contracts/data/closed-sets.json` :3940-3941) |
| A new member by ruling (the owner's answer) | A new literal of §E.3, exit 2, non-transient, `retryable` false | A versioned change of §E.3 and of `stop-reasons.json`; a new blocked reason of §E.2 if the run ends `blocked-on-human` (L149); the compatibility projection keeps "every member 1 to 14" (F100-FR-149, annex E :257); learning's arbitration proxy reads four literals only (spec 106, T056), so a new member is not a signal; the supervisor must classify it non-transient (XVI L417-418) |

- **Two drifts to clear first.** (i) `stop-reasons.json` lists 16 members, the 16th being
  `commit_gate` (engine exit 2), while spec 153 :880 records that "annex E §E.3 and F100-FR-148
  still state 15 members" and that CQ-152-01 A mapped the blocked reason `commit-gate` onto
  `max_rejects` (annex E :159). A 16th or 17th member cannot be numbered until that is
  reconciled. (ii) The register-id drift of (k).
- **The comparison must survive behaviour 3.** The record's frozen runs were measured on the bare
  notice ("- npm test FAILED", 92 and 69 identical texts: T2, OK). Once the digest is delivered
  from attempt 1, the notice carries stream tails whose bytes may differ from attempt to attempt
  for reasons that are not the failure. A stop that compares the whole notice would then never
  fire, and the measured bound (92 and 70 attempts bounded at K) would be lost without anyone
  seeing it. **MUST**: the stop compares the same canonical failing-test-id list that behaviour 5
  uses (and the exit codes), never the raw digest bytes. The bound on digests is unmeasured
  (ledger E16, OPEN).
- **XVI, the counts.** "Counts and attempt numbers survive a resume or relaunch unless the consumer
  resets them on purpose" (L421-422). The frozen-signature streak is derived from durable records
  as the red-gate count is (F153-FR-021: "MUST be derived from durable control-plane records and
  never from a count held in memory, MUST survive a resume and a relaunch, and MUST be set aside
  with the other counts by a reset of the ledger"). After the owner's amendment, a resume finds a
  changed source and rests in `blocked-on-human` until the human confirms (§E.2 T3, L130); the
  streak counts *consecutive* equal digests, so it restarts by construction on the first attempt
  after the amendment, while the attempt ordinals do not restart.
- **II.** The stop approves nothing. The last attempt stays a rejection of kind `gate-failed`
  (`KINDS_OF_A_REJECTION`, `packages/core/src/gate/limits.ts:117-122`); no approval record is
  written; no model output triggers it (the digest is compared by the engine: "Models propose; the
  engine disposes", L174). K is configuration, and F153-FR-009's rule holds: a project file may
  lower K, never raise it.
- **The planner.** A phase that ends has no next attempt, so `next` of §E.1 is not called for it
  and no attempt kind is added (`ATTEMPT_KINDS`, `packages/contracts/src/ep/critic-strategy.ts:39`).

**Verdict: resolved by design, given the MUSTs; the closed-set change needs its amendment rows →
CQ-155-02 (the stop-reason member) and CQ-155-03 (how the run ends). No deviation.** If CQ-155-02
were refused, the cause maps onto `max_rejects` with the cause in the terminal record, as CQ-153-05
A did, and nothing else of behaviour 4 changes. Anchor: VIII L277-279; XVI L417-422; XVII L429-430;
Additional Constraints L488-489, L494; annex E §E.2 L109-110, L130, L149, L159; F101-FR-014;
F153-FR-004, -021, -022; CQ-153-05.

### (b) The digest from attempt 1 and `not ok` as a marker against III, XIX, F153-FR-019 and the marker vocabulary (behaviour 3)

- **III: the digest is data.** Test output is "Text that originates outside the runtime", which "is
  data, never instruction" (L194). It enters through the one port: `checkOutputPortOf`
  (`packages/cli/src/engine/gate-feedback.ts:85-115`) hands the stream's tail to `ingress.document`
  and returns the drop mark when the redactor cannot clear it; F153-FR-017 (spec 153 :444): "The
  summary MUST pass the ingress of F153-FR-003 before it enters the feedback; a part the redactor
  cannot clear MUST be dropped and marked." A `not ok` line carries a test title, which the proposer
  wrote; framed and engine-labelled, it is data (F153-FR-003, :370: "be framed as engine-labelled
  data"). **No conflict, given one MUST**: the new marker lines take the same port and the same cap
  of 40 (F153-FR-016, :439: "at most 40, then `… <n> more`").
- **A tension the code shows: the digest already reaches a critic-class input.** F153-FR-019 (:454):
  "The red-gate feedback MUST go to the proposer of the next attempt only and MUST NOT reach a
  critic-class input." F153-FR-050 (:623): "No critic-class input MUST hold the output of a check".
  F101-FR-020 (spec 101 :304): "A call of the diagnostician MUST be a critic-class call". F101-FR-017
  (:285): "The diagnostician MUST therefore also run after a rejection by the verification gate".
  The diagnostician's prompt holds the newest feedback in full: `feedback: newest?.text ?? ""`
  (`packages/cli/src/engine/run-feature.ts:4127`), where `newest = records[records.length - 1]`
  (:4066-4067) is the red-gate notice (`redGateFeedbackOf`, :7487-7491; put in the map at :7550).
  So every notice that carries a digest is handed to a critic-class call. Today that is 8 of 227
  notices (T2, OK); with the digest from attempt 1 it is every gate death. II is not at stake (the
  diagnostician "MUST never write an approval record, a verdict or feedback", F101-FR-020 :304),
  but the letter of F153-FR-019 is. Whether F153-FR-019's "critic-class input" was meant to include
  the diagnostician, which by design receives the rejection history of the phase (R5; F117-FR-022), this check
  cannot tell from the text: the requirement names "the proposer of the next attempt only".
- **Resolution that keeps both requirements as written (recommended):** the diagnostician receives
  the digest reduced to its failing test ids and exit codes (the same canonical list that behaviour
  5 signs), never the marker lines, the tails or any stream text. It loses nothing it uses: the
  hint names what to repair. If the owner reads F153-FR-019 as excluding the diagnostician, the
  alternative is a wording amendment of F153-FR-019 (a spec amendment, by ruling).
- **XIX.** "Command output is terse by default" (L474) binds host skills; the proposer's prompt is
  feature 103's. The digest keeps F153-FR-016's caps; with `not ok` the "Failing assertions /
  tests:" section is no longer empty for `node --test` suites, so the notice grows by up to 40
  lines per failed command, inside the cap. **No conflict, given that the caps do not move.**
- **`not ok` is a closed vocabulary.** `MARKER_PREFIXES = ["FAILED ", "ERROR ", "E   "]`
  (`packages/verification/src/summary/failure-summary.ts:60`). Spec 153's L-5 (:808) records that
  the list "lists none of the `not ok` lines that `node --test` prints" and that "the prefixes are
  feature 105's closed vocabulary". A member is added by ruling only → **CQ-155-05** (the owner's
  answer to seed 2). Under `parity` the as-is notice was "A heading and '- npm test FAILED'" (spec
  153 :111), and F153-FR-016 is "none (delivery); parity: on (row 126: 80 and 40 under `parity`)"
  (:441): the digest itself is a delivery and needs no row; the new marker is a fix of a documented
  defect and needs one (XVIII L461: "Documented defects and accidental behaviours are preserved
  unless a register row fixes them.").

**Verdict: resolved by design for III and XIX; `needs owner ruling` on F153-FR-019's scope →
CQ-155-04; `needs amendment` of feature 105's vocabulary → CQ-155-05 (Answered, owner,
2026-12-06).** Anchor: III L194-196; XIX L474; F153-FR-003, -016, -017, -019, -050; F101-FR-017,
-020; `gate-feedback.ts:85-115`; `run-feature.ts:4066-4067, 4127, 7487-7491, 7550`;
`failure-summary.ts:60`; spec 153 :808, :111.

### (c) The digest-derived signature against the signature requirement and F101-FR-021 (behaviour 5)

- **Anchor correction.** The signature is defined by **F101-FR-019** (spec 101 :299), not F101-FR-029
  (:367, the approval record): "The signature of unmet criteria of a feedback MUST be the sorted
  list, without repeats, of the task ids in the as-is form found in the feedback, joined with commas
  as at the baseline. For feedback without a task id it MUST be the word `text:` and the hash of the
  feedback from which every verdict line was removed… The hash MUST come from the canonical hasher of
  feature 100 and MUST equal the baseline's on the same input." The synthesis, the prompt and the
  README cite F101-FR-029; stage 2 must cite F101-FR-019.
- **What the engine does today for a gate death.** The notice holds no task id, so
  `signatureOfTheRecord` falls back to every task of the phase and emits
  `recovery.unmet-report-fallback` with `fallback: "all-tasks"` (`run-feature.ts:8283-8300`; its
  comment: "the set falls back to EVERY task of the phase, the honest widening"). All 232 events of
  153 carry it (T8, OK). Two consequences follow from F101-FR-019 as written and this code: (i) the
  fallback is wider than F101-FR-019's own rule for feedback without a task id, which is the
  `text:` hash; whether that difference is a registered one is **unverified**; (ii) once the digest
  is in every notice, a `text:` hash would move whenever a tail line moves, so "once per new
  signature" would fire for reasons that are not the failure. The test-id signature is therefore
  the right source, and it must never be the digest's text hash.
- **Narrowing or widening?** A narrowing. The diagnostician's subject goes from "every task of the
  phase" to the tests that failed. III L197 ("Project configuration may narrow a run but never
  widen it") is about configuration; in its spirit a narrowed diagnostician prompt is admitted, and
  the engine's own comment says why it widened before ("a narrowed prompt that dropped a task
  nobody vouched for would be worse", :8281-8282): the failing tests are vouched for by the
  runtime's own check, not by the proposer's prose. **No conflict with III.**
- **The number of diagnostician calls.** F101-FR-021 (:312): "At most one call of the diagnostician
  is therefore made per signature and phase." Today a gate death gives at most one call per phase,
  because the signature never moves; with a moving signature each rejection whose failing set
  changed gives one more call. Each is a model call (F101-FR-020: "a critic-class call"). **This is
  the bound of behaviour 2, and the bound records it as follows**: (1) a declared cap of
  diagnostician calls per phase, with a finite default, announced at launch as a count and as a
  multiplier against the serial loop (today at most one per phase), as F127-FR-036 announces a cap
  at launch (spec 127 :394: "the cap MUST be announced at launch"); (2) the calls counted at role
  scope under F127-FR-024 (:335: "Budget evaluation MUST check the ceilings of §Q.3 at role and
  run scope"); (3) "narrows before anything pauses": the cap is reached before any budget is, and a
  call the cap refuses writes no hint and warns, as a failed call does (F101-FR-020: "a failure of
  it MUST only warn").
- **The proposer's hand in the signature (II, III).** Test titles are the proposer's text, and the
  proposer decides which tests fail. "No model output may change workflow state directly" (II L174):
  a renamed test that makes the signature new would trigger a model call. The cap above bounds what
  that can spend; the id is taken in the form the check runner printed it; and the residual (a
  rename that evades the stop of (a) is bounded only by the reject and red-gate limits) is recorded.
- **Two rules the new source must not disturb.** (i) The oscillation halt: F101-FR-017 makes the
  gate's feedback "a record of the oscillation window"; a moving signature could make
  `gate_oscillation` (exit 2, `stop-reasons.json` member 12) fire on gate deaths, which it cannot
  today. **MUST**: the test-id signature feeds the diagnostician's trigger only; the oscillation
  window keeps today's input for gate deaths, unless the owner rules otherwise. (ii) The model-tier
  bump: F100-FR-140 (annex E :88) "A failed verification gate and a MALFORMED reply MUST NOT count
  towards K": untouched.
- **Parity.** F101-FR-019 requires a hash that "MUST equal the baseline's on the same input". The
  new source is a switch, off under `parity`, with a register row (XVIII).

**Verdict: resolved by design, given the MUSTs; the definition changes by a versioned amendment of
F101-FR-019 → CQ-155-06 (Answered, owner, 2026-12-06).** If CQ-155-06 is refused, behaviour 5 is
not built, the all-tasks fallback stays, and behaviours 3 and 4 land without it. Anchor: II L174;
III L197; F101-FR-017, -019, -020, -021; F100-FR-140; F127-FR-024, -036;
`packages/core/src/gate/feedback.ts:163-167`; `run-feature.ts:8279-8300`.

### (d) Baseline, flaky and out-of-scope marking against II and the two rulings (behaviour 3)

- **II: the gate stays red.** F105-FR-005 (spec 105 :211): a failed gate "MUST be a rejection with
  the result code 10… the critic MUST NOT be called for that phase attempt, and the rejection MUST
  count toward the reject limit." Marking adds a line to the notice; it changes no result. F148-FR-003
  (spec 148 :182): "A condition MUST never replace the exit result." **No conflict.**
- **CQ-153-02 B and CQ-153-08 A.** CQ-153-02 B: "no; the gate executes every attempt" (spec 153
  :820); F153-FR-015 (:432): "the gate MUST execute on every phase attempt". CQ-153-08 A: "May the
  approval gate ever run a scoped selection? A: never." (:826). Marking without exclusion selects
  nothing: every declared command runs, every failure counts, the digest lists every failing test
  with its mark. **Inside both rulings.** The owner's seed 4 answer stands.
- **What F148-FR-016 already decides about `flaky`.** (:268) "A command that fails in a batch of
  more than one MUST be executed once more alone… Where the two differ, the result MUST carry
  `flaky` with both observed results." `flaky` is a member of the condition closed set of F148-FR-003
  (:182). So the fact exists; the notice does not show it (T20: a 153 critic rejection cited
  `flaky: [1,1]` against the proposer; re-read: `loop.parallel.mergeBaseline` `default: "off"`,
  `valueUnderParity: "off"`, `packages/config/src/schema/catalogue-data.ts:1138-1148`). Surfacing
  it is a **delivery of F148-FR-016 behind no new row**.
- **Baseline and out of scope are new facts, and each has a source the proposer does not
  control.** Baseline: a capture of the gate's failing set on the tree before the attempt, by the
  runtime (III L186-187: "run by the runtime, never by the proposer's own harness"); a baseline
  that was not captured prints "not captured", never "not baseline" (XI: "Unknown values are `null`,
  never invented"). Out of scope: a failing test whose path lies outside every write scope of the
  phase's tasks, read through the canonical model (IV) and never from the proposer's claim. Both are
  pure tables with rule ids (XIII L386-387).
- **Two interactions.** (i) The critic never sees a mark: the notice is the proposer's (F153-FR-019).
  A marked failure still spends the red-gate budget or the reject limit as F153-FR-020 and F105-FR-005
  rule. (ii) With behaviour 4, a baseline failure that is constant would freeze the signature; the
  signature of (c) is computed over the failing ids that are neither baseline nor, by ruling,
  flaky. That is a narrowing of what the stop listens to and is stated as a MUST below.

**Verdict: no conflict (resolved by design).** Anchor: II L162-164; F105-FR-005; F148-FR-003, -016;
F153-FR-015, -019, -020; CQ-153-02 B; CQ-153-08 A; `catalogue-data.ts:1138-1148`.

### (e) The slice check against IV, XV, II and the blocker findings (behaviour 6)

- **Where it refuses: at launch, binding; at task generation, advice only.** XV L405-407: "Invoking
  `specstride-run` is the consent to run: the skill derives and validates the launch contract and
  launches. `dry-run` is the way to withhold consent: it derives and validates, reports what would
  be launched, and stops." Validation is the launch check, so the check belongs to it: the launch
  happens only after validation promotes the contract (XIII: "only validation promotes a launch
  contract"). A check at task generation cannot be the binding one: tasks may change after they are
  generated, and XV L408-409 says "No comment, mode or setting bypasses a launch check". It may
  exist as advice, through the same table (IV: one model; XIII: one rule id per check).
- **The mechanism exists.** The Mixture of Loops skill (:159-161): "A non-delegable authority that
  is not `present` is an open `blocker` finding whose `source` is the prerequisite's own line, and
  it stops derivation at a draft". And (:192-193): "While any `blocker` finding is `open`, `--promote`
  exits 20, leaves (or sets) `draft`, and prints each blocker." Exit 20 is the existing code "The
  launch contract is invalid at start" (`packages/contracts/data/exit-codes.json`). A refusal
  before launch is no run, so it has no stop reason and adds no exit code (Additional Constraints
  L489, L494). The validation error maps onto an existing class of the closed set of ten
  (F107-FR-040, spec 107 :385): `open-blocker`, or `verification-commands` for the red-suite rule.
  **No new member is needed.**
- **II: a refusal before attempt 1 approves nothing.** It only withholds a launch. Its pass is not
  an approval fact and reaches no critic input (F153-FR-050: no critic input holds "a routing
  decision"). **No conflict.**
- **XIII and XIV: which of the three checks may be a blocker.** "a task that requires a red suite
  while the gate requires exit 0" reads task prose: that is judgment, and XIII L383 says "The
  model never writes a status". Deterministic form: a task that declares an expected failing
  command, or a verification declaration whose expected result is non-zero against a gate that
  requires 0, is a blocker by table; prose alone is a warning with its provenance, never a refusal.
  "A named artifact that does not exist" is a fact (the skill reads "existence from there rather
  than guessing a base", :158-159): a blocker. "An oracle the proposer may edit" needs a declaration
  of which file is the oracle (XIV: "Verification commands come only from an existing verification
  declaration or from commands literally declared in the plan or tasks"); with no declaration the
  check is recorded unchecked with its reason, never a blocker (XVII; XII L371-372: "A capability
  that needs something that cannot be verified is recorded as deferred or unverified with the
  missing prerequisite named."). The oracle computed at launch (behaviour 7) is declared data
  hashed into the contract, never a command the engine invents.
- **Who reads the refusal.** The consumer, in the validation output and the `--dry-run` printout,
  terse by default (XIX). The host skill does not resolve it (:197: "do not resolve a blocker to
  make the check pass"). The remedy is the amendment of the tasks, as for a malformed rule file
  (F152-FR-016: "a malformed file MUST refuse the launch and name the file"). No setting bypasses
  the check (XV).
- **Why a false refusal is the cost to watch.** The record's phase 4 needed 91 attempts because no
  such check existed (T10, OK). A check that refuses a satisfiable slice costs one human round
  trip before attempt 1, which is the price of every launch check and is why only the two
  deterministic checks refuse.

**Verdict: resolved by design.** The check was answered by the owner (seed 5); whether the three
finding ids belong to a closed set of their own is **unverified** → CQ-155-07. Anchor: II L162-164;
IV L206-209; XIII L383-387; XIV L394-397; XV L405-409; XVII L429-430; XII L371-372; F107-FR-040;
F152-FR-016; `exit-codes.json` code 20; the Mixture of Loops skill :156-161, :192-197.

### (f) The fixture exemption against XII and F152-FR-018 (behaviour 8)

- **What the rules say.** F152-FR-016 (spec 152 :248): each rule has "its effect (block, or exempt
  a named pattern)". F152-FR-018 (:255): "Project rule data MAY add rules that block; it MUST NOT
  remove, exempt or weaken a rule of the engine. A project rule that would MUST be refused at
  load." The code refuses a project exemption: "a project rule may only add a block; exempting is
  the engine's alone" (`packages/kernel/src/redactor/commit-gate-rules.ts:157-162`). So an
  **engine-owned** exemption is inside F152-FR-016 as written and breaks F152-FR-018 for no one: the
  no-weakening rule binds project data, and the engine is the owner of the engine set.
- **Is it a deviation under XII?** No sentence of XII is bent. XII asks that tests "use fake
  binaries, stub agents and recorded fixtures" (L357-358), which is what planted a credential shape
  in a fixture; it binds secrets ("Secrets are stored only as `env:`, `file:` or keychain
  references", L368-369), and a planted `sk-` shape in a test is not a stored secret. Governance
  (L514-516) reserves Complexity Tracking for a deviation from a principle. Recording an engine rule
  change as a deviation would say something false of the plan. **It is an amendment of engine rule
  data, not a deviation.**
- **What it costs, and the MUSTs it carries.** F152-FR-017 (:251): "The hash of the rule data in
  use MUST be pinned in the launch contract and fixed before work starts." So the exemption is a
  new version of the engine data (or a new rule row with `effect: exempt`), hashed into every
  contract that uses it. Under `parity` a block on a fixture is as-is behaviour, so it is an
  intended difference with a register row (XVIII). And it reopens one channel: a real credential
  echoed by the proposer's harness into a file under a test path would pass the commit gate.
  **MUSTs**: the exemption is by pattern (`cg-*` shapes under test) **and** by path (test and
  fixture paths as the plan and the canonical model know them); it never exempts a hit the scan
  matched as a registered secret; the residual risk is a tracked limitation in the plan, in the form
  of spec 153's L-1 and L-2.
- **If it is refused.** Seed 6's option B: rely on the proposer's `specstride scan` (F153-FR-027)
  and the corrective block of F152-FR-010. No event records a scan (T19, READER / ND), and the class
  stays at its measured share (4 of 4 blocks in 153 and 4 of 5 in 152 on test or fixture data: T4,
  OK). The owner's objective of the two false classes at zero on a live trial is then not met for
  this class, and the spec says so.

**Verdict: resolved by design (an engine rule-data change under F152-FR-016/-017 and a register
row under XVIII); not a deviation under XII.** The owner's answer (seed 6) chose the substance; the
recording form is put to the owner → **CQ-155-08**. Anchor: XII L357-358, L368-369; III L197;
F152-FR-010, -016, -017, -018; F153-FR-027; `commit-gate-rules.ts:154-162`.

### (g) Harness-capacity replies classified as transient against II's fail-safe (behaviour 8)

- **A quota line is not a verdict, so the fail-safe is deferred, not removed.** II L159-161: "A
  verdict is accepted only from a reply line carrying that nonce. Missing, duplicated, wrong-nonce
  or malformed verdicts fail safe: they count as rejected." The fail-safe speaks of verdicts. The
  tree classifies the reply before any verdict is looked for: "A quota line is not a verdict
  (feature 127, F127-FR-010…)" (`packages/cli/src/engine/critic-quota.ts:1-3`); on a quota window it
  "waits for the reset and calls the critic again, and never counts the line as a verdict" (:13-15).
  After `maxWaits: 3` (`run-feature.ts:7055`) the reply is returned as it came (:136) and is
  MALFORMED, counted, as before. A reply the classifier does not recognise as a quota window with
  sufficient confidence is MALFORMED as before. **No conflict with II, given those two MUSTs**
  (classification by the feature-127 classifier at its confidence threshold; the fail-safe after
  the wait ceiling).
- **XVI.** The wait is the pause of L421 ("A pause for quota is not a stop and spends no budget of
  any kind"), and the code says the same (:15-17: "the wait spends nothing, and the attempt's
  counters are not touched here"). The ceiling exists in the closed sets: the blocked reason
  `quota-wait-ceiling` → `paused_quota_ceiling`, exit 4 (annex E :157). No stop reason is added.
- **The tension: the re-call is not a new call in the records.** The critic strategy hands
  `callTheCriticThroughQuota(() => judgeOnce(request), …)` (`run-feature.ts:7048-7050`) with the
  same `request` (session id and prompt, :6894-6897); the helper says why: "a second call carries
  the same prompt, so the verdict stays bound to the nonce the critic was asked with"
  (`critic-quota.ts:122-125`). II L159: "a nonce generated per call"; L165-166: "It starts a fresh
  session every time"; annex E §E.1 L46-47: "Every `completion` call inside `judge` has a nonce of
  its own… and is a fresh session." Two calls under one nonce and one recorded session id do not
  meet the letter. On the dsh path each call starts a process of its own and "this harness gives no
  session id" (`run-feature.ts:6925-6926`), so the guarantee holds in fact; the record is what is
  wrong. II cannot be justified away (L515-516), so this is **resolved by design, with one MUST**:
  the re-call mints a new session id and a new nonce and carries the prompt rebuilt for that nonce.
  It costs nothing: the first call returned no verdict, so nothing is lost by a new binding.
- **Unproven by a live run.** The code is in the tree and was read for this check; no live run
  shows the wait (T27: READER; "unproven by a live run"). XII L357-358 requires the proof by a
  fake first; the live trial is Tier C's gate. Whether the diagnostician's call path has the same
  wait (F101-FR-020 says "exactly one call") is **unverified**.

**Verdict: resolved by design (two classification MUSTs, one nonce-and-session MUST).** No ruling is
needed on II; one is needed on parity: the wait is in the tree under a rule id
(`critic-quota-wait-154`, `run-feature.ts:7089`), and no register row for it was found by a search
of `docs/ecosystem/consolidation.md` and spec 154 for `critic-quota`, `quota line`, `quota-window`
and `critic quota` → **CQ-155-09**. Anchor: II L159-166; XVI L421; annex E §E.1 L46-47; §E.2 :157;
F127-FR-010; `critic-quota.ts:1-17, 122-150`; `run-feature.ts:6894-6897, 7048-7055, 7089`.

### (h) The critic panel against II and IX, by reference to the archived tension (d) (behaviour 9)

- **The record's finding.** "Every readable critic rejection was **true and detailed**" (the
  synthesis §1; ledger T6: OK for the finding, READER for the 13-of-19 count). The critic is not the
  bottleneck: 227 of 290 rejection files are red-gate notices (T2, OK).
- **The archived tension (d)** (`prompts/155-true-rejections/swarm-research/superseded/1-constitution.md`
  :117-127) asks: is a panel "one critic by composition under §E.1", what "fail safe: they count as
  rejected" means for a panel with one malformed member, whether a majority is inside II's fail-safe
  "when one member dissents", and it names IX ("No tools, by any route") and XIX ("K completions each
  take a grounding budget"). None of those questions is answered by this feature, because none
  needs to be.
- **As specified: no conflict.** The panel is off, turned on by no tier, and adds no stop reason,
  exit code or attempt kind. **If it were ever built**, three things bind before any design: II and
  IX are NON-NEGOTIABLE and admit no deviation; F100-FR-138 (annex E :79) says "Wave 1 MUST ship one
  critic; a critic ensemble and human approvals are not part of Wave 1", so a panel is an amendment
  of that requirement by the owner; and each member is a model call, so behaviour 2's bound applies
  (K = 3 disjoint families is a multiplier of 3 on the critic, opt-in, announced, capped by
  F127-FR-036).

**Verdict: no conflict (not built).** The spec states the panel as a non-goal with those three
conditions. Anchor: II L159-166; IX L299; XIX L472-473; F100-FR-138; the archived tension (d).

### (i) The quota bound against XV, XVI and F127 (behaviour 2)

- **XV L408-409**: "No comment, mode or setting bypasses a launch check, the terms gate or a
  budget." The multiplier bound is a budget once declared; nothing lifts it from inside a run.
- **A bound that is absent is no bound.** F127-FR-024 (spec 127 :335): "A ceiling of 0, absent or
  not finite MUST be off." So a multiplier that the consumer did not declare is unbounded. **MUST**:
  the bound has a finite default in the default layer of the precedence (Additional Constraints
  L491), which a consumer may raise by contract pin or flag and a project file may only lower (III
  L197; L491 "Project configuration narrows only").
- **The unit must be one the tree can count.** F127-FR-033 (:383): a hard ceiling is evaluated "on
  the sum of every live harness process". The tree records a cost in USD per critic and
  diagnostician call, and emits no token count per critic-class call (T26, OK). **MUST**: the bound
  is declared in calls (a count) and in cost (`budget.role.<role>.*`, as F127-FR-036 names
  `budget.role.critic.costUsd`), never in tokens of a call the engine cannot see (XI: "Unknown
  values are `null`, never invented").
- **Announced, counted, narrowing first.** Announced at launch as a count and a multiplier (the
  pattern of F127-FR-036: "the cap MUST be announced at launch"); evaluated at role and run scope
  (F127-FR-024); and the narrowing (opt-in levers off) happens before any pause. A pause spends
  nothing (XVI L421). At the ceiling F127-FR-024 applies as written: "MUST leave the run resumable",
  through the existing blocked reason `budget-cap` → `wall_budget`, exit 4 (annex E :156). **No new
  stop reason or exit code.**
- **Which levers of 155 add a model call.** One: the diagnostician on a moving signature
  (behaviour 5). The panel (9) would, and is off. The stop rule, the digest, the marks and the
  slice check are deterministic tables.

**Verdict: no conflict, given the three MUSTs.** Anchor: XV L408-409; XVI L421; XI L344; F127-FR-024,
-033, -036; Additional Constraints L491; annex E :156.

### (j) Every switch under `parity` against XVIII

- **The rule.** L459-460: "An intended difference is a row in the divergence register with the
  owner's ruling. It is never discovered as a test failure." L461: "Documented defects and accidental
  behaviours are preserved unless a register row fixes them." L462-464: the second suite runs "with
  the layer on and stub agents that never complete a unit of work; its output is identical apart from
  fields the register names".
- **Deliveries (no new row).** The digest itself: F153-FR-016 is "none (delivery); parity: on"
  (spec 153 :441); "the digest from attempt 1 everywhere" is that delivery on every gate death.
  The `flaky` line of the notice: F148-FR-016's fact, surfaced (T-d). These are what F153-FR-005
  calls a behaviour "that delivers a ported requirement" and "MUST be on under `parity`".
- **New switches (off under `parity`, one row each).** The `not ok` marker (a fix of the documented
  defect L-5, L461); the test-id signature; the frozen-signature stop; the baseline and out-of-scope
  marks; the slice check; the fixture exemption (engine rule data: a row because a block on a
  fixture is as-is behaviour); the diagnostician's reduced input (CQ-155-04 A); the new report rows;
  the critic quota wait (in the tree: CQ-155-09).
- **The second suite.** With stub agents that never complete a unit, every gate is red. If the stop
  rule were on there, a phase would end after K attempts, the attempt count would fall, a stop line
  and a trail would appear: the output would differ. So **every switch is off in both suites**, and
  the register names every new field for the day one is turned on: the notice's marker lines and
  marks, the fallback event's new `fallback` value or its absence, the stop reason line, the
  rejection trail's length, the phase outcome, the report rows. A feedback file is a compared
  artifact (L454-455: "compares normalized artifacts, events, verdicts, exit codes and output
  lines"), so the `not ok` lines count.
- **One switch is not one of 155's and must be confirmed.** The critic quota wait changes what a
  quota-line reply does under `parity` (as-is: MALFORMED, rejected). If it is on under `parity`
  without a row, that is a difference "discovered as a test failure" in waiting.

**Verdict: resolved by design, given the blocker of (k).** Anchor: XVIII L453-464; F153-FR-005,
-016; F148-FR-016; spec 153 :808.

### (k) The closed sets

| Closed set | What 155 does | Existing member it maps to, or the amendment | Row |
|---|---|---|---|
| Stop reasons (annex E §E.3; `stop-reasons.json`) | The frozen-signature stop's cause | No existing member names it; `max_rejects` is the fallback by precedent (CQ-153-05 A). Amendment: a new member, exit 2 | CQ-155-02 |
| Blocked reasons (annex E §E.2) | How the run ends when no admissible phase remains | No existing row fits (`declared-block` is the proposer's declaration). Amendment: a new reason, or a ruled mapping | CQ-155-03 |
| Outcomes of a phase (`phase.ended`) | The frozen phase's outcome | An existing member: `blocked` (or `halted`); "Read as `halted`" for an unknown value (`closed-sets.json` :3940-3951). No member added if the owner accepts the mapping | CQ-155-03 |
| Exit codes (§E.4; pipeline 20 to 24) | The stop's exit; the slice refusal | Existing: engine 2 ("Rejects exceeded (`max_rejects`)…", `exit-codes.json`); promotion with an open blocker 20 | none |
| Marker prefixes of F105 | `not ok` | Amendment: a new member of `MARKER_PREFIXES` | CQ-155-05 |
| Signature of unmet criteria (F101-FR-019) | Failing test ids for a gate death | Amendment of the definition, versioned | CQ-155-06 |
| Kinds of a phase attempt (§E.1) | None | Unchanged: `plain`, `diagnosed`, `accelerated`, `bumped` (`critic-strategy.ts:39`); more attempts are `diagnosed` or `accelerated`, both existing | none |
| Kinds of a rejection (`limits.ts:117-122`) | None | Unchanged: the stop's attempts are `gate-failed` | none |
| Check conditions (F148-FR-003) | None | Unchanged: `flaky` reused; baseline and out of scope are notice fields, not conditions | none |
| Error classes of validation (F107-FR-040) | The slice refusal | Existing: `open-blocker`, `verification-commands` | none |
| The notice's fields | baseline, flaky, out of scope | Not found to be a closed set: the frame of F105-FR-006 (spec 105 :218) fixes the heading, the section and the closing sentence. New output fields, named in the register | none (T-j) |
| `endCause` of an attempt (§X.6 row 272) | None | The attempt that trips the stop ends `verification-failed`, as any red gate | none |

- **The blocker.** The divergence register `docs/ecosystem/consolidation.md` ends at "DV-120"
  (:1019) and records under Drift (:1048): "`register-map.json` runs to DV-122 and the register to
  DV-120, so the owner reconciles before assigning ids". `specs/141-parity-oracle/contracts/register-map.json`
  holds DV-120, DV-121 and DV-122 (counted). `specs/154-concurrency-and-parallelism/analyze-report.md`
  (:104-106) records "the `Drift` line of `docs/ecosystem/consolidation.md` §6.9 (register-map.json
  to DV-122, register to DV-120), for the owner to reconcile before assigning ids". **No row of spec
  155 takes an id until the owner reconciles it.** The second drift is the 16th stop reason of
  (a).

**Verdict: `needs amendment` for four sets (CQ-155-02, -03, -05, -06); the rest maps onto existing
members; a blocker to clear before any row is assigned.**

### (l) The measurement against V, XI, XIII, XV, XIX and F154-FR-016 (behaviour 1)

- **F154-FR-016 (spec 154 :266): "The report MUST read every run file of the feature that the
  engine wrote, in time order." A defect of the reader, not a limit of the requirement.** From the
  code: the reader does merge every file it selects in time order (`mergedInTime`,
  `packages/cli/src/inspect/report.ts:80-87`) and the rows do not depend on the run
  (`packages/core/src/report/rows.ts:494-495`: "the rows never depend on it"). What limits it is the
  selection: `engineEventFilesOf` (`packages/cli/src/inspect/select.ts:153-161`) admits a run file
  only when `features/<feature>/runs/<id>` exists for it, or when the feature is the only one in
  the control plane. In the workspace of 153, 34 run files hold events and 7 are linked under the
  feature; those 7 hold exactly 35 `attempt.started` records (counted for this check), which is the
  report's figure against 336 for the feature (T16, OK). So the reader reads every run file **it
  can attribute to the feature**, and 27 cannot be attributed by that rule. The requirement is
  right as written; the defect is in attribution. Whether the fix is the reader's (attribute by a
  durable record of the run, as R1's script does by the run's snapshot and its phase count) or the
  writer's (link every run to its feature) is for stage 2; the reader must never guess (XI).
- **V.** The report is an observer: a run file it cannot attribute or read is named and skipped,
  and the report still answers (L217-219: "must never stall or fail a run"). The stop rule and the
  bound never read a report row: "Telemetry describes a run; it is never the workflow's event bus"
  (L220-221; F153-FR-006).
- **XI.** The shares the record cannot give are printed as not derivable: the baseline, flaky and
  out-of-scope shares of the 219 bare notices (E16: OPEN / ND), and the digest's effect (E16). A
  figure from a final segment is never shown as a feature total (the verifier's correction 2).
- **XIII.** The five source classes are a pure table with a rule id (R1's pairing rule is one
  already); a class the table cannot assign is "unclassified", never guessed.
- **XV and XIX.** The report is a read verb that launches nothing and writes no file (F154-FR-017,
  spec 154 :268: "MUST print no forecast and MUST write no file"). The 21.8 % after a hint is a
  share, not a speed-up (T13), and the rows say so.
- **The tiers and their gates.** Tier A's gate is "the stages having run" plus the closed-set row;
  Tier B's is a live trial read by the owner (CQ-154-15 A's pattern, spec 154 :578); Tier C's is the
  owner's ruling and a trial. A gate adds no mechanism: it reads a measurement and a register row.
  Against the principles: a trial on a live feature is a consented run (XV); its numbers are
  facts with provenance (XIII); it forecasts nothing (F154-FR-017).

**Verdict: no conflict; one defect of the reader's attribution to fix inside this feature (seed 8,
answered).** Anchor: V L217-221; XI L344; XIII L386-387; XV L405-407; XIX L474; F154-FR-016, -017;
F153-FR-006; `report.ts:80-87`; `select.ts:153-161, 184-213`; `rows.ts:494-497`.

## Profiles

What `parity` must keep as-is, and the register row that turns each behaviour on (XVIII).

| Behaviour | `parity` keeps | Turned on by |
|---|---|---|
| 1 measurement (report reads the whole feature) | The report's rows under `parity` as F154-FR-012 rules them; the reader fix changes only runs the old rule could not attribute | none for the fix (a delivery of F154-FR-016); a row naming each new report row (by source, frozen-signature runs, notice size, digest presence) |
| 2 quota bound | No bound where none is declared today; a default bound is a new behaviour | A row for the default and the launch line; the ceilings are F127's own |
| 3 digest from attempt 1 | On, as delivered (spec 153 :441, row 126) | none: delivery of F153-FR-016 |
| 3 `not ok` marker | The three as-is prefixes; the notice without `not ok` lines | A new row (CQ-155-05) |
| 3 `flaky` in the notice | The condition as F148-FR-016 sets it | none: delivery of F148-FR-016, surfaced |
| 3 baseline and out-of-scope marks | No mark; no baseline capture | A new row |
| 4 frozen-signature stop | No stop: a phase loops to its limits as today | A new row plus CQ-155-02 and CQ-155-03 |
| 5 moving signature | The all-tasks fallback and its event | A new row plus CQ-155-06 |
| 6 slice check | No finding of the three kinds at validation | A new row |
| 7 repairs (oracle at launch; grounding of named docs) | As today | A new row each; the oracle is declared data |
| 8 fixture exemption | The block on a fixture | A new row (engine rule data, hashed per F152-FR-017) |
| 8 capacity classifier and the re-call | A quota line is MALFORMED and rejected, as at the baseline | The row this check could not find (CQ-155-09) |
| 9 panel | Nothing | No row: not built |

## The red team's channels

The 27 channels of R29v as the 154 grounding lists them, with what a serial feature does to each.
"Re-opened" names how a stop rule or a notice could carry a leak channel.

| Channel | Rule | Spec 155 |
|---|---|---|
| V-01 integrity kinds tell the critic a group ran | PU-83 | unchanged |
| V-02 worker path travels into the merged tree | PU-82 | unchanged |
| V-03 a group kept with no merge check | PU-79 | unchanged |
| V-04 concurrent verification depends on interleaving | PU-101 | unchanged (serial) |
| V-05 runtime git runs worker-chosen code | PU-81 | unchanged |
| V-06 worker git dir in the control plane | O-4 (PU-23) | unchanged |
| V-07 symlinks in the base | PU-84 | unchanged |
| V-08 caches, config home, ports, tmp outside trees | PU-85, PU-97 | unchanged |
| V-09 write into a sibling's tree | PU-96, O-3 | unchanged |
| V-10 composition admits unaudited content | PU-80 | unchanged |
| V-11 ticks, a third write | PU-94, O-2 | unchanged: a stopped phase writes no tick |
| V-12 workers outlive the engine | PU-90 | unchanged |
| V-13 PU-63 holds the critic back | PU-91 | unchanged |
| V-14 a job of an earlier yield voids groups | PU-92 | unchanged |
| V-15 group size against the time cap | PU-86 | unchanged |
| V-16 cycle accounting against the pause rule | PU-87 | re-opened: the quota re-call and the narrowing of the bound must spend no count and no budget (XVI); the frozen-signature streak must be durable and restart only by rule |
| V-17 N workers cross a hard cap unseen | PU-88 | re-opened in its quota half: the multiplier bound must be counted in a unit the tree records |
| V-18 harness errors in workers pass the breaker | PU-89 | unchanged |
| V-19 stop in the middle of a group | PU-93, PU-95 | re-opened: a new stop lands between attempts; its records are durable, its last attempt follows F101-FR-014's archive rule by ruling, and no supervisor relaunches it |
| V-20 off is not quite absent | PU-98 | re-opened: every switch off in both suites, and the quota wait's state under `parity` confirmed (CQ-155-09) |
| V-21 the proposer is a channel | PU-103 | re-opened: the notice now carries test titles the proposer wrote and paths it chose; closed by the one ingress, the engine-labelled frame and the caps (F153-FR-003, -017); the diagnostician gets ids only (CQ-155-04 A) |
| V-22 task made serial: order undefined | PU-102 | unchanged |
| V-23 mtimes cluster at application | O-7 | unchanged |
| V-24 PU-56 says more than the architecture allows | PU-98 | unchanged |
| V-25 case-insensitive file systems | PU-99 | unchanged |
| V-26 objects borrowed through alternates vanish | PU-100 | unchanged |
| V-27 arithmetic and experiment design | O-8, PU-104 | re-opened: behaviour 1 attributes runs to features by a stated rule and never by hash alone; a share is never printed as a speed-up |

## Constraints carried into stage 2

Each MUST is stated because of the principle it cites.

1. The frozen-signature stop approves nothing: the phase ends not approved, no approval record is
   written, the attempts stay rejections of kind `gate-failed`, and the comparison is made by the
   engine over durable records, never over events (II, I; F101-FR-029, F153-FR-006; T-a).
2. The stop compares the canonical failing-test-id list and the exit codes of consecutive gate
   digests, never the raw bytes of the notice, and never the digest's text hash (I, II; T-a, T-c).
3. K is configuration with a finite default of 3; a project file may lower it and never raise it;
   the streak is derived from durable records, survives a resume and a relaunch, and is set aside
   only by a reset of the ledger; attempt ordinals never restart (III, XVI; F153-FR-009, -021).
4. A run with an unapproved phase never ends `finished`; when no admissible phase remains it ends
   `blocked-on-human` with a stop reason by ruling (CQ-155-02, CQ-155-03), non-transient and
   never relaunched by a supervisor; no exit code is added (VIII, XVI; annex E §E.2; Additional
   Constraints; T-a).
5. A phase that depends on a frozen phase is skipped with its reason and never worked as if its
   prerequisite were met; the dependency is read through the canonical model (XVII, IV; T-a).
6. The stop's cause is recorded as a versioned member of §E.3 and, if the run ends blocked, of
   §E.2; the phase outcome is an existing member; the drift of the 16th stop reason is reconciled
   before a member is numbered (Additional Constraints; T-a, T-k).
7. Test output, test titles and paths enter the notice only through the one ingress, redacted with
   fail-closed drop, capped at 40 marker lines and the 80 and 40 tail lines, and framed as
   engine-labelled data (III, XII; F153-FR-003, -016, -017; T-b).
8. The notice reaches the proposer of the next attempt only. The diagnostician, a critic-class
   call, receives the digest reduced to failing test ids and exit codes and no stream text, unless
   the owner amends F153-FR-019 otherwise (II, III; F153-FR-019, -050; CQ-155-04; T-b).
9. `not ok` is added to the marker prefixes by a versioned ruling and a register row; under
   `parity` the marker set is the as-is one (XVIII; F153-FR-004; CQ-155-05; T-b).
10. The signature of a gate death is the sorted list, without repeats, of the digest's failing test
    ids in the form the runner printed them; with no digest, today's all-tasks fallback and its
    event stand; the change is a versioned amendment of F101-FR-019 behind a switch that is off
    under `parity` (III, XVIII; CQ-155-06; T-c).
11. Diagnostician calls are capped per phase by a declared count with a finite default, announced
    at launch as a count and a multiplier against the serial loop, counted at role scope, and
    narrowed before anything pauses; a call the cap refuses writes no hint and only warns (XV,
    XVI; F101-FR-020, -021; F127-FR-024, -036; T-c, T-i).
12. The test-id signature feeds the diagnostician's trigger only; the oscillation window keeps
    today's input for gate deaths, and the model-tier bump's K is untouched, unless the owner
    rules otherwise (II; F101-FR-017; F100-FR-140; T-c).
13. Baseline, flaky and out-of-scope are marks in the notice, never selections: the gate executes
    its full declared set, every failure counts toward its budget, and no mark replaces an exit
    result (II; F105-FR-005; F148-FR-003; F153-FR-015; CQ-153-02 B; CQ-153-08 A; T-d).
14. A baseline is captured by the runtime on the tree before the attempt; a baseline not captured
    prints "not captured", an out-of-scope mark is computed from write scopes read through the
    canonical model, and both are pure tables with rule ids (III, IV, XI, XIII; T-d).
15. The slice check is a launch check of the launch contract: binding at validation, before any
    model call, advice only at task generation; it approves nothing, no comment, mode or setting
    bypasses it, its refusal is the existing blocker finding and exit 20, and its pass reaches no
    critic input (II, XIII, XV; Additional Constraints; T-e).
16. Of its three checks, only the two deterministic ones refuse (a declared expected result
    against a gate that requires 0; a named artifact that does not exist); a finding read from
    prose is a warning with provenance; an oracle with no declaration is unchecked with its reason,
    never a blocker (XIII, XIV, XVII; T-e).
17. The exemption of the `cg-*` shapes is engine rule data under F152-FR-016: by pattern and by
    test or fixture path, never for a registered secret, versioned and hashed into the launch
    contract by F152-FR-017, with a register row and a tracked residual risk. It is not recorded
    as a deviation, because no principle is deviated from; if it is refused, the spec relies on
    `specstride scan` and the corrective block and says the class is not at zero (XII, III, XVIII;
    CQ-155-08; T-f).
18. A capacity reply is classified by the feature-127 classifier at its confidence threshold
    before any verdict is looked for; an unrecognised reply and a reply after the wait ceiling are
    MALFORMED and count as rejected; the wait is a pause that spends nothing (II, XVI; F127-FR-010;
    T-g).
19. Every re-call of the critic after a quota wait mints a new session id and a new nonce and
    carries the prompt rebuilt for that nonce (II; annex E §E.1; T-g).
20. The quota bound has a finite default in the default layer, is declared in calls and in cost
    (never in tokens the engine does not record), is announced at launch, is evaluated at role and
    run scope, narrows before anything pauses, and ends resumable through the existing `budget-cap`
    path; a project file may only lower it (XV, XVI, XI, III; F127-FR-024, -033, -036; T-i).
21. The panel is not built and is turned on by no tier; the spec states that building it needs an
    amendment of F100-FR-138, a design that meets II and IX without deviation, and the bound of
    behaviour 2 (II, IX, XIX; T-h).
22. Every switch is off under `parity` in both suites; every new output field is named in the
    register before any switch is turned on; the deliveries (the digest, the `flaky` line) stay on;
    no row takes an id until the DV-120 and DV-122 drift is reconciled (XVIII; T-j, T-k).
23. The report attributes a run file to a feature by a durable record, never by guess or by hash
    alone; a file it cannot attribute is named and skipped; a share the record cannot give prints
    "not derivable"; a segment figure is never a feature total; the report prints no forecast and
    writes no file (V, XI, XIII, XV, XIX; F154-FR-016, -017; T-l).
24. Every new record and field has a schema; every decision is a pure table with a rule id, in core,
    with the CLI as wiring (VI, XIII).
25. The tiers and their gates go in as the owner's decision: A now (1 measure, 2 the bound, 3 the
    digest, 4 the stop), B next (5, 7, 6; a live trial read by the owner), C by ruling (8, 9). A
    gate is a measurement read and a register row with the owner's ruling; it adds no exit code, no
    stop reason and no run state. Each gate was checked above: a trial is a consented run whose
    numbers carry provenance and forecast nothing (XV, XIII; F154-FR-017; T-l).

## Ruling requests raised

"Answered (owner, 2026-12-06)" means the owner's recommendation-answer of the seed stands as the
ruling; the row exists because a closed vocabulary or a requirement changes only by a recorded
ruling.

| # | Question | Proposed wording or recommendation | Anchor | Status |
|---|---|---|---|---|
| CQ-155-01 | Is v3.0.3 the engine baseline? | Not raised: the dsh copy is the newest engine copy; the hermes steps after it touch only its Host Annex H | "Constitution checked" | Answered (stage 1) |
| CQ-155-02 | The cause of the frozen-signature stop (seed 1) | A new member of annex E §E.3: literal by the owner (proposed `frozen_signature`), written by the engine, engine exit 2, transient No, `retryable` false; meaning: K consecutive gate digests of one phase with the same failing test ids, the phase ended not approved. No new exit code. Versioned with §E.3 and `stop-reasons.json`. If refused: the cause maps onto `max_rejects` with the cause in the terminal record, as CQ-153-05 A | VIII; XVI; Additional Constraints L489; T-a | Answered (owner, 2026-12-06): a new member, no new exit code |
| CQ-155-03 | How the run ends when a frozen phase leaves no admissible phase | A new blocked reason of annex E §E.2 (proposed `frozen-signature`) → the stop reason of CQ-155-02, engine exit 2, `retryable` No; the phase outcome is the existing `blocked`. If refused: map onto an existing blocked reason by ruling, and say which | VIII; annex E §E.2 L109-110, L149; `closed-sets.json` :3940-3951; T-a, T-k | Open (owner) |
| CQ-155-04 | Does F153-FR-019's "critic-class input" include the diagnostician, which receives the red-gate notice in full today? | A: the diagnostician receives the digest reduced to failing test ids and exit codes; both requirements stand as written. B: amend F153-FR-019 to exclude the diagnostician by name (a wording amendment of a spec, by ruling). Recommend A | II; III; F101-FR-017, -020; F153-FR-019, -050; `run-feature.ts:4127`; T-b | Open (owner) |
| CQ-155-05 | `not ok` as a marker prefix (seed 2) | Add `not ok ` to `MARKER_PREFIXES` as a versioned member of feature 105's vocabulary, behind a switch that is off under `parity`, with a register row (a fix of the tracked limitation L-5). If refused: the section stays empty for `node --test` suites and the tail alone carries the lines | XVIII; F153-FR-016; spec 153 :808; T-b | Answered (owner, 2026-12-06) |
| CQ-155-06 | The signature source for a gate death (seed 3) | Amend F101-FR-019 by a versioned row: "Where the feedback is the notice of a failed verification gate and its digest holds failing test ids, the signature MUST be the sorted list, without repeats, of those ids in the form the check runner printed them. Where the digest holds none, the set falls back to every task of the phase and the event says so." Off under `parity`. If refused: behaviour 5 is not built | III; II; XVIII; F101-FR-019, -021; T-c | Answered (owner, 2026-12-06) |
| CQ-155-07 | The slice check and the status of its finding ids (seed 5) | The check at launch through the contract's blocker findings, exit 20, the error class `open-blocker` or `verification-commands`; three finding ids (proposed `slice-requires-red-suite`, `slice-artifact-missing`, `slice-oracle-editable`). Whether finding ids are a closed set of feature 107 is unverified; if they are, the three are added by this ruling | IV; XIII; XIV; XV; F107-FR-040; T-e | Answered (owner, 2026-12-06) for the check; the ids: Open (owner) |
| CQ-155-08 | The recording form of the fixture exemption (seed 6) | An engine rule-data change under F152-FR-016 and -017 with a register row and a tracked residual risk, and **not** a deviation under XII: no sentence of XII is deviated from, and Governance reserves Complexity Tracking for a deviation. The owner confirms the form | XII; III; XVIII; Governance; F152-FR-016 to -018; T-f | Answered (owner, 2026-12-06) on the substance; the form: Open (owner) |
| CQ-155-09 | The register row of the critic quota wait, in the tree | A register row with the owner's ruling for the wait (`callTheCriticThroughQuota`, rule id `critic-quota-wait-154`), or a switch that is off under `parity`; none was found. With it, the re-call's new nonce and session of constraint 19 | II; XVIII; XVI; T-g, T-j | Open (owner) |

**Blockers recorded, not rulings**: (1) the register-id drift DV-122 against DV-120 (T-k); (2) the
16th stop reason in the data against the 15 of the annex (T-a); (3) whether the engine's all-tasks
fallback is a registered difference from F101-FR-019's `text:` hash (T-c): unverified.

## Constitution amendments proposed

**None is required.** Every tension resolves by design, by an owner ruling on a closed set or on
the scope of a requirement, or by an amendment of another spec (annex E §E.2 and §E.3, F101-FR-019,
feature 105's marker vocabulary, F153-FR-019 if CQ-155-04 is answered B). No principle is bent to
pass the stop rule or the exemption: the stop is what VIII asks, and the exemption is engine data
that XII does not forbid. No version bump of the constitution follows from spec 155; the
versioning rule of Governance (L519-520: "MAJOR for removing or redefining a principle; MINOR for
adding a principle or section; PATCH for wording and citations") is not reached.
