# Register rows — drafts of spec 155 (true rejections)

**Drafts, with no id.** One draft row per switch of the thirteen, in the columns of the divergence
register (`docs/ecosystem/consolidation.md`, section 6.6 "Other intended differences": Id | As-is
behaviour (origin) | New behaviour | Decision behind it | Oracle handling | Owner's ruling). Per
CQ-155-19 A **no row takes an id here**: the owner assigns it when the row is written, after
reconciling the register-id drift (done 2026-12-09: the rows of tier A start at DV-132). Every
output field the row must name is listed, as "Rows of the `parity` profile" (spec.md) and D1 to D12
(data-model.md) name them (F155-FR-001, -045).

Nothing in this file turns a switch on (F155-FR-011). A draft row is what the owner writes AFTER
reading the switch's trial record: tier A's are read and three rows are written
(`amendments.md`: DV-132, DV-133, DV-134); the ten others wait for a ruling or a trial, named in
each row's "waits on".

The state of every row, read on 2026-12-10 from `packages/contracts/data/parity-profile.json` and
`packages/contracts/data/rulings-155.json`:

| Switch | Tier | Register row today | Reads on when asked (shipped record)? | Waits on |
|---|---|---|---|---|
| `loop.rejections.reportRows` | A | **DV-132, written** | yes | nothing |
| `budget.lever.bound` | A | **DV-133, written** | yes | nothing |
| `loop.digest.markerNotOk` | A | **DV-134, written** | yes | nothing |
| `loop.digest.marks` | A | none | no | CQ-155-26 |
| `loop.stop.frozenSignature` | A | none | no | CQ-155-03, -16, -20, -21 |
| `loop.diagnostician.idsOnly` | A | none | no | CQ-155-04 |
| `loop.diagnostician.signatureSource` | B | none | **yes — not gated by its trial** | tier B's live trial (`live-trial-b.md`), read by the owner |
| `loop.diagnostician.cap` | B | none | no | CQ-155-24 (its value) |
| `loop.feedback.handoffOutput` | B | none | **yes — not gated** | tier B's live trial |
| `loop.feedback.groundingDocs` | B | none | **yes — not gated** | tier B's live trial |
| `loop.feedback.oracle` | B | none | **yes — not gated** | tier B's live trial |
| `launch.sliceCheck` | B | none | no | CQ-155-07 (the ids); CQ-155-27 (the declared field) |
| `commitGate.fixtureExemption` | C | none | **yes — not gated** | tier C's live trial (`live-trial-c.md`) and the residual risk (L-1 / L-2) |

The owner should read the four "not gated" rows together: F155-FR-011 makes a tier's gate "a
measurement read and a register row", and the engine holds no mechanism that refuses `on` for a
switch whose ruling rows are all answered. Until the row is written, the discipline is the
register's, not the code's.

---

## The draft rows

Each "Oracle handling" cell follows the three rows tier A wrote: the switch is off under `parity`,
so the as-is path runs and no fixture of the parity oracle is compared differently.

### 1. `loop.rejections.reportRows` — DV-132, WRITTEN 2026-12-09

Final text: `amendments.md` §1 to §3 (row DV-132, the oracle map's entry, the profile row 154).
Output fields: the five source-class rows and `unclassified`, the notice rows, the frozen-run rows,
the actionability shares.

### 2. `budget.lever.bound` — DV-133, WRITTEN 2026-12-09

Final text: `amendments.md` (row DV-133; the profile row 155). Output fields: the launch line, the
lever call record (`specstride.lever-call/1`).

### 3. `loop.digest.markerNotOk` — DV-134, WRITTEN 2026-12-09

Final text: `amendments.md` (row DV-134; the profile row 156; CQ-155-05 A). Output fields: the
`not ok` marker lines.

### 4. `loop.digest.marks` (tier A, P3; waits on CQ-155-26)

| Column | Draft text |
|---|---|
| As-is behaviour (origin) | A red-gate notice names no failing test as failing on the base tree or outside the phase's write scope; no baseline capture exists (the as-is digest of F153-FR-016; `baseline: not captured` is today's only line) |
| New behaviour | With the switch on, the engine captures the phase's base once per base fingerprint (`features/<slug>/verification/phase<N>.base.json`, `specstride.baseline-capture/1`), and the notice marks each named failing test `baseline`, `out-of-scope` or `scope not derivable` (BM-1…BM-3, OS-1…OS-3). The gate's commands, order and exit code are unchanged (F155-SC-007); no mark counts toward any budget and none reaches a critic input (F155-FR-034) |
| Decision behind it | F155-FR-032, -033; CQ-155-10 A, CQ-155-26 A (once per base); T-d of the grounding ledger |
| Oracle handling | **Off** under the `parity` profile (row 157); own tests T083 to T094 of `tasks.md` |
| Owner's ruling | CQ-155-17 A: the trial record `trials/loop.digest.marks.json`, read by the owner. **Open** |

Output fields: the baseline and out-of-scope marks; the baseline capture record.

### 5. `loop.stop.frozenSignature` (with `.k`; tier A, P4; waits on CQ-155-03, -16, -20, -21)

| Column | Draft text |
|---|---|
| As-is behaviour (origin) | A phase whose gate fails on the same failing tests on every attempt runs to the reject limit (`loop.maxRejects`, 3 by default) or, when the limit is raised, without end: phase 4 of feature 153 spent 92 attempts on one notice, phase 12 spent 50 (M1, a count under the stated rule) |
| New behaviour | With the switch on, a phase whose last K gate deaths (K = `loop.stop.frozenSignature.k`, default 3, lowered by a project file and never raised) carry an equal key ends by itself: outcome `blocked`, the trail `features/<slug>/stops/phase<N>.json` (`specstride.frozen-streak/1`), no model call for the phase afterwards, the dependants skipped (`phase.skipped`, `prerequisite-blocked`), the run goes on and ends `blocked-on-human` when no admissible phase remains (engine exit 2; CQ-155-02 A: the stop reason `frozen_signature`) |
| Decision behind it | F155-FR-036 to -045; Principle VIII; CQ-155-02 A; the FS, PA and KY rule sets |
| Oracle handling | **Off** under the `parity` profile (row 158); own tests T102 to T125 of `tasks.md` |
| Owner's ruling | CQ-155-17 A: the trial record `trials/loop.stop.frozenSignature.json` and the replay of 153 (117 against 319, a count). **Open**: CQ-155-03, -16, -20, -21 |

Output fields: the stop reason line, the phase outcome, the trail, the `phase.skipped` event, the
streak record. With it: the amendment of annex E §E.2, §E.3 and F100-FR-148
(`amendments-draft.md`, row 17) and the closed-set delta row 1.

### 6. `loop.diagnostician.signatureSource` (tier B, P5; waits on the live trial)

| Column | Draft text |
|---|---|
| As-is behaviour (origin) | The signature of unmet criteria is the hash of the critic's text or the `all-tasks` fallback, so the diagnostician is called once per phase on gate deaths (every fallback event carries `all-tasks`, T8; F101-FR-019 as delivered) |
| New behaviour | With the switch on, a gate death whose digest holds failing test ids signs by the sorted list of those ids; the diagnostician is called again when the failing set changes, and not when it holds (DS-0…DS-3; F155-SC-005). The call record carries the signature source (`specstride.lever-call/1`, `signatureSource`) |
| Decision behind it | F155-FR-046 to -052; CQ-155-06 A (the owner, 2026-12-06) |
| Oracle handling | **Off** under the `parity` profile (row 159); own tests T133 to T138, T145, T146 |
| Owner's ruling | CQ-155-17 A and F155-FR-011: one live run of one feature with tier B's switches on, read with the report of P1 (`live-trial-b.md`). **Not yet read** |

Output fields: the signature source in the call record.

### 7. `loop.diagnostician.idsOnly` (tier A, P3; waits on CQ-155-04)

| Column | Draft text |
|---|---|
| As-is behaviour (origin) | The diagnostician receives the red-gate notice in full: marker lines, stdout and stderr tails, the stream text (F153-FR-019 does not name it a critic-class input) |
| New behaviour | With the switch on, the diagnostician's prompt and each gate-death entry of its history hold `### <id> — exit <n>` and the failing ids, one per line — no marker line, tail or stream text (F155-FR-030; F155-SC-008: 100 % of the recorded calls) |
| Decision behind it | F155-FR-030; CQ-155-04 A; T-b of the grounding ledger |
| Oracle handling | **Off** under the `parity` profile (row 160); own tests T095 to T101 |
| Owner's ruling | CQ-155-17 A: the trial record `trials/loop.diagnostician.idsOnly.json`. **Open**: CQ-155-04 |

Output fields: the reduced diagnostician input. With it: the amendment of F117-FR-022 and (under
CQ-155-04 B only) F153-FR-019 (`amendments-draft.md`, rows 8 and 13).

### 8. `loop.diagnostician.cap` (with `.calls`; tier B, P5; waits on CQ-155-24)

| Column | Draft text |
|---|---|
| As-is behaviour (origin) | No declared count caps the diagnostician's calls per phase; one call per phase on gate deaths is the practice, and nothing announces it (F101-FR-021: once per signature) |
| New behaviour | With the switch on, the diagnostician's calls per phase are capped by `loop.diagnostician.cap.calls` (the `value` of CQ-155-24's ruling — never a literal; lowered by a project file and never raised), announced at launch as a count and a multiplier; a refused call writes no hint and only warns (DC-1…DC-4) |
| Decision behind it | F155-FR-049 to -051; CQ-155-24 (open: 3, 1 or another finite number) |
| Oracle handling | **Off** under the `parity` profile (row 161); own tests T139 to T143 |
| Owner's ruling | tier B's live trial (`live-trial-b.md`). **Open**: CQ-155-24 — until it holds a value the switch reads off |

Output fields: the cap line at launch, the refused-call warning. With it: the amendment of
F101-FR-021 (`amendments-draft.md`, row 2).

### 9. `loop.feedback.handoffOutput` (tier B, P6; waits on the live trial)

| Column | Draft text |
|---|---|
| As-is behaviour (origin) | The pass handoff carries a pointer to the failing output, not the output (CQ-153-14 A; F153-FR-058) |
| New behaviour | With the switch and the digest on, the handoff of the pass after a red gate holds the notice's marker lines and failing-test ids beside the pointer, cut to the cap: marker lines first, then ids, the pointer always kept (F155-FR-053) |
| Decision behind it | F155-FR-053; CQ-153-14's seam B |
| Oracle handling | **Off** under the `parity` profile (row 162); own tests T147 to T150 |
| Owner's ruling | tier B's live trial (`live-trial-b.md`). **Not yet read** |

Output fields: the digest lines in the handoff. With it: the amendment of F153-FR-058
(`amendments-draft.md`, row 14).

### 10. `loop.feedback.groundingDocs` (tier B, P6; waits on the live trial)

| Column | Draft text |
|---|---|
| As-is behaviour (origin) | The critic's grounding snapshot lists the paths of the plan and the spec; a documentation file a task names is not among them, so the critic may reject for "not shown in the supplied diff" (T12, phase 23) |
| New behaviour | With the switch on, the documentation files the phase's tasks name join the path list after today's paths, under F117-FR-013's cap of 12 and the same budget; no digest or count enters the critic's input (F155-FR-054, -004) |
| Decision behind it | F155-FR-054; CQ-155-16 (the event and field row) |
| Oracle handling | **Off** under the `parity` profile (row 163); own tests T151 to T154 |
| Owner's ruling | tier B's live trial (`live-trial-b.md`). **Not yet read** |

Output fields: the docs paths in the grounding snapshot. With it: the amendment of F117-FR-013
(`amendments-draft.md`, row 7).

### 11. `loop.feedback.oracle` (tier B, P6; waits on the live trial)

| Column | Draft text |
|---|---|
| As-is behaviour (origin) | An expected result lives in the plan's prose; the launch contract pins no oracle, and a proposer that edits it changes nothing the gate compares (T11, phase 11) |
| New behaviour | With the switch on, the plan's oracle declaration gives an `oracles[]` entry of the contract (`specstride.oracle-declaration/1`: the path, the expected content's hash, the source line); each oracle path joins the declared sources, so an edit by the proposer halts the run as a changed source (F155-FR-055). No verification command is added (XIV) |
| Decision behind it | F155-FR-055; CQ-155-16 |
| Oracle handling | **Off** under the `parity` profile (row 164); own tests T155 to T159 |
| Owner's ruling | tier B's live trial (`live-trial-b.md`). **Not yet read** |

Output fields: the oracle declaration and its hash in the contract. With it: the launch-contract
fields of `closed-set-deltas.md` row 11 (`oracles[]` is not yet among the composed schema's
properties — `amendments-draft.md`, row 19).

### 12. `launch.sliceCheck` (tier B, P7; waits on CQ-155-07 and CQ-155-27)

| Column | Draft text |
|---|---|
| As-is behaviour (origin) | A slice that cannot pass is found at attempt 1 and paid for until a human amends it: phase 4 of feature 153 spent 92 attempts on a slice that ordered failing tests against a gate that requires exit 0 (T10); phase 23 depended on artifacts that did not exist (T12) |
| New behaviour | With the switch on, the completion of the launch contract runs the slice check over every phase and appends its findings with their source lines and provenance (`slice-requires-red-suite`, `slice-artifact-missing`, `slice-oracle-editable`: the ids of CQ-155-07's ruling) and the `sliceCheck` block (`specstride.slice-check/1`); a prose-only finding is a warning; the dry run prints every finding and stops; validation exits 20 and the contract stays a draft; no comment, pin or profile clears a blocker (F155-FR-056 to -062) |
| Decision behind it | F155-FR-056 to -062; CQ-155-07 A for the check; XV, XIX |
| Oracle handling | **Off** under the `parity` profile (row 165); own tests T160 to T171 |
| Owner's ruling | tier B's live trial (`live-trial-b.md`). **Open**: CQ-155-07's ids (is a finding id a closed set of 107?); CQ-155-27 (the declared field: `unchecked` until named) |

Output fields: the three findings and their ids. With it: the amendment of F107
(`amendments-draft.md`, row 6).

### 13. `commitGate.fixtureExemption` (tier C, P8; waits on the live trial and the tracked risk)

| Column | Draft text |
|---|---|
| As-is behaviour (origin) | The commit gate blocks a `cg-*` shape wherever it stands: 4 of 4 blocks in feature 153 and 4 of 5 in feature 152 hit test or fixture data (T4; F152-FR-016 to -018) |
| New behaviour | With the switch on, the engine rule `cg-fixture-exempt` (rule data `packages/kernel/data/commit-gate/engine-v1.json`, hashed by F152-FR-017) exempts a `cg-*` shape under a test or fixture path; the same shape under `src/` and a registered secret under a test path are blocked (FE-1…FE-3). A project rule may still only add a block. `specstride scan` reports the hit whatever the switch |
| Decision behind it | F155-FR-063, -064; CQ-155-08 A (substance 2026-12-06, form A 2026-12-09) |
| Oracle handling | **Off** under the `parity` profile (row 166; a fixture hit is blocked there); own tests T172 to T177 |
| Owner's ruling | tier C's gate: fake first (FX-155-CGATE), then the live trial (`live-trial-c.md`), F155-SC-006 at zero. **Not yet read** |

Output fields: the engine rule data hashed by F152-FR-017. With it: the amendment of F152-FR-016
and -017 (`amendments-draft.md`, row 11), closed-set delta row 12, and the residual risk tracked as
L-1 / L-2 (`residual-risks.md`).

---

## Not switches, rows the owner already holds or owes

- **The critic quota wait** — in the tree as `critic-quota-wait-154`; ruled by **CQ-155-09 A**
  (2026-12-09): a row with the ruling for the wait, with the new session id and nonce of every
  re-call (F155-FR-067). Under `parity` the wait runs only as that row rules.
- **The critic panel** — not built, no switch, no row (CQ-155-11 B; F100-FR-138 is amended only if
  the owner ever rules it in).

## The map of the oracle

One entry per written row goes to `packages/oracle/data/register-map.json` (`handling: ["off"]`,
`rules: []`, `families: []`), as tier A's three did. Ten entries wait with their rows.
