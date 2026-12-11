# Feature Specification: True rejections

**Feature Branch**: `155-true-rejections` (a label: Spec Kit creates no branch in this repository; the directory is `specs/155-true-rejections`)

**Created**: 2026-12-06

**Status**: Specified (stage 3, 2026-12-06). The constitution is not amended (stage 1). Ten ruling seeds answered by recommendation, 12 Clarifications rows closed by the owner, 9 open (see Clarifications). The checklist pass and the anchor validation are done (`checklists/requirements.md`).

**Input**: User description (the owner's request of 2026-12-06, verbatim): "quiero redireccionar los prompts y los research en base a lo que ya has analizado a garantizar que los 'que los falsos rechazos bajen' esto si es lo que va a acelerar el loop y eso es lo que yo si necesito, necesito aceleracion pense que con swarm podria acelerarse el research muestra que no, quiero que esto se acelere al máximo"

**Sources**:
- `prompts/155-true-rejections/feature-input.md`: the premise as the record settled it, the nine behaviours and their tiers, the measurements of its Background (rows T1–T27, M1–M7), what exists today (L0–L10), the 25 constraints, the ruling requests.
- Its ledger `grounding-ledger.md`: rows T, E, M, K, Q, C, D, G. Every number below is one of its rows.
- `prompts/155-true-rejections/research-synthesis.md`: the ten ruling seeds, the ledger T and E, the limits of the evidence.
- `specs/155-true-rejections/constitution-grounding.md`: constitution v3.0.3, tensions (a) to (l), 25 constraints carried into this stage, CQ-155-02 to -09, the red team's channels.
- Specs 100 (annex E, annex X), 101, 103, 105, 107, 110, 115, 117, 127, 141, 148, 152, 153, 154.
- The Mixture of Loops skill, read-only (the blocker finding and exit 20).

Code read on `main` @ `2cf13d15` (paths in Assumptions only).

**Platform**: Linux and macOS are both first-class; Windows and WSL are recorded as unvalidated (feature 100, Decision 12; F100-FR-025).

## What this feature is

Every rejection the loop hands back must be **true and actionable**. The record of two finished runs says the critic's false rejections are a small share; the mass is true rejections that the engine made unactionable (219 of 227 red-gate notices of feature 153 are 7 lines that name no test, T2), and task slices that could not pass (phase 4: 92 consecutive identical rejections, M1). The shape, in one line: **name the failure, stop digging when the failure does not move, and refuse slices that cannot pass, before the first attempt.**

The loop's job is to ask once instead of iterating ninety times.

| In scope | Behaviour | Story | Tier |
|---|---|---|---|
| The rejections measured by source and by actionability; the report reads the whole feature | 1 | P1 | A, now |
| The quota bound on every lever that adds a model call | 2 | P2 | A |
| The failure named from attempt 1: the digest, the `not ok` marker, the marks | 3 | P3 | A |
| The frozen-signature stop | 4 | P4 | A |
| A signature that can move (the diagnostician's trigger) | 5 | P5 | B, behind a live trial read by the owner |
| Feedback that repairs: the handoff, the grounding, the oracle | 7 | P6 | B |
| The slice that cannot pass, refused before attempt 1 | 6 | P7 | B |
| The two false-rejection classes closed: the fixture exemption, the capacity reply | 8 | P8 | C, by ruling |
| The critic panel, optional and off | 9 | P9 | C, by ruling |

### Out of scope

| Out of scope | Why (one line) | Seam this spec leaves |
|---|---|---|
| The swarm | Refuted by measurement: a wave caps the window at about 1.75× to 1.8× under stated assumptions, the measured parallelizable ceiling is 1.10 to 1.25, and 0 of 28 groups landed; the owner accepted the result | None needed; 154 owns parallelism |
| N candidates for one unit | At 29 approvals per 319 attempts most candidate work is set aside, and the record does not show the critic as the bottleneck (T2) | The quota bound of P2 is the form any such lever would take |
| A2A or any agent-to-agent protocol | The critic holds no tools, and no model output changes workflow state (II, IX) | None |
| Scoped selection at the gate | Refused: CQ-153-08 A | The baseline and out-of-scope marks of P3 give the measurement a scoping proposal would need (M3), and nothing more |
| Reuse of an earlier result at the gate | Refused: CQ-153-02 B | None |
| A model that classifies a rejection as false | II, the engine disposes; no vendor documents a machine that adjudicates its own false positives without a human (E13) | The source classes of P1 are a pure table with a rule id, where a deterministic classifier of notices (never of verdicts) would live |
| A critic retry or re-ask | IX's fail-safe stands: MALFORMED counts as rejected; the call is "exactly one invocation, no retry" (C26) | The quota-line wait that is in the tree, to be proven by a trial (T27, CQ-155-09) |
| An "invalid" finding state for the critic's verdicts | The diagnostician's outcome "MUST be ignored by the loop" (F101-FR-020); widening it is a governance change | The diagnostician's hint is the nearest seat |
| Speed-up forecasts of any kind | No requirement may promise a saving (F154-FR-008) | A count under a stated rule, a share, a ceiling under stated assumptions, a cost multiplier |

## Rationale

Every figure is from the two finished runs of the engine on its own repository, read from their records by script, and is a ledger row.

- **The premise, as the record settled it.** False rejections by the critic are a small share. Of 319 unique attempts of 153, 227 (71.2 %) died at the verification gate before any critic call, 58 (18.2 %) were REJECTED, 1 (0.3 %) was MALFORMED, 4 (1.3 %) were approved and then blocked by the commit gate, and 29 (9.1 %) were approved and committed (152: 24, 20, 0, 5, 7 of 73). Approvals per attempt that reached the critic: 29 of 92 (31.5 %) and 7 of 32 (21.9 %) (T1, T3).
- **The 219 bare notices.** Of 153's 290 rejection files, 227 (78.3 %) are red-gate notices; 219 are under 400 bytes whose whole body is "- npm test FAILED" (7 lines, mean 282 bytes; 26 distinct texts, the top two repeated 92 and 69 times). The digest exists and reached 8 of the 227 (T2, T17, M7).
- **The false classes, each a lower bound.** The commit-gate scanner on test or fixture data: 4 of 4 blocks in 153 and 4 of 5 in 152 (1.3 % and 6.8 % of rejections, T4). One harness-capacity reply scored MALFORMED and counted as a rejection (0.3 %, T5). Every readable critic rejection was true and detailed (T6).
- **Unactionable by construction.** Every one of the 232 fallback events of 153 and of the 34 of 152 carries `all-tasks`, so the diagnostician fires once per phase on gate deaths; phase 12 logged 7 stale diagnoses on one signature (T8).
- **The hard phases.** Phase 4 ran 92 consecutive byte-identical rejections over 32.9 h and ended by a human amendment; phase 12 ran 44.6 h on one 7-line notice; phase 11 (33.1 h) was a test-oracle problem; phase 23 (50.3 h) depended on register rows and a front-door that did not exist. The four sum to 161.0 h of the 235.0 h window (68.5 %) (T9–T12, M2).
- **Stage 2's measurement for the stop rule.** Under the rule "the phase ends at the attempt on which the K-th consecutive identical rejected notice is recorded", at K = 3 feature 153 would have spent 117 attempts against 319, over 8 phases; phase 4 spends 3 against 93 and phase 12 spends 3 against 71; feature 152 spends 59 against 73. A count under the stated rule, never a saving (M1, M1a).
- **The hint's share.** The attempt right after a hint approved 19 of 87 (21.8 %) against 9.1 % overall in 153; 152: 4 of 43 against 9.6 %. A share comparison, not a speed-up (T13).
- **The critic's rejections.** Of 153's 58, 22 cite a file path and all 58 a task id; 11 phases were approved on the attempt right after one (M4).
- **Cost.** No usage record of any kind exists in either workspace, so tokens and cost per call are not derivable; the multipliers are counts: per attempt 1 proposer pass, at most 1 critic completion, and on a rejected attempt at most 1 diagnostician call (87 over 319 attempts in 153) (T14, T15, M5).
- **Feedback quality, not attempt count, moves repair** (E7, Olausson et al.): "self-repair is bottlenecked by the model's ability to provide feedback on its own code". The one external result that matches the record.
- **On judges.** Critics asked to enumerate problems produce spurious findings, a tradeoff against comprehensiveness (E1); in the wild 56.3 % of critique comments were rejected, mostly false positives (E2). The measured lever against false findings is aggregation across independent judges with an explicit threshold (E3, E4): a cost lever, off here (P9).
- **Ambiguity should be resolved before the loop** (E10); phase 4's amendment of 2026-11-15 is a hand-made clarify answer that arrived 92 attempts late (T10).

Limits of the evidence:
- Two runs, one host, a dsh proposer; the critic's reasoning was reconstructed from the feedback files (T6).
- Which tests failed inside each of the 219 bare notices is recorded nowhere: their out-of-scope, baseline and flaky shares are **not derivable** (M3a, E16). The 8 digest-bearing notices are a sample of 8.
- The digest's effect on the next attempt is unmeasured, and so is the bound on digests: the 8 give one consecutive pair, not identical (M1, E16).
- The frozen-run counts rest on the bare notice; phase 12's longest consecutive run is 50, not 69 (M1, G1).
- No token or cost figure exists; every cost statement here is a count or a multiplier (M5).
- AutoReview and Cursor Bugbot false-positive rates remain UNVERIFIED (E15); vendor pages are vendor claims (E13).

## Where the spec already requires it

These behaviours are demanded by an existing requirement that the engine path does not deliver. They are written as "deliver", add no new behaviour, and stay on under `parity`.

| Existing requirement | Today (anchor) | Here | Its own switch |
|---|---|---|---|
| F153-FR-016, the digest in every red-gate notice | Built; reached 8 of 227 notices, because the run built its own feature mid-run (T17, M3) | F155-FR-026 | none (delivery); on under `parity` (spec 153 :441, row 126) |
| F148-FR-016, the `flaky` condition stated | Set by the check runner; the notice does not surface it; a 153 critic rejection cited `flaky: [1,1]` against the proposer (T20) | F155-FR-031 | none (delivery) |
| F154-FR-016, the report reads every run file of the feature | The reader admits a run file only when the feature links it: 7 of 34 run files, holding 35 of 336 attempts (T16, C20, C21) | F155-FR-013 | none (delivery of the reader) |
| F153-FR-003, -017, the one ingress with fail-closed drop | Delivered for the tail; the new marker lines and marks take the same port | F155-FR-029 | none (delivery) |

Everything else in this spec is a new behaviour behind its own switch.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The loop measures its rejections (Priority: P1, tier A)

After a run, the owner runs the report and sees, for the whole feature and per phase, where each attempt ended (five source classes), how large each notice was and whether it carried a digest, where a signature froze and for how many attempts, and what share of the gate failures were out of the phase's scope, pre-existing on the base tree, or flaky, or "not derivable" where the record cannot say.

**Why this priority**: every figure that justified this feature was taken by scripts outside the product, because the report reads the final engine-start segment only (35 of 336 attempts, T16). No switch can be judged while the report reads one segment.

**Independent Test**: on a frozen copy of feature 153's records, the report prints 319 attempts classified 227 / 58 / 1 / 4 / 29, names the unattributable files, prints "not derivable" for the bare notices' scope shares, and writes no file.

**Acceptance Scenarios**:
1. **Given** a frozen copy of the workspace of feature 153, **When** the owner runs `specstride report`, **Then** it reads every run file attributable to feature 153 by the run's snapshot and phase count, prints 336 attempt records over 319 unique attempts, names each run file it could not attribute and skipped, and never prints a segment figure as a feature total (F155-FR-013).
2. **Given** the same records, **When** the report prints the source classes, **Then** it prints 227 gate deaths, 58 critic rejections, 1 MALFORMED, 4 commit-blocked approvals and 29 approvals for the feature, the same five per phase, and an `unclassified` count (F155-FR-014).
3. **Given** the same records, **When** the report prints the notice rows, **Then** it prints 227 red-gate notices, 219 under 400 bytes, 8 with a digest, and for the frozen runs phase 4 at 92 and phase 12 at 50 consecutive identical notices, labelled as a count (F155-FR-015, -016).
4. **Given** the 8 digest-bearing notices and the 219 bare ones, **When** the report prints the actionability shares, **Then** it prints 10 of 25 named tests in scope and 15 out of scope on the sample of 8, and "not derivable" for the bare notices, and never "not baseline" (F155-FR-017).
5. **Given** any records, **When** the report ends, **Then** it printed no forecast and wrote no file (F155-FR-018).

### User Story 2 - Every lever that adds a model call is bounded (Priority: P2, tier A)

The owner launches a run and reads one line that says how many model calls per attempt the run may make and how that compares with the serial loop. When a lever is on, its calls are counted; when the count nears its bound the levers narrow first; only then can anything pause, and the run stays resumable.

**Why this priority**: the hard ceiling of F127-FR-033 is evaluated "at every usage record", and the two runs hold none (M5). A bound in tokens would be a bound on nothing. One lever of this feature adds a model call (P5).

**Independent Test**: on the stub fixtures, the dry run prints the bound; with the diagnostician cap set to its minimum, the run makes no diagnostician call beyond it and pauses nothing.

**Acceptance Scenarios**:
1. **Given** a launch with every lever off, **When** the owner runs the dry run and the launch, **Then** both print the bound: 1 proposer pass, at most 1 critic completion and at most 1 diagnostician call per rejected attempt, a multiplier of 1 against the serial loop (F155-FR-021).
2. **Given** a lever of this feature switched on, **When** the launch is announced, **Then** the line states its declared count and its multiplier, in calls and in cost, never in tokens (F155-FR-020, -022).
3. **Given** a run whose declared call count reaches its bound, **When** the next optional call is due, **Then** the call is refused, only a warning is written, no pause is entered, and the run goes on (F155-FR-023).
4. **Given** a project file that raises the bound, **When** it is loaded, **Then** the raised value is not used; one that lowers it is (F155-FR-022).

### User Story 3 - The failure is named from attempt 1 (Priority: P3, tier A)

A proposer whose attempt died at the verification gate is told, on the first attempt, which tests failed, under which command and exit code, with the marker lines and the ends of the streams, and which of the failures were already failing on the base tree, outside the phase's scope, or flaky. The gate still runs everything.

**Why this priority**: 219 of 227 red-gate notices of 153 name no test (T2). Feedback quality is the one lever with external evidence (E7), and the next attempt uses what it is given (T13).

**Independent Test**: on the fake TAP suite, the first red-gate notice of a phase carries the digest with its `not ok` lines and its marks; the gate's commands and exit code are the same as with the switch off.

**Acceptance Scenarios**:
1. **Given** a phase whose first attempt fails the gate, **When** the notice is written, **Then** it carries, per failed command, the exit code, the argument list, the failing lines under `Failing assertions / tests:` (at most 40), the last 80 lines of output and the last 40 of error, and the list of failing test ids (F155-FR-026, -027, -035).
2. **Given** a suite run through `node --test` and the marker switch on, **When** the digest is built, **Then** its `not ok` lines are listed under `Failing assertions / tests:` and are no longer found in the tail alone (F155-FR-028).
3. **Given** a test that failed on the tree before the attempt, **When** the notice is written, **Then** that test is marked `baseline`; **given** no capture was made, **then** the notice prints "not captured" (F155-FR-032).
4. **Given** a failing test whose path lies outside every write scope of the phase's tasks, **When** the notice is written, **Then** it is marked out of scope, and one that failed in a batch and alone with different results is marked flaky (F155-FR-033, -031).
5. **Given** any mark, **When** the gate decides, **Then** every declared command ran, every failure counted toward its budget, and the result is the one the marks would not change (F155-FR-034).
6. **Given** a notice that carries a digest, **When** the diagnostician is called, **Then** its input holds the failing test ids and exit codes and no stream text, and no critic input holds any of it (F155-FR-030).

### User Story 4 - The loop stops digging on a frozen signature (Priority: P4, tier A)

A phase whose gate fails K attempts in a row on the same failing tests ends by itself: the phase ends not approved, the trail says what froze and for how long, the run goes on with the next admissible phase, and the owner reads one distinct signal and amends, splits or refuses.

**Why this priority**: phase 4 spent 93 attempts on one notice and phase 12 spent 71; under the rule each spends 3 at K = 3 (M1). VIII: "A run that is blocked on a human decision says so with a distinct signal; it does not loop" (K3).

**Independent Test**: on a replay of the frozen records of 153, the rule fires on phases 4 and 12 at attempt 3 and on no phase that approved within 3 attempts; after it fires, no model call is made for that phase.

**Acceptance Scenarios**:
1. **Given** a phase with the stop on and K = 3, **When** the third consecutive gate digest carries the same canonical failing-test-id list and exit codes as the two before, **Then** the phase ends not approved with the outcome `blocked`, the stop reason `frozen_signature`, and the trail is written (F155-FR-037, -038, -040).
2. **Given** the stop fired, **When** the run goes on, **Then** no approval record exists for the phase, its attempts stay rejections of kind `gate-failed`, no outer count was spent, and no proposer, critic or diagnostician call is made for it (F155-FR-038).
3. **Given** a later phase that depends on the frozen one, **When** the run reaches it, **Then** it is skipped with its reason, read through the canonical model (F155-FR-041).
4. **Given** the frozen phase was the last admissible one, **When** the run ends, **Then** it ends `blocked-on-human`, never `finished`, with exit 2, and no supervisor relaunches it (F155-FR-039, -042).
5. **Given** the stop fired and the run was resumed, **When** the streak is read, **Then** it is the same as before the resume, the attempt ordinals did not restart, and only a reset of the ledger sets it aside (F155-FR-043).
6. **Given** every switch of this feature off, **When** the same records are produced, **Then** no phase ends by a frozen signature (F155-FR-045).

### User Story 5 - A signature that can move (Priority: P5, tier B)

When a gate death's failing tests change, the diagnostician is called again on the new failure and its hint reaches the proposer; when they do not change, it is not. Its calls per phase are capped and announced.

**Why this priority**: every fallback event carries `all-tasks` (T8), so the diagnostician is called once per phase on gate deaths; where it was called, the next attempt approved 21.8 % against 9.1 % (T13).

**Independent Test**: on a fixture whose failing set changes between two attempts, the diagnostician is called twice; on one whose failing set is constant, once.

**Acceptance Scenarios**:
1. **Given** a gate death whose digest names failing tests, **When** the signature is formed, **Then** it is the sorted list, without repeats, of those ids as the runner printed them (F155-FR-046).
2. **Given** a gate death with no failing test id in the digest, **When** the signature is formed, **Then** it falls back to every task of the phase and the fallback event says so, as today (F155-FR-046).
3. **Given** a signature that differs from the one recorded as diagnosed, **When** the post-rejection order runs, **Then** the diagnostician is called once, its call is recorded against the cap, and its hint reaches the next proposer attempt (F155-FR-048, -049, -051).
4. **Given** the cap of the phase spent, **When** a new signature appears, **Then** no call is made, no hint is written, and only a warning is recorded (F155-FR-049).
5. **Given** a critic rejection, **When** the signature is formed, **Then** it is the task-id signature of F101-FR-019, unchanged; the oscillation window and the model-tier bump's K read what they read today (F155-FR-047, -050).

### User Story 6 - Feedback that repairs (Priority: P6, tier B)

The proposer's next pass finds the failing output in its handoff, the critic is grounded in the docs the tasks name, and a task with an oracle is judged against a value computed at launch that the proposer cannot edit.

**Why this priority**: the critic's rejections cite a path in 22 of 58 and a task id in all, and 11 phases were approved right after one (M4); the handoff carries a pointer, not the failing output (CQ-153-14 A); phase 23 lost tasks to "not shown in the supplied diff" (T12), and phase 11's oracle was calibrated to the implementation (T11).

**Independent Test**: on a fixture with a docs file named by a task, the critic prompt holds its excerpt; on one with a declared oracle, the contract holds the oracle's hash and an edit by the proposer changes nothing the gate compares.

**Acceptance Scenarios**:
1. **Given** a pass that starts after a red-gate notice, **When** the handoff is written, **Then** it carries the digest of that notice beside the pointer, regenerated, within its existing size cap (F155-FR-053).
2. **Given** a task that names a documentation file, **When** the critic prompt is assembled, **Then** that file is in the grounding snapshot under the same cap and budget as the other paths (F155-FR-054).
3. **Given** a plan that declares an oracle, **When** the contract is validated, **Then** the oracle is computed, its hash is pinned in the contract, and a change of the oracle file by the proposer leaves the pinned value unchanged (F155-FR-055).

### User Story 7 - A slice that cannot pass is refused before attempt 1 (Priority: P7, tier B)

At launch, before any model call, each phase's tasks are checked against the verification plan. A slice that needs a red suite while the gate requires exit 0, or that names an artifact that does not exist, stops promotion with a blocker finding naming the task; the owner amends the tasks.

**Why this priority**: phase 4 burned 92 attempts on a slice that ordered failing tests against a gate that requires exit 0, and one human amendment ended it (T10); phase 23 depended on artifacts that did not exist (T12); clarify before the loop (E10).

**Independent Test**: on a task fixture with an expected non-zero result, the dry run prints the blocker and promotion exits 20 without a model call; on a prose-only finding it prints a warning and launches.

**Acceptance Scenarios**:
1. **Given** a task whose declared expected result is non-zero against a gate that requires 0, **When** the contract is validated, **Then** an open blocker names the task, the contract stays a draft, and promotion exits 20 (F155-FR-057, -058, -062).
2. **Given** a task that names an artifact whose path is absent, **When** the contract is validated, **Then** an open blocker names the path, and the dry run prints it (F155-FR-059, -062).
3. **Given** a task whose prose asks for failing tests but declares nothing, **When** the contract is validated, **Then** the finding is a warning with its provenance and the launch is not refused (F155-FR-058).
4. **Given** a declared oracle whose file lies inside a proposer's write scope, **When** the contract is validated, **Then** an open blocker names it; **given** no oracle is declared, **then** the check is recorded unchecked with its reason and refuses nothing (F155-FR-060).

### User Story 8 - The two false-rejection classes are closed (Priority: P8, tier C)

A credential shape planted in a test or fixture file no longer blocks the approval commit, and a harness-capacity reply is waited out instead of being scored as a malformed verdict. Both are proven by a trial.

**Why this priority**: 4 of 4 commit-gate blocks in 153 and 4 of 5 in 152 hit test or fixture data (T4); one capacity reply was counted as a rejection (T5).

**Independent Test**: on the fake commit-gate fixtures, a `cg-*` shape under a test path passes the scan while the same shape in a source file is blocked; on a fake critic that answers a quota line, no verdict is counted and the next call carries a new nonce.

**Acceptance Scenarios**:
1. **Given** a `cg-*` shape under a test or fixture path, **When** the approval commit is scanned, **Then** it is not blocked by that rule; **given** the same shape in a file outside those paths or matched as a registered secret, **then** it is blocked (F155-FR-063).
2. **Given** a critic reply that the quota classifier reads as a quota window, **When** it arrives, **Then** no verdict is looked for, the run pauses, nothing is spent, and the re-call carries a new session id and nonce (F155-FR-065 to -067).
3. **Given** a reply the classifier does not recognise, or one after the wait ceiling, **When** it is parsed, **Then** it is MALFORMED and counts as rejected (F155-FR-065).

### User Story 9 - The critic panel, optional and off (Priority: P9, tier C)

No tier turns a panel on. If the owner ever rules it in, it is three critics of disjoint model families whose majority among well-formed nonce-bound replies is the verdict, with a malformed reply a rejection.

**Why this priority**: the record does not show the critic as the bottleneck (227 of 290 files are red-gate notices, T2), so a panel is a cost lever at most (E3, E4).

**Independent Test**: with no switch on, no second critic call exists in any record. The rule itself is testable on a table fixture only once built.

**Acceptance Scenarios**:
1. **Given** any configuration of this feature, **When** a phase gate is judged, **Then** one critic is called and no panel exists (F155-FR-069).
2. **Given** a future ruling that builds the panel, **When** a gate is judged with it on, **Then** three critics of disjoint families answer, the verdict is the majority among the well-formed nonce-bound replies, a malformed reply counts as a rejection, and the calls are bounded by P2 (F155-FR-070).

### Edge Cases

- A digest that cannot be built keeps the frame and the placeholder of F153-FR-016; the stop's key for such a notice is CQ-155-20.
- A phase whose failing set changes on every attempt never freezes; the red-gate budget and the reject limit bound it as today.
- A test renamed by the proposer makes a new signature: its cost is bounded by the diagnostician cap and the stop never fires on it; the residual is recorded.
- A baseline failure that never moves does not freeze the signature (it is marked out of the key).
- A run with no admissible phase left and a frozen one ends `blocked-on-human` (CQ-155-03).
- A digest too large for the handoff is cut to its marker lines and ids, with the pointer kept.
- A report that cannot attribute a run file names and skips it, and still answers.
- A slice check that cannot read the canonical model records the check unchecked with its reason and refuses nothing.

## Requirements *(mandatory)*

Rule ids and switch keys marked *proposed* are names this spec proposes; the register row fixes them.

### Functional Requirements

#### G0 — Across every slice

- **F155-FR-001**: Every new behaviour of this feature MUST have its own switch, MUST be off by default, MUST be off under the `parity` profile in both suites, and MUST be turned on only by a row of the divergence register with the owner's ruling. Every new output field (a report row, a notice line, a mark, an event, a record) MUST be named in that row. The deliveries of "Where the spec already requires it" stay on. *Why: Principle XVIII, parity before capability.*
  - anchor: XVIII; F154-FR-001; F153-FR-005; constraints 22, 25
  - switch: every switch of this feature (an invariant); parity: off under every switch, and the rule itself holds unchanged
- **F155-FR-002**: This feature MUST add no exit code. Its one new stop reason and its one new blocked reason exist only by ruling (CQ-155-02, CQ-155-03); under a refusal each maps onto the existing member the ruling names. No attempt kind, kind of rejection, check condition, phase outcome, run state or validation class is added. *Why: closed vocabularies are part of the interface.*
  - anchor: Additional Constraints; F100-FR-148; F107-FR-040; tension (k)
  - switch: invariant; parity: unchanged
- **F155-FR-003**: Every decision of this feature (the stop, the signature source, the marks, the source classes, the slice checks, the bound) MUST be a pure table with a rule id, MUST live in core with the CLI as wiring, MUST be recorded with its rule id before it takes effect, and MUST give the same decision on the same durable inputs. *Why: Principles I, XIII and VI.*
  - anchor: XIII; F153-FR-006; F154-FR-003; constraint 24
  - switch: invariant; parity: unchanged
- **F155-FR-004**: Governance MUST stay as it is: the phase gate with the critic strategy seam is the only source of a verdict; verdicts are bound to a per-call nonce and fail safe; the full verification gate runs before the critic, executes in full on every attempt and selects nothing; the critic sees no digest, no count and no history and holds no tools; one approval and one commit per approved phase; the single ingress. Nothing in this feature approves, and no mark, digest, stop, hint or check reaches a verdict. *Why: Principle II cannot be justified away; CQ-153-02 B; CQ-153-08 A.*
  - anchor: II; IX; F154-FR-006; F153-FR-015; F153-FR-003
  - switch: invariant; parity: unchanged
- **F155-FR-005**: No model MUST classify a rejection as true or false. The engine records what happened; the owner reads it. *Why: models propose, the engine disposes (II); no vendor documents a machine that adjudicates its own false positives without a human (E13).*
  - anchor: II; C26; constraint 23
  - switch: invariant; parity: unchanged
- **F155-FR-006**: A notice MUST name a failure and MUST never choose what the gate runs. *Why: CQ-153-08 A.*
  - anchor: F153-FR-015; CQ-153-02 B; CQ-153-08 A
  - switch: invariant; parity: unchanged
- **F155-FR-007**: A failed part of this feature (a digest that cannot be built, a baseline not captured, a report row that cannot be derived, a check that cannot read the model) MUST degrade: the as-is output is kept and the reason recorded, and a run is never stopped by it. *Why: Principle V; Development Workflow.*
  - anchor: V; F153-FR-016; F154-FR-004
  - switch: invariant; parity: unchanged
- **F155-FR-008**: Every new record and field of this feature MUST have a schema and MUST be validated at every boundary. *Why: Principle VI.*
  - anchor: VI; constraint 24
  - switch: invariant; parity: unchanged
- **F155-FR-009**: No requirement, report row or printed line of this feature MUST promise a saving. It MAY state a count under a stated rule, a share, a ceiling under stated assumptions, a cost or an invariant. *Why: the evidence supports no forecast (F154-FR-008).*
  - anchor: F154-FR-008; F153-FR-040; M1a
  - switch: invariant; parity: unchanged
- **F155-FR-010**: Project configuration MUST narrow only: it may lower K, the diagnostician cap and the bound, and never raise them. No comment, mode or setting bypasses a launch check or a budget. *Why: III, XV, XVI.*
  - anchor: III; XV; F153-FR-009; Additional Constraints ("Project configuration narrows only")
  - switch: invariant; parity: unchanged
- **F155-FR-011**: The tiers are the owner's decision: A (P1 to P4) now, B (P5, P6, P7) behind a live trial read by the owner, C (P8, P9) by ruling. A tier's gate is a measurement read and a register row with the owner's ruling; it adds no exit code, stop reason or run state, and decides when a story is built and turned on, never whether it is specified. *Why: XV and XIII; every story here is specified in full.*
  - anchor: XV; XIII; F154-FR-017, -018; CQ-154-15; constraint 25
  - switch: invariant; parity: unchanged

#### G1 — Measure (P1)

- **F155-FR-012**: The report MUST deliver F153-FR-039 and F154-FR-016 in full: it reads the events and control-plane records of every run of the feature, in time order. *Why: a finished feature spans many relaunches.*
  - anchor: F153-FR-039; F154-FR-016
  - switch: none (delivery); parity: on
- **F155-FR-013**: The report MUST attribute a run file to a feature by a durable record, in this order: the tasks path of the run's snapshot, the total of its `phase.started`, then the manifest hash. It MUST never attribute by guess or by hash alone. A run file it cannot attribute MUST be named and skipped, and the report MUST still answer. *Why: the reader linked 7 of 34 run files and read 35 of 336 attempts (C20, C21, T16).*
  - anchor: XI; V; F154-FR-016; constraint 23
  - switch: none (delivery of F154-FR-016); parity: on, and it changes only runs the old rule could not attribute
- **F155-FR-014**: The report MUST print, per run and per phase, the count of attempts in each of five source classes: died at the verification gate; REJECTED by the critic; MALFORMED; approved and blocked by the commit gate; approved and committed; and a sixth line `unclassified` for an attempt the table cannot assign. The classes MUST be a pure table with its rule id over durable records. *Why: this is the table the premise was settled with (T1).*
  - anchor: XIII; T1; constraint 23
  - switch: `loop.rejections.reportRows` *(proposed)*; parity: rows absent
- **F155-FR-015**: The report MUST print, per run and per phase, the number of rejection notices, each notice's size in bytes and lines, and whether it carried a digest. *Why: 219 of 227 notices were under 400 bytes with no test named (T2, M6).*
  - anchor: T2; M6
  - switch: `loop.rejections.reportRows`; parity: rows absent
- **F155-FR-016**: The report MUST print the frozen-signature runs: for each phase, the longest run of consecutive attempts whose rejected notice or canonical failing-test-id list is identical, with its first and last ordinal. *Why: the losses of phases 4 and 12 were invisible until read by script (M1).*
  - anchor: M1; T9
  - switch: `loop.rejections.reportRows`; parity: rows absent
- **F155-FR-017**: Where a notice carries a digest, the report MUST print the share of named failing tests that are out of the phase's scope, marked baseline, or flaky; where the record cannot give a share it MUST print "not derivable", never a number. It MUST also print approvals per attempt started, and the share of approvals on the attempt right after a hint and right after a critic rejection, each labelled a share. *Why: M3 (10 of 25 in scope, on a sample of 8); T13; D2.*
  - anchor: XI; M3, M3a, M4, T13; constraint 23
  - switch: `loop.rejections.reportRows`; parity: rows absent
- **F155-FR-018**: The report MUST print no forecast and MUST write no file, and a segment figure MUST never be printed as a feature total. *Why: F154-FR-017; the verifier's correction.*
  - anchor: F154-FR-017; F153-FR-040; T16
  - switch: none; parity: unchanged

#### G2 — The quota bound (P2)

- **F155-FR-019**: Every lever that adds a model call to the loop MUST be opt-in and off by default. *Why: the owner's decision of 2026-12-06 (D3).*
  - anchor: D3; constraint 20
  - switch: invariant; parity: every lever off
- **F155-FR-020**: Every lever that adds a model call MUST be counted under the ceilings of F127-FR-024 at role scope and at run scope, and its bound MUST narrow (the optional calls are refused) before anything pauses. At the ceiling the run MUST stay resumable through the existing `budget-cap` path. *Why: XV, XVI; "narrows before anything pauses".*
  - anchor: XV; XVI; F127-FR-024, -033, -036; tension (i)
  - switch: `budget.lever.bound` *(proposed)*; parity: no default bound where none is declared
- **F155-FR-021**: At launch and in the dry run the engine MUST announce the bound as a count per attempt and as a multiplier against the serial loop: 1 proposer pass, at most 1 critic completion, and on a rejected attempt at most 1 diagnostician call. *Why: F127-FR-036 announces a cap at launch; the record's only multipliers are counts (M5).*
  - anchor: XV; F127-FR-036; M5
  - switch: `budget.lever.bound`; parity: the line is absent where no bound is declared
- **F155-FR-022**: The bound MUST be declared in calls and in cost, never in tokens the engine does not record; it MUST have a finite default in the default layer (the serial loop's counts); a consumer may raise it by contract pin or flag, and a project file may only lower it. *Why: an absent ceiling is off (F127-FR-024); unknown values are never invented (XI).*
  - anchor: XI; III; F127-FR-024; M5
  - switch: `budget.lever.bound`; parity: off
- **F155-FR-023**: Every critic-class call of this feature (the diagnostician on a new signature, a re-call after a quota wait) MUST be recorded with its role, its outcome and its count against the bound. A quota wait and its re-call MUST spend no count and no budget. *Why: red-team channel V-16; XVI.*
  - anchor: XVI; F127-FR-010; V-16
  - switch: `budget.lever.bound`; parity: the record is absent

- **F155-FR-024**: With the bound declared and a lever on, the announced multiplier MUST equal the declared count of that lever's calls. *Why: an announced number that is not counted is not a bound (V-17).*
  - anchor: V-17; XI
  - switch: `budget.lever.bound`; parity: off

#### G3 — The failure named from attempt 1 (P3)

- **F155-FR-025**: The digest MUST be delivered in every red-gate notice from attempt 1: deliver F153-FR-016 on every gate death, not only where the run built the feature. *Why: it exists and reached 8 of 227 (T17, M3).*
  - anchor: F153-FR-016; F105-FR-006; F105-FR-037
  - switch: none (delivery); parity: on (row 126)
- **F155-FR-026**: The digest MUST hold, per failed command, the exit code, the argument list, the failing lines under `Failing assertions / tests:` (at most 40, then `… <n> more`), the last 80 lines of output and the last 40 of error, and it MUST hold the list of failing test ids derived from the marker lines. Its budget is F153-FR-016's caps, which MUST not move; no byte cap is added. *Why: 58 to 64 lines and 1952 to 2787 bytes were observed inside them (M6); XIX.*
  - anchor: F153-FR-016; F105-FR-037; M6; K5
  - switch: none (delivery); parity: on
- **F155-FR-027**: With `not ok` among the markers the notice MAY grow by up to 40 marker lines per failed command, inside the cap. *Why: K5.*
  - anchor: K5; F153-FR-016
  - switch: `loop.digest.markerNotOk`; parity: the as-is three prefixes
- **F155-FR-028**: By ruling CQ-155-05, `not ok ` MUST be a versioned member of feature 105's marker prefixes and MUST be listed like the others. *Why: with `node --test` the marker section is empty and the failures hide in the tail (L-5, C2, M3).*
  - anchor: F105-FR-037; CQ-155-05; spec 153 :808 (L-5)
  - switch: `loop.digest.markerNotOk` *(proposed)*; parity: off
- **F155-FR-029**: Every new line of the notice (marker lines, test ids, marks) MUST pass the one ingress of F153-FR-003, be redacted with fail-closed drop, be capped, and be framed as engine-labelled data. A digest that cannot be built MUST keep the frame and the placeholder. *Why: III, XII; the notice now carries test titles the proposer wrote (V-21).*
  - anchor: F153-FR-003, -016, -017; V-21
  - switch: none (delivery); parity: on
- **F155-FR-030**: The notice MUST reach the proposer of the next attempt only. Under answer A of CQ-155-04 the diagnostician MUST receive the digest reduced to its failing test ids and exit codes, in its current feedback and in every entry of its rejection history, and no marker line, tail or stream text; no critic input holds any part of it. Under answer B, F153-FR-019 is amended by name and the notice reaches the diagnostician as today. *Why: F153-FR-019, F153-FR-050, F117-FR-027; the diagnostician today receives the notice in full.*
  - anchor: F153-FR-019, -050; F117-FR-022, -027; F101-FR-020; CQ-155-04
  - switch: `loop.diagnostician.idsOnly` *(proposed)*; parity: as-is (the notice in full, as F153-FR-019 is read today)
- **F155-FR-031**: The notice MUST state the `flaky` condition with both observed results of F148-FR-016. Deliver F148-FR-016 surfaced. *Why: the fact exists and the notice hides it (T20).*
  - anchor: F148-FR-003, -016; T20
  - switch: none (delivery); parity: on
- **F155-FR-032**: The runtime MUST capture the gate's failing set on the tree before each attempt (the baseline) and MUST mark each failing test that was in it. A baseline not captured MUST print "not captured", never "not baseline". The mark MUST be a pure table with its rule id. *Why: 15 of 25 named failures lay outside their phase and the base-tree status is not derivable (M3, E16).*
  - anchor: III; XI; XIII; C9; constraint 14
  - switch: `loop.digest.marks` *(proposed)*; parity: off (no mark, no capture)
- **F155-FR-033**: The notice MUST mark each failing test whose path lies outside every write scope of the phase's tasks, read through the canonical model and never from the proposer's claim. The mark MUST be a pure table with its rule id. *Why: out-of-scope failures are indistinguishable in a bare notice (M3).*
  - anchor: IV; XIII; F154-FR-056…-058; constraint 14
  - switch: `loop.digest.marks`; parity: off
- **F155-FR-034**: Baseline, flaky and out-of-scope MUST be marks, never selections: the gate executes its full declared set on every attempt, every failure counts toward the red-gate budget or the reject limit as F153-FR-020 and F105-FR-005 rule, no mark replaces an exit result, and no mark reaches a critic input. *Why: II; CQ-153-02 B; CQ-153-08 A; F148-FR-003.*
  - anchor: II; F105-FR-005; F148-FR-003; F153-FR-015, -019, -020; constraint 13
  - switch: invariant; parity: unchanged
- **F155-FR-035**: The engine MUST derive from each digest a canonical failing-test-id list: sorted, without repeats, each id in the form the runner printed it, with the exit codes of its command. The same notice MUST give the same list on every derivation. *Why: it is the stop's key and the diagnostician's signature.*
  - anchor: I; XIII; constraints 1, 2, 10
  - switch: none (a pure derivation); parity: unused under `parity`

#### G4 — The frozen-signature stop (P4)

- **F155-FR-036**: K MUST be a finite integer from configuration with the default 3. A project file may lower it and never raise it. *Why: the owner's answer to seed 1 (D5); F153-FR-009.*
  - anchor: III; XVI; F153-FR-009, -021; D5
  - switch: `loop.stop.frozenSignature` with its `k` *(proposed)*; parity: off
- **F155-FR-037**: With the stop on, the phase MUST end at the attempt on which the K-th consecutive gate digest of the phase carries the same canonical failing-test-id list and exit codes as the K−1 before it. The comparison MUST be made by the engine over durable records, never over events, never over the digest's text hash, and never over the bytes of a digest-bearing notice. For a notice without a digest, the bytes of the bare notice are the key only until the digest lands: that is the form the record was measured in (M1). *Why: a byte comparison would never fire once tails move for reasons that are not the failure (M1: one pair, not identical); F153-FR-006.*
  - anchor: I; II; F153-FR-006, -021; M1; constraints 1, 2
  - switch: `loop.stop.frozenSignature`; parity: off
- **F155-FR-038**: The stop MUST approve nothing and reject on its own account: the phase ends not approved with the existing outcome `blocked`, its attempts stay rejections of kind `gate-failed`, no approval record is written, the planner's `next` is not called for the phase, no outer counter is spent, and no proposer, critic or diagnostician call is made for that phase afterwards. *Why: II; F101-FR-029; VIII.*
  - anchor: II; F101-FR-029; F153-FR-020; constraints 1, 4
  - switch: `loop.stop.frozenSignature`; parity: off
- **F155-FR-039**: The stop MUST give the distinct signal of Principle VIII: by ruling CQ-155-02 a new versioned member of annex E §E.3 and of `stop-reasons.json` (proposed `frozen_signature`), written by the engine, engine exit 2, transient No, `retryable` false, never relaunched by a supervisor. If CQ-155-02 is refused, the cause MUST map onto `max_rejects` with the cause in the terminal record, as CQ-153-05 A did. *Why: "it does not loop" (K3); stop reasons are a closed, versioned enumeration.*
  - anchor: VIII; XVI; Additional Constraints; F100-FR-148; CQ-155-02; CQ-153-05
  - switch: `loop.stop.frozenSignature`; parity: off
- **F155-FR-040**: The stop MUST write its trail: the frozen signature (the failing ids and exit codes), K, the first and last ordinal of the streak, the marks on its failures, and the three decisions that are the owner's (amend, split, refuse), in the rejection-trail form of F101-FR-014 (one gist line per archived attempt). *Why: the owner must see what froze without a script.*
  - anchor: F101-FR-014; VIII
  - switch: `loop.stop.frozenSignature`; parity: absent
- **F155-FR-041**: After the stop the run MUST continue with the next admissible phase. A phase that depends on the frozen one MUST be skipped with its reason, read through the canonical model, and never worked as if its prerequisite were met. *Why: XVII; IV; CQ-154-07 A.*
  - anchor: XVII; IV; F154-FR-056, -057; constraint 5
  - switch: `loop.stop.frozenSignature`; parity: off
- **F155-FR-042**: A run with an unapproved phase MUST never end `finished`. When no admissible phase remains it MUST end `blocked-on-human` through a blocked reason: by CQ-155-03 a new reason of annex E §E.2 (proposed `frozen-signature`) leading to the stop reason of F155-FR-039; under a refusal, the existing reason the ruling maps it onto. *Why: §E.2 `finished` means every phase approved; VIII.*
  - anchor: VIII; annex E §E.2; CQ-155-03; constraint 4
  - switch: `loop.stop.frozenSignature`; parity: off
- **F155-FR-043**: The streak MUST be derived from durable records, MUST survive a resume and a relaunch, MUST be set aside only by a reset of the ledger, and the attempt ordinals MUST never restart. *Why: XVI; F153-FR-021.*
  - anchor: I; XVI; F153-FR-021; constraint 3
  - switch: `loop.stop.frozenSignature`; parity: off
- **F155-FR-044**: The stop MUST land between attempts, with its records durable. Its attempts' spent red-gate counts stay spent, no further count accrues for the phase, and the archive rule of the last attempt is F101-FR-014's. *Why: red-team channel V-19.*
  - anchor: V-19; F101-FR-014; F153-FR-020, -021
  - switch: `loop.stop.frozenSignature`; parity: off
- **F155-FR-045**: The stop MUST be off under `parity` behind its register row, and no row of this feature takes an id until the register-id drift (DV-120 against DV-122) is reconciled. *Why: XVIII; C27.*
  - anchor: XVIII; C27; constraint 22; CQ-155-19
  - switch: `loop.stop.frozenSignature`; parity: off

#### G5 — A signature that can move (P5)

- **F155-FR-046**: By ruling CQ-155-06, where the feedback is the notice of a failed verification gate and its digest holds failing test ids, the signature of unmet criteria MUST be the canonical failing-test-id list of F155-FR-035. Where the digest holds none, the set MUST fall back to every task of the phase and the event `recovery.unmet-report-fallback` MUST say so, as today. The source MUST never be the digest's text hash. *Why: every fallback event carries `all-tasks`, so the diagnostician fires once per phase (T8).*
  - anchor: F101-FR-019, -021; CQ-155-06; T8; C6; constraint 10
  - switch: `loop.diagnostician.signatureSource` *(proposed)*; parity: the all-tasks fallback and its event
- **F155-FR-047**: For a critic rejection and for a commit-blocked approval the signature MUST stay F101-FR-019's: the sorted task ids of the as-is form, else `text:` and the hash. *Why: only the gate death's notice lacks a task id (C7).*
  - anchor: F101-FR-019; C7
  - switch: none; parity: unchanged
- **F155-FR-048**: The diagnostician MUST run when the signature differs from the one recorded as diagnosed for the phase, and each call MUST record the signature source (`test-ids` or `all-tasks`) and the signature's hash; a repeat MUST emit `recovery.stale-diagnosis` and end nothing. The event types are CQ-155-16. *Why: F101-FR-021; the record of every call is what the bound counts.*
  - anchor: F101-FR-021; C6; constraint 24
  - switch: `loop.diagnostician.signatureSource`; parity: as-is events
- **F155-FR-049**: Diagnostician calls MUST be capped per phase by a declared count with a finite default (CQ-155-24), announced at launch as a count and a multiplier, counted at role scope, and narrowed (the call refused) before anything pauses. A refused or failed call MUST write no hint and only warn. *Why: a moving signature turns one call per phase into one per new failure (constraint 11).*
  - anchor: XV; XVI; F101-FR-020, -021; F127-FR-024, -036; constraint 11
  - switch: `loop.diagnostician.cap` *(proposed)*; parity: off
- **F155-FR-050**: The test-id signature MUST feed the diagnostician's trigger only. The oscillation window MUST keep today's input for gate deaths, and the model-tier bump's K MUST stay untouched (F100-FR-140). *Why: F101-FR-017 makes the gate's feedback a record of the oscillation window; a moving signature could fire `gate_oscillation` where it cannot today.*
  - anchor: II; F101-FR-017; F100-FR-140; constraint 12
  - switch: invariant; parity: unchanged
- **F155-FR-051**: A hint the diagnostician wrote MUST reach the proposer of the next attempt of the phase, in the rejection block of F103-FR-032, and MUST be absent where the call was refused or failed. *Why: the attempt after a hint approved 21.8 % against 9.1 % (T13).*
  - anchor: F103-FR-032; F101-FR-020; T13
  - switch: none (today's path); parity: unchanged

#### G6 — Feedback that repairs (P6)

- **F155-FR-052**: The standing rejection block of F103-FR-032 MUST carry the notice's full feedback as written, which with F155-FR-025 includes the digest and its marks. No amendment of F103-FR-032 is needed for the digest; the amendment row names it. *Why: the proposer learns what failed on the next attempt, not from a rerun.*
  - anchor: F103-FR-032; C17
  - switch: none; parity: unchanged
- **F155-FR-053**: With the handoff on, the handoff MUST carry the failing output of the last red-gate notice beside its pointer: the digest's marker lines and failing ids, cut to fit the handoff's existing cap. Deliver through the seam CQ-153-14 left (its B). *Why: every pass is a fresh session and the handoff holds a pointer, not the failure (CQ-153-14 A).*
  - anchor: F153-FR-058; F103-FR-041; CQ-153-14
  - switch: `carry.ledger_handoff` and `loop.feedback.handoffOutput` *(proposed)*; parity: off
- **F155-FR-054**: The grounding snapshot MUST be extended to the documentation files the tasks name, under the cap of F117-FR-013 (12 paths) and the same budget. *Why: phase 23's tasks were marked unmet for "not shown in the supplied diff" (T12, C28).*
  - anchor: F117-FR-013; T12
  - switch: `loop.feedback.groundingDocs` *(proposed)*; parity: off
- **F155-FR-055**: A task MAY declare an oracle: a file whose expected content is declared data in the plan, computed at launch, hashed into the launch contract, and outside every write scope the proposer receives. The engine MUST invent no verification command (XIV). A change of the oracle file during a run MUST halt the run as a changed source does. *Why: phase 11's oracle was calibrated to the implementation (T11); XIV, K7.*
  - anchor: XIV; III; F152-FR-017 (the pattern); T11
  - switch: `loop.feedback.oracle` *(proposed)*; parity: off

#### G7 — The slice that cannot pass (P7)

- **F155-FR-056**: The slice check MUST be a launch check of the launch contract: binding at validation, before any model call; advice only at task generation; it MUST approve nothing; no comment, mode or setting MUST bypass it; its refusal MUST be the existing blocker finding and exit 20; its pass MUST reach no critic input. *Why: XV, XIII; a refusal before launch has no stop reason and adds no exit code (tension (e)).*
  - anchor: XV; XIII; II; F107-FR-040; exit-codes.json code 20; Mixture of Loops skill :159-161, :192-197; constraint 15
  - switch: `launch.sliceCheck` *(proposed)*; parity: off
- **F155-FR-057**: The check MUST run over every phase's task slice against the verification plan, by one pure table with a rule id per check, reading task text through the canonical model. *Why: IV, XIII.*
  - anchor: IV; XIII; constraint 24
  - switch: `launch.sliceCheck`; parity: off
- **F155-FR-058**: Check 1, a slice that requires a red suite: a task or verification declaration whose declared expected result is non-zero against a gate that requires exit 0 MUST be a blocker. A requirement read from prose alone MUST be a warning with its provenance, never a refusal. *Why: phase 4 (T10); XIII, the model never writes a status.*
  - anchor: XIII; XIV; T10; constraint 16
  - switch: `launch.sliceCheck`; parity: off
- **F155-FR-059**: Check 2, a named artifact that does not exist: a task that names a path relative to the repository root whose file or directory is absent MUST be a blocker whose source is the task's line. *Why: phase 23 (T12); the skill reads existence, never guesses a base.*
  - anchor: T12; Mixture of Loops skill :156-161; constraint 16
  - switch: `launch.sliceCheck`; parity: off
- **F155-FR-060**: Check 3, an oracle the proposer may edit: a declared oracle inside a write scope the proposer receives MUST be a blocker; an oracle with no declaration MUST be recorded unchecked with its reason and MUST never be a blocker. *Why: XVII; XII "unavailable means deferred".*
  - anchor: XVII; XII; XIV; F155-FR-055; constraint 16
  - switch: `launch.sliceCheck`; parity: off
- **F155-FR-061**: Each blocker MUST belong to an existing error class of F107-FR-040 (`open-blocker`, or `verification-commands` for the red-suite rule) and MUST carry its finding id by ruling CQ-155-07 (proposed `slice-requires-red-suite`, `slice-artifact-missing`, `slice-oracle-editable`). *Why: the class set is closed at ten.*
  - anchor: F107-FR-040; spec 107 :136, :528; CQ-155-07
  - switch: `launch.sliceCheck`; parity: off
- **F155-FR-062**: The dry run and the validation output MUST print every finding with its id, its source line and its provenance, and MUST stop. With a blocker open the contract MUST stay a draft and the host skill MUST NOT resolve it. *Why: XV; XIX.*
  - anchor: XV; XIX; Mixture of Loops skill :192-197
  - switch: `launch.sliceCheck`; parity: off

#### G8 — The two false-rejection classes (P8)

- **F155-FR-063**: The `cg-*` shapes under test MUST be exempted by engine rule data under F152-FR-016: by pattern and by test or fixture path, never for a hit matched as a registered secret, versioned and hashed into the launch contract by F152-FR-017, with a register row and a tracked residual risk. It MUST NOT be recorded as a deviation under XII. *Why: 4 of 4 blocks in 153 and 4 of 5 in 152 hit test or fixture data (T4).*
  - anchor: XII; III; XVIII; F152-FR-016, -017, -018; C12, C13; CQ-155-08; constraint 17
  - switch: `commitGate.fixtureExemption` *(proposed)*; parity: the block on a fixture
- **F155-FR-064**: The residual risk MUST be tracked in the plan in the form of spec 153's L-1 and L-2: a real credential echoed by the proposer's harness into a file under a test path passes the gate. If CQ-155-08 is refused, the exemption MUST NOT be built; the spec relies on `specstride scan` and the corrective block of F152-FR-010, and the class is not at zero. *Why: tension (f).*
  - anchor: tension (f); F153-FR-027; F152-FR-010
  - switch: `commitGate.fixtureExemption`; parity: off
- **F155-FR-065**: A harness-capacity reply MUST be classified by the feature-127 classifier at its confidence threshold before any verdict is looked for. A reply the classifier does not recognise, and a reply after the wait ceiling, MUST be MALFORMED and count as rejected. *Why: II's fail-safe speaks of verdicts, and a quota line is not one (T5).*
  - anchor: II; F127-FR-010; C22; constraint 18
  - switch: the row of CQ-155-09; parity: a quota line is MALFORMED and rejected (as-is)
- **F155-FR-066**: The wait MUST be a pause that spends no count and no budget of any kind. *Why: XVI; V-16.*
  - anchor: XVI; F127-FR-010; C22
  - switch: the row of CQ-155-09; parity: as-is
- **F155-FR-067**: Every re-call of the critic after a quota wait MUST mint a new session id and a new nonce and carry the prompt rebuilt for that nonce. *Why: II; annex E §E.1: every completion is a fresh session with its own nonce.*
  - anchor: II; annex E §E.1; tension (g); constraint 19
  - switch: the row of CQ-155-09; parity: as-is
- **F155-FR-068**: Both classes MUST be proven by a fake first and then by a live trial; the trial is tier C's gate. *Why: the code is in the tree and unproven by a live run (T27); XII.*
  - anchor: XII; X; T27; F154-FR-018
  - switch: invariant; parity: unchanged

#### G9 — The critic panel (P9)

- **F155-FR-069**: The critic panel MUST NOT be built by this feature and MUST be turned on by no tier. *Why: the record does not show the critic as the bottleneck (T2); F100-FR-138 ships one critic.*
  - anchor: II; IX; XIX; F100-FR-138; constraint 21
  - switch: none exists; parity: nothing
- **F155-FR-070**: If the owner ever rules the panel in, building it MUST first amend F100-FR-138, MUST meet II and IX without deviation, and MUST be bounded by F155-FR-020 to -024 (a multiplier of 3 on the critic). Its rule is specified here so nothing is left to a seam: K = 3 critics of disjoint model families, one nonce-bound reply each; the verdict is the majority among the well-formed nonce-bound replies; a MALFORMED reply counts as a rejection; no member holds tools, history or a digest. *Why: E3, E4: aggregation with an explicit threshold; max-voting would raise false rejections.*
  - anchor: II; IX; F100-FR-138; E3, E4; tension (h)
  - switch: none until a ruling creates it; parity: nothing

#### G10 — The red team's channels

- **F155-FR-071** (V-16, cycle accounting against the pause rule): the streak MUST restart only by rule, and the quota re-call and the narrowing MUST spend no count and no budget. *Why: PU-87; XVI.* Anchor: F155-FR-023, -043. switch: invariant; parity: unchanged.
- **F155-FR-072** (V-17, a cap crossed unseen): the bound MUST be counted in a unit the tree records (calls and cost), never in tokens. *Why: PU-88; XI.* Anchor: F155-FR-022, -024. switch: `budget.lever.bound`; parity: off.
- **F155-FR-073** (V-19, stop in the middle of work): the new stop MUST land between attempts, with durable records, and no supervisor relaunches it. *Why: PU-93, PU-95.* Anchor: F155-FR-039, -044. switch: `loop.stop.frozenSignature`; parity: off.
- **F155-FR-074** (V-20, off is not quite absent): every switch MUST be off in both suites, and the state of the quota wait under `parity` MUST be confirmed by CQ-155-09 before it runs there. *Why: PU-98.* Anchor: F155-FR-001, -065; CQ-155-09. switch: invariant; parity: unchanged.
- **F155-FR-075** (V-21, the proposer is a channel): test titles the proposer wrote and paths it chose MUST enter only through the one ingress, in the engine-labelled frame, under the caps, and MUST reach the diagnostician as ids only. *Why: PU-103; III.* Anchor: F155-FR-029, -030. switch: invariant; parity: unchanged.
- **F155-FR-076** (V-27, arithmetic and experiment design): runs MUST be attributed by a stated rule, never by hash alone, and a share MUST never be printed as a speed-up. *Why: O-8, PU-104.* Anchor: F155-FR-009, -013, -017. switch: invariant; parity: unchanged.

The 21 other channels of R29v (V-01 to V-15, V-18, V-22 to V-26) stay closed: the feature is serial, writes no tick, starts no worker, borrows no object and changes no path, cache or file-system rule (stage 1, "The red team's channels").

### Key Entities

- **Notice digest**: per failed command its exit code, argument list, marker lines, stream tails; the canonical failing-test-id list; the marks (baseline, flaky, out of scope).
- **Canonical failing-test-id list**: sorted, without repeats, ids as printed, with exit codes; the stop's key and the gate death's signature.
- **Frozen-streak record**: the phase, the key, the streak length, the first and last ordinal, the ordinals that never restart.
- **Phase-end record of the stop**: the outcome, the stop reason, the trail.
- **Baseline capture record**: the gate's failing set on the tree before an attempt, with the mark it gives each failing test; "not captured" when none was taken.
- **Diagnostician call record**: role, signature source, signature hash, outcome, count against the cap.
- **Lever bound**: calls per attempt and multiplier, per role and per run; the narrowing state.
- **Lever call record**: role, outcome and count against the bound of every critic-class call of this feature; a quota wait and its re-call spend none.
- **Slice finding**: id, class, severity, status, source line, provenance.
- **Oracle declaration**: the file, its expected content's hash, pinned in the contract.
- **Source-class table**: five classes and `unclassified`, with its rule id.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **F155-SC-001**: On a replay of the frozen 153 records, the stop rule fires on phases 4 and 12 at attempt 3 and on no phase that approved within 3 attempts; 8 phases end by it and the feature's attempts under the rule count 117 against 319 (M1a, a count under the stated rule).
- **F155-SC-002**: On the same replay with every switch off, the records are byte-identical to today's.
- **F155-SC-003**: The same notice gives the same digest and the same canonical failing-test-id list on every derivation, in 100 % of the fixtures.
- **F155-SC-004**: In a live trial, the digest is in 100 % of red-gate notices.
- **F155-SC-005**: No gate death carries the all-tasks fallback as its signature where its digest names at least one failing test.
- **F155-SC-006**: In a live trial, the two false classes occur zero times: a commit-gate block on a test or fixture file, and a capacity reply scored as a verdict.
- **F155-SC-007**: With the marks on, the gate's commands, their order and the exit code are identical to a run with them off.
- **F155-SC-008**: No critic-class input holds a digest, a count or a history beyond F117-FR-022's allowance; under CQ-155-04 A, the diagnostician's input holds ids and exit codes only, in 100 % of the recorded calls.
- **F155-SC-009**: After the stop fires, the model calls made for that phase number zero.
- **F155-SC-010**: On a fixture set with the stop on, the sets of exit codes, stop reasons and run states are subsets of those with it off, plus the one ruled member.
- **F155-SC-011**: In a live trial, approvals per attempt started rise by a margin the trial record states, or do not; the record states which, and forecasts nothing.
- **F155-SC-012**: In a live trial, window hours per approved phase are stated against the frozen read (161.0 h over four phases, M2) and are lower, or the record says they are not.
- **F155-SC-013**: In every trial, the calls per attempt stay within the announced bound, and no pause is entered before a lever narrowed.
- **F155-SC-014**: On the frozen 153 workspace, the report attributes 336 attempt records to the feature and names every run file it skipped; 0 files are attributed by hash alone.
- **F155-SC-015**: On the frozen 153 workspace, the report reproduces 227 / 58 / 1 / 4 / 29 and 219 bare notices, and prints "not derivable" for every share the bare notices cannot give.
- **F155-SC-016**: With a slice fixture that requires a red suite, 0 model calls are made and promotion exits 20 on 100 % of runs.
- **F155-SC-017**: Under `parity`, no file, event or call of this feature exists, in both suites.

## Rows of the `parity` profile

| Switch | Default | Parity | Register row to turn on, and the fields it names |
|---|---|---|---|
| the digest everywhere (F153-FR-016) | on (delivery) | on | none; row 126 exists |
| the `flaky` line (F148-FR-016) | on (delivery) | on | none |
| the report's reader (F154-FR-016) | on (delivery) | on | none |
| `loop.rejections.reportRows` *(proposed)* | off | absent | new row; fields: the five source-class rows, the notice rows, the frozen-run rows, the actionability shares |
| `budget.lever.bound` *(proposed)* | off | off | new row; fields: the launch line, the lever call record |
| `loop.digest.markerNotOk` *(proposed)* | off | off | new row, CQ-155-05 (fixes L-5); fields: the `not ok` marker lines |
| `loop.digest.marks` *(proposed)* | off | off | new row; fields: the baseline and out-of-scope marks, the baseline capture record |
| `loop.stop.frozenSignature` *(proposed)* | off | off | new row plus CQ-155-02 and -03; fields: the stop reason line, the phase outcome, the trail, the streak record |
| `loop.diagnostician.signatureSource` *(proposed)* | off | off | new row plus CQ-155-06; fields: the signature source in the call record |
| `loop.diagnostician.idsOnly` *(proposed)* | off | off | new row, CQ-155-04; fields: the reduced diagnostician input |
| `loop.diagnostician.cap` *(proposed)* | off | off | new row plus CQ-155-24 (its default); fields: the cap line at launch, the refused-call warning |
| `loop.feedback.handoffOutput` *(proposed)* | off | off | new row; fields: the digest lines in the handoff |
| `loop.feedback.groundingDocs` *(proposed)* | off | off | new row; fields: the docs paths in the grounding snapshot |
| `loop.feedback.oracle` *(proposed)* | off | off | new row; fields: the oracle declaration and its hash in the contract |
| `launch.sliceCheck` *(proposed)* | off | off | new row; fields: the three findings and their ids |
| `commitGate.fixtureExemption` *(proposed)* | off | off | new row, CQ-155-08; engine rule data hashed by F152-FR-017 |
| the critic quota wait | in the tree | unconfirmed | none found: CQ-155-09 |
| the critic panel | none | none | not built |

No row takes an id until the register-id drift is reconciled (CQ-155-19).

## Closed sets

| Closed set | Change | Ruling |
|---|---|---|
| Exit codes (annex E §E.4) | none: the stop uses engine exit 2, the slice refusal uses 20 | none |
| Stop reasons (annex E §E.3; `stop-reasons.json`; F100-FR-148 "exactly the 16") | one member, `frozen_signature` proposed, exit 2, transient No; F100-FR-148 becomes 17 | CQ-155-02 |
| Blocked reasons (annex E §E.2) | one, `frozen-signature` proposed, or a ruled mapping | CQ-155-03 |
| Outcomes of a phase | none: `blocked` | CQ-155-03 |
| Marker prefixes (F105-FR-037) | `not ok ` | CQ-155-05 |
| Signature of unmet criteria (F101-FR-019) | the test-id source for a gate death, versioned | CQ-155-06 |
| Error classes of validation (F107-FR-040) | none: `open-blocker`, `verification-commands` | — |
| Finding ids of the launch contract | not found to be a closed set; three ids proposed | CQ-155-07 |
| Event types and record fields | new events and fields proposed in one row | CQ-155-16 |
| Attempt kinds, kinds of a rejection, check conditions, `endCause` | none | — |

## Cross-spec amendments

| Spec / requirement | Amendment (proposed text or delta) | Why | Ruling? |
|---|---|---|---|
| F101-FR-019 (the signature's source) | "Where the feedback is the notice of a failed verification gate and its digest holds failing test ids, the signature MUST be the sorted list, without repeats, of those ids in the form the check runner printed them. Where the digest holds none, the set falls back to every task of the phase and the event says so." | F155-FR-046 | CQ-155-06 |
| F101-FR-021 (once per signature) | Add: calls per phase are additionally capped by a declared count; a refused call writes no hint and only warns | F155-FR-049 | CQ-155-16 |
| F101-FR-017 (the post-rejection order) | Add: the frozen-signature stop is evaluated after the diagnostician step and before the archive; the planner's `next` is not called for the phase | F155-FR-038 | CQ-155-02 |
| F103-FR-032 (the feedback block's digest) | Name it: "the full feedback" includes the notice's digest and marks of F155-FR-026 to -033 | F155-FR-052 | none (a naming) |
| F105-FR-037 (the marker vocabulary) | `not ok ` added to the marker prefixes, versioned; at most 40 lines as before | F155-FR-028 | CQ-155-05 |
| F107 (the slice check's preconditions) | Three slice findings of the launch contract at validation: `slice-requires-red-suite`, `slice-artifact-missing`, `slice-oracle-editable`; advice at task generation | F155-FR-056 to -062 | CQ-155-07 |
| F117-FR-013 (the grounding snapshot's docs files) | Add: the documentation files the tasks name are in the path list, under the same cap of 12 | F155-FR-054 | CQ-155-16 |
| F117-FR-022 (the diagnostician's history) | Under CQ-155-04 A: each gate-death entry of the history carries failing test ids and exit codes only | F155-FR-030 | CQ-155-04 |
| F127-FR-036 (the bound) | Add: the lever bound is announced at launch as a count and a multiplier, in calls and in cost, with a finite default | F155-FR-020 to -022 | CQ-155-14 |
| F148-FR-016 (the flaky flag surfaced) | State that the notice carries the condition and both observed results; no change of rule | F155-FR-031 | none (delivery) |
| F152-FR-016, F152-FR-017 (the fixture exemption) | An engine rule with effect `exempt` for `cg-*` shapes by pattern and by test or fixture path, never for a registered secret; its hash pinned as before | F155-FR-063 | CQ-155-08 |
| F153-FR-016 (the digest everywhere) | Delivered on every gate death; adds the failing-test-id list and the three marks | F155-FR-025 to -035 | CQ-155-10 |
| F153-FR-019 | Under CQ-155-04 B only: exclude the diagnostician by name | F155-FR-030 | CQ-155-04 |
| F153-FR-058 (the handoff) | The failing output (the digest's marker lines and ids) beside the pointer, inside the cap | F155-FR-053 | CQ-153-14's seam B |
| F153-FR-039 (the report) | No change of text; the rows of P1 are added under their own row | F155-FR-012 | CQ-155-16 |
| F154-FR-016 (the report's reader) | Add the attribution rule: snapshot tasks path, then `phase.started` total, then manifest hash; a file not attributable is named and skipped | F155-FR-013 | none (a delivery) |
| F100 annex E §E.2, §E.3, F100-FR-148 | One stop reason and one blocked reason, versioned; "exactly the 16" becomes 17 | F155-FR-039, -042 | CQ-155-02, CQ-155-03 |
| F100-FR-138 (one critic) | Amended only if the panel is ever built: K = 3 disjoint families, majority among well-formed nonce-bound replies | F155-FR-070 | a future ruling |
| Spec 153 L-5 | Closed by the row of `loop.digest.markerNotOk` | F155-FR-028 | CQ-155-05 |

No other spec is amended. None of these is edited by this spec.

## Clarifications

### Session 2026-12-06 (ruling requests)

`CQ-155-01` was not raised: stage 1 found the constitution baseline right (v3.0.3, the newest engine copy).

The rows marked *Answered (owner, 2026-12-06)* are the owner's recommendation-answers to the ten ruling seeds and to stage 1's questions. A row stays because a closed vocabulary or a requirement changes only by a recorded ruling. Each keeps what the spec does under the other answer.

| Id | Question | Options | Recommended | Status | Anchors |
|---|---|---|---|---|---|
| CQ-155-02 | The cause of the frozen-signature stop (seed 1) | A: a new member of annex E §E.3, `frozen_signature`, exit 2, non-transient, `retryable` false. B: map onto `max_rejects` | A. Under B, the cause sits in the terminal record and nothing else changes | Answered (owner, 2026-12-06): A; no new exit code | VIII; F100-FR-148; T-a; D5 |
| CQ-155-03 | How the run ends when a frozen phase leaves no admissible phase | A: a new blocked reason `frozen-signature` leading to the stop reason of CQ-155-02, exit 2; the phase outcome is `blocked`. B: map onto an existing blocked reason | A. Under B, the ruling names which | Answered (the owner's delegate on the owner's instruction, 2026-12-10): A | annex E §E.2 :149-159; `closed-sets.json` :3940-3951; T-a |
| CQ-155-04 | Does F153-FR-019's "critic-class input" include the diagnostician, which receives the notice in full today? | A: the diagnostician receives failing test ids and exit codes only; both requirements stand. B: amend F153-FR-019 to exclude the diagnostician by name | A. Under B, the notice reaches the diagnostician in full and the amendment is recorded | Answered (the owner's delegate on the owner's instruction, 2026-12-10): A | F153-FR-019, -050; F117-FR-022, -027; F101-FR-020; T-b |
| CQ-155-05 | `not ok ` as a marker prefix (seed 2) | A: a versioned member behind a switch off under `parity`, with a register row (a fix of L-5). B: leave the markers | A. Under B, the section stays empty for `node --test` and the tail carries the lines | Answered (owner, 2026-12-06): A | F105-FR-037; spec 153 :808; C2 |
| CQ-155-06 | The signature source for a gate death (seed 3) | A: amend F101-FR-019 by a versioned row (failing test ids, else the all-tasks fallback). B: keep the fallback | A. Under B, P5 is not built and P3, P4 land without it | Answered (owner, 2026-12-06): A | F101-FR-019, -021; T-c; D7 |
| CQ-155-07 | The slice check and its finding ids (seed 5) | The check: A at launch through the blocker findings, B at task generation only, C not at all. The ids `slice-requires-red-suite`, `slice-artifact-missing`, `slice-oracle-editable`: whether finding ids are a closed set of 107 is unverified | A with the three ids; if they are a closed set, this ruling adds them | Answered (owner, 2026-12-06) for the check: A; the ids: A with the three ids (the owner's delegate on the owner's instruction, 2026-12-10) | F107-FR-040; spec 107 :136; T-e |
| CQ-155-08 | The recording form of the fixture exemption (seed 6) | A: engine rule data under F152-FR-016 and -017, with a register row and a tracked residual risk, not a deviation under XII. B: a deviation under XII. C: refused | A. Under C, `specstride scan` and the corrective block stand and the class is not at zero | Answered (owner, 2026-12-06) on the substance; the form: A (the owner's delegate on the owner's instruction, 2026-12-09) | XII; F152-FR-016 to -018; T-f |
| CQ-155-09 | The register row of the critic quota wait, in the tree (`critic-quota-wait-154`) | A: a row with the ruling for the wait. B: a switch off under `parity`. None was found | A, with the new nonce and session of F155-FR-067 | Answered (the owner's delegate on the owner's instruction, 2026-12-09): A | C22, C23; T-g, T-j |
| CQ-155-10 | Baseline, flaky and out-of-scope marking (seed 4) | A: marks in the notice, the gate unchanged. B: also excluded from the gate's result | A; B is the scoped selection CQ-153-08 A refused | Answered (owner, 2026-12-06): A | CQ-153-08 A; T-d; D8 |
| CQ-155-11 | The critic panel (seed 7) | A: in as an optional cost lever. B: out of the speed path, optional, off | B | Answered (owner, 2026-12-06): B | F100-FR-138; T-h; D8 |
| CQ-155-12 | `specstride report` (seed 8) | A: reads the whole feature inside this feature. B: a fix of its own | A | Answered (owner, 2026-12-06): A | F154-FR-016; C20; D8 |
| CQ-155-13 | Scope (seed 9) | A: one spec for behaviours 1 to 9. B: two (measure-and-stop; the rest) | A | Answered (owner, 2026-12-06) by recommendation: A. The ruling is recorded only by this row; the README holds the answer | D9 |
| CQ-155-14 | The quota bound (seed 10) | A: F127's keys plus a declared bound announced at launch, narrowing before pausing. B: a bound in tokens | A; B is a bound on nothing (M5) | Answered (owner, 2026-12-06): A | F127-FR-024, -033, -036; T-i; D8 |
| CQ-155-15 | The tiers and their gates | A as written (A now; B behind a live trial; C by ruling). B: every story behind the trial | A | Answered (owner, 2026-12-06): A | constraint 25; D8 |
| CQ-155-16 | New event types, fields and closed-set members | A: add, versioned: the frozen-streak and phase-end records, the signature source in the diagnostician's call record, the baseline capture record, the lever call record. Exit codes: none. Stop reasons: the one member of CQ-155-02 | A | Answered (the owner's delegate on the owner's instruction, 2026-12-10): A | VI; XVIII; tension (k) |
| CQ-155-17 | What turns each switch on | A: the trial of F154-FR-018, read by the owner, recorded in the register row. B: default on after build | A | Answered (owner, 2026-12-06): A | XVIII; CQ-154-15; F154-FR-018 |
| CQ-155-18 | Which of 154's `not exercised` fixtures this feature must land first | A: FX-154-PHASES (the declared phase dependency the stop's skip reads). B: none | A. Under B, the stop's skip reads the default of CQ-154-07 A unproven | Answered (the owner's delegate on the owner's instruction, 2026-12-10): A | F154-FR-056, -057; `specs/154-concurrency-and-parallelism/verified.md` :45-48 |
| CQ-155-19 | Is the register-id drift (DV-122 against DV-120) cleared before any row is assigned | A: yes, no row takes an id until the owner reconciles. B: assign provisional ids | A | Answered (owner, 2026-12-06): A; the reconciliation itself is still owed | C27; `docs/ecosystem/consolidation.md` :1019, :1048 |
| CQ-155-20 | The stop's key for a notice without a digest once the digest has landed | A: the bytes of the bare notice, as in the measured record. B: no key; the streak does not grow on such a notice | A. Under B, a digest that cannot be built never freezes | Answered (the owner's delegate on the owner's instruction, 2026-12-10): A | M1; F153-FR-016; constraint 2 |
| CQ-155-21 | Is a flaky-marked failure left out of the stop's key | A: yes; the key is the failing ids that are neither baseline nor flaky. B: flaky stays in the key | A | Answered (the owner's delegate on the owner's instruction, 2026-12-10): A | T-d; F148-FR-016 |
| CQ-155-22 | Version bumps of the changed sets | `stop-reasons.json` and annex E §E.2, §E.3, F100-FR-148: next version with the member. Feature 105's marker vocabulary: next version with the member. F101-FR-019: a versioned row. Each file's current number is read at amendment time | one bump per ruling | Answered (owner, 2026-12-06): with CQ-155-02, -05, -06 | F153-FR-004; tension (k) |
| CQ-155-23 | Is the all-tasks fallback a registered difference from F101-FR-019's `text:` hash | Unverified: no register row was found or excluded | none | **Open (unverified)** | T-c; C6; C27 |
| CQ-155-24 | The default of the diagnostician cap per phase (F155-FR-049): no source states one | A: 3, equal to K, so one phase may see one call per attempt of a 3-attempt streak. B: 1, today's one call per phase on gate deaths, which keeps the as-is count and lets only the bound of F155-FR-020 widen it. C: another finite number | A. Under B, P5 narrows the diagnostician to today's count and its hint reaches fewer new failures | Answered (the owner's delegate on the owner's instruction, 2026-12-10): A | F101-FR-021; M1; constraint 11 |
| CQ-155-25 | The skill path of the slice check (raised at plan; analyze C2) | A: the skill calls the product's slice check. B: the skill carries a copy of the SX table, pinned by hash. C: the skill does nothing and the check is advice on the skill path | A | Answered (the owner's delegate on the owner's instruction, 2026-12-10): A | F155-FR-056; US7 scenario 1; plan.md DQ-2; tasks.md Phase 16 |
| CQ-155-26 | The baseline's tree: one capture per base tree of a phase, or one before every attempt (raised at plan; analyze A1) | A: one capture per base tree of a phase. B: a capture before every attempt, at one gate run per attempt | A | Answered (the owner's delegate on the owner's instruction, 2026-12-10): A | F155-FR-032; plan.md DQ-1; tasks.md T087, T089 |
| CQ-155-27 | The field that declares a test's expected exit code (raised at plan; analyze C1) | A: an optional field of the verification declaration naming the expected exit code, declared by the plan's author. B: no field; SX-1 is never a blocker and phase 4's case stays a warning | A | Answered (the owner's delegate on the owner's instruction, 2026-12-10): A, the field `expectedExit` — the name the plan's author used in every fixture and test of T160 | F155-FR-058; US7 scenario 1; plan.md SX-1; tasks.md T162 |

Counts: 12 rows answered by the owner, 2 answered in part (CQ-155-07, -08), 9 open or unverified (CQ-155-03, -04, -09, -16, -18, -20, -21, -23, -24).

## Constraints carried from stage 1

| # | Constraint | Where |
|---|---|---|
| 1 | The stop approves nothing; the comparison is over durable records, never events | F155-FR-037, -038 |
| 2 | The stop compares failing ids and exit codes, never bytes or a text hash | F155-FR-035, -037 |
| 3 | K defaults to 3; a project file lowers only; the streak is durable; ordinals never restart | F155-FR-036, -043 |
| 4 | A run with an unapproved phase never ends `finished`; blocked with a ruled reason; no exit code | F155-FR-002, -039, -042 |
| 5 | A dependent phase is skipped with its reason | F155-FR-041 |
| 6 | The cause is a versioned member of §E.3 and of §E.2; the phase outcome is existing | F155-FR-039, -042 |
| 7 | Test output enters by the one ingress, redacted, capped, engine-labelled | F155-FR-026, -029 |
| 8 | The notice reaches the proposer only; the diagnostician gets ids and exit codes | F155-FR-030 |
| 9 | `not ok` by versioned ruling and a register row | F155-FR-028 |
| 10 | The gate death's signature is the failing test ids; else the fallback and its event | F155-FR-046 |
| 11 | Diagnostician calls capped, announced, counted, narrowing first; a refused call only warns | F155-FR-049 |
| 12 | The test-id signature feeds the diagnostician only | F155-FR-050 |
| 13 | Marks, never selections | F155-FR-034 |
| 14 | The baseline is captured by the runtime; "not captured"; out of scope from write scopes; pure tables | F155-FR-032, -033 |
| 15 | The slice check is a launch check; no bypass; exit 20; its pass reaches no critic | F155-FR-056 |
| 16 | Only the two deterministic checks refuse; prose is a warning; an undeclared oracle is unchecked | F155-FR-058 to -060 |
| 17 | The exemption is engine rule data, by pattern and path, hashed, with a row and a tracked risk; not a deviation | F155-FR-063, -064 |
| 18 | A capacity reply is classified before any verdict; otherwise MALFORMED; the wait spends nothing | F155-FR-065, -066 |
| 19 | Every re-call mints a new session id and nonce | F155-FR-067 |
| 20 | The bound: finite default, calls and cost, announced, role and run scope, narrowing first, resumable; a project file lowers only | F155-FR-020 to -022 |
| 21 | The panel is not built; what building it needs | F155-FR-069, -070 |
| 22 | Every switch off under `parity`; fields named; deliveries on; no id until the drift is reconciled | F155-FR-001, -045 |
| 23 | The report attributes by a durable record; skips what it cannot; "not derivable"; no forecast, no file | F155-FR-013, -017, -018 |
| 24 | Schemas; pure tables with rule ids in core | F155-FR-003, -008 |
| 25 | The tiers and their gates as the owner decided | F155-FR-011 |

## Assumptions

- Code anchors on `main` @ `2cf13d15`:
  - `packages/cli/src/engine/gate-feedback.ts` :85-115, :145-155;
  - `packages/verification/src/summary/failure-summary.ts` :41-63 (the marker prefixes);
  - `packages/cli/src/engine/run-feature.ts` :4067, :4093-4185, :4127, :5995, :7048-7055, :7089, :8283-8298;
  - `packages/core/src/gate/feedback.ts` :142-171, :512-546;
  - `packages/cli/src/engine/critic-quota.ts` :1-17, :122-150;
  - `packages/cli/src/inspect/select.ts` :153-161; `report.ts` :80-87;
  - `packages/kernel/data/commit-gate/engine-v1.json` :46-55; `packages/kernel/src/redactor/commit-gate-rules.ts` :154-162.
- The switch keys and rule ids marked *proposed* are names of this spec; the register row fixes them. The digest carries no byte cap today and none is added.
- The default of the diagnostician cap is open: CQ-155-24 (no `[NEEDS CLARIFICATION]` marker remains; the question is a ruling row).
- The trial that turns tier B on is one live run of one feature with the tier's switches on, read with the report of P1 and by the owner (the pattern of F154-FR-018).
- The frozen 153 and 152 workspaces stay the replay fixtures of this feature's counts.
- The 16th stop reason is reconciled in the data and the annex (Q27); spec 153 :880's "15" is a stale note.
