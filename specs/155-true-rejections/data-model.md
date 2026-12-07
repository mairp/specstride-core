# Data Model: True rejections

Spec: [spec.md](./spec.md) · Plan: [plan.md](./plan.md) · Schemas:
[contracts/schemas/](./contracts/schemas/) (draft 2020-12)

Everything here is **design, not code**. Each entity names its store, its schema (existing or
proposed under `contracts/schemas/`), who writes it, who reads it, and the requirement it serves.
No record adds an exit code, an attempt kind, a kind of rejection, a check condition, a phase
outcome, a run state or a validation class (F155-FR-002). The one stop reason (`frozen_signature`,
CQ-155-02 A) and the one blocked reason (CQ-155-03, open) appear only as proposals in
[contracts/closed-set-deltas.md](./contracts/closed-set-deltas.md). Every new record and field has
a schema and is validated at every boundary (F155-FR-008); every new record, field and event is a
proposal under CQ-155-16 (open) and exists only behind its switch. Every decision is a pure table
with a rule id, recorded before it takes effect (F155-FR-003). A failed part degrades with its
reason (F155-FR-007). Nothing is written under the project's repository by a run, and the report
writes no file.

## D1 — The report's new rows (derived; no store; P1)

**Output schema**: `specstride.report-rows-155/1` (`contracts/schemas/report-rows-155.schema.json`): the shape of the rows as printed, not a stored record.

- **Serves**: F155-FR-012…-018. **Switch**: `loop.rejections.reportRows` (rows); the reader's attribution is a delivery (on).

| Row | Computed from | Rule | FR |
|---|---|---|---|
| run files read, and run files skipped with their reason (`hash-alone`, `unattributable`) | `runs/<id>/snapshot.json`, `phase.started`, the manifest hash, the feature links | RA-0…RA-4 | F155-FR-013 |
| attempts per source class, per run and per phase: `gate-death`, `critic-rejected`, `malformed`, `commit-blocked`, `approved`, `unclassified` | `attempt.ended`, the verdict events, the feedback kind | RC-0…RC-5 | F155-FR-014 |
| notices per run and phase; per notice bytes, lines, digest present | `features/<slug>/feedback/phase<N>.<k>.md` | none (a measure) | F155-FR-015 |
| longest run of consecutive equal keys per phase, first and last ordinal, labelled a count | the notices: `failingTestIdsOf` and exit codes for a digest-bearing notice, bytes for a bare one (no ruling read) | none (F155-FR-016's own rule) | F155-FR-016 |
| shares of named failing tests out of scope, baseline, flaky; "not derivable" where no digest | the notices' marks | BM, OS | F155-FR-017 |
| approvals per attempt started; approvals on the attempt after a hint; after a critic rejection, each labelled a share | events (PR #40's definition) | none | F155-FR-017 |

- **Written by**: nobody (F155-FR-018). A segment figure is printed only with its segment named, never as a feature total.
- Under `parity` the rows are absent; the reader's fix changes only runs the old rule could not attribute.

## D2 — Lever bound (`specstride.lever-bound/1`, new; P2)

- **Serves**: F155-FR-019…-022, -024, -072. **Schema**: `contracts/schemas/lever-bound.schema.json`. **Switch**: `budget.lever.bound`.
- **Store**: the launch record (`configuration.leverBound`, proposed; F107 amendment under CQ-155-16) and the launch line; no separate file.

| Field | Type | Required | Source | FR |
|---|---|---|---|---|
| `schema` | const | yes | the reader | F155-FR-008 |
| `perAttempt` | `{ proposer: 1, critic: ≤1, diagnostician: ≤1 }` call counts | yes | the default layer | F155-FR-021 |
| `levers[]` | `{ key, role, callsPerAttempt, costUsdPerCall \| null }` for each lever that is on | yes (may be empty) | the switches | F155-FR-020, -024 |
| `multiplier` | number ≥ 1, the declared calls against the serial loop's | yes | computed | F155-FR-021, -024 |
| `runBound` | `{ calls, costUsd \| null }` | yes | the default layer; a contract pin or flag may raise; a project file may lower | F155-FR-022 |
| `ruleId` | `LB-0`…`LB-4` | yes | LB | F155-FR-003 |

- Never a token field (F155-FR-022, -072). A cost unknown is `null`, never invented (XI).
- Under `parity`: no line, no record.

## D3 — Lever call record (`specstride.lever-call/1`, new; P2, P5, P8)

- **Serves**: F155-FR-023, -048, -049, -071. **Schema**: `contracts/schemas/lever-call.schema.json`.
- **Store**: the control-plane ledger, a new kind `lever` (proposed under CQ-155-16). One record per critic-class call of this feature: the diagnostician on a new signature, a re-call after a quota wait.

| Field | Type | Required | Source | FR |
|---|---|---|---|---|
| `role` | `diagnostician` \| `critic` | yes | the caller | F155-FR-023 |
| `phase`, `attempt` | integers | yes | the engine | F155-FR-023 |
| `outcome` | `called` \| `refused-cap` \| `refused-bound` \| `failed` \| `quota-recall` | yes | DC, LB | F155-FR-023, -049 |
| `countsAgainst` | `{ cap: n \| null, bound: n \| null }`; a quota re-call holds `0` | yes | DC, LB | F155-FR-023, -066 |
| `signatureSource` | `test-ids` \| `all-tasks` | for the diagnostician | DS | F155-FR-048 |
| `signatureHash` | content hash of the signature | for the diagnostician | DS | F155-FR-048 |
| `ruleId` | the DC or LB rule | yes | the table | F155-FR-003 |

- A quota wait and its re-call spend no count and no budget (F155-FR-066, -071).

## D4 — Notice digest, as derived (`specstride.notice-digest/1`, new; P3)

- **Serves**: F155-FR-025…-029, -031…-035. **Schema**: `contracts/schemas/notice-digest.schema.json`: the structure `failingTestIdsOf` derives from a durable notice; it is not stored. The notice itself is the existing feedback file (`features/<slug>/feedback/phase<N>.<k>.md`), frame of F105-FR-006.

| Field | Type | Required | Source | FR |
|---|---|---|---|---|
| `commands[]` | `{ commandId, exitCode, argv, markerLines[] (≤ 40), markerMore, flaky: [batch, alone] \| null }` | yes | the notice's `### <id> — exit <n>` sections | F155-FR-026, -031 |
| `markerVocabulary` | `v1` \| `v2` | yes | the switch `loop.digest.markerNotOk` | F155-FR-028 |
| `failingTestIds[]` | sorted, without repeats, each as the runner printed it | yes (may be empty) | the marker lines | F155-FR-035 |
| `marks` | per id: `baseline` \| `flaky` \| `out-of-scope` \| `scope not derivable` \| none; and once for the notice: `baseline: not captured` where no capture exists | with `loop.digest.marks` | BM, OS, F148-FR-016 | F155-FR-031…-033 |
| `digestPresent` | boolean (a bare notice has none) | yes | the notice | F155-FR-015 |

- The same notice gives the same structure on every derivation (F155-SC-003). Every line in it passed the one ingress (F155-FR-029); the notice's frame is engine-labelled.
- **Text form of the marks** (in the notice, under each command's section, after the marker lines): `marks: baseline <id>, …`; `marks: out-of-scope <id>, …`; `flaky: [<batch>, <alone>]`; `baseline: not captured`. Never the words "not baseline" (F155-FR-017, -032).

## D5 — Key of a notice (derived; no store; P4)

- **Serves**: F155-FR-035, -037. Derived by `keyOf(notice, marks, rulings)` (KY).

| Case | Key | Rule |
|---|---|---|
| a digest with failing ids | `ids` minus `baseline` (and minus `flaky` under CQ-155-21 A), with the commands' exit codes | KY-1 |
| a digest with no failing id | the empty list with the exit codes of the failed commands | KY-2 |
| a bare notice | under CQ-155-20 A the content hash of its bytes; under B none | KY-3 |
| every id is `baseline` | none | KY-4 |

- Never the digest's text hash, never the bytes of a digest-bearing notice (F155-FR-037).

## D6 — Baseline capture record (`specstride.baseline-capture/1`, new; P3)

- **Serves**: F155-FR-032. **Schema**: `contracts/schemas/baseline-capture.schema.json`. **Switch**: `loop.digest.marks`.
- **Store**: control plane, `features/<slug>/verification/phase<N>.base.json` (proposed logical name `feature:<slug>:verification:phase<N>:base`), beside the attempt records; one per base fingerprint.

| Field | Type | Required | Source | FR |
|---|---|---|---|---|
| `phase` | integer | yes | the engine | F155-FR-032 |
| `baseFingerprint` | the tree-store fingerprint of the phase's base snapshot | yes | the tree store | F155-FR-032 |
| `commands[]` | `{ commandId, exitCode, failingTestIds[] }` | yes | the check runner on the materialized base tree | F155-FR-032 |
| `capturedAt` | ISO time | yes | the runtime | — |
| `ruleId` | `BM-1`…`BM-3` is applied at read; the record holds the capture only | — | — | F155-FR-003 |

- A capture that fails is not written; the read then gives `not captured` (F155-FR-007). The capture runs the phase's declared commands on another tree, before the attempt, through the check runner: it selects nothing and decides nothing (F155-FR-034). Its frequency is CQ-155-26 (A: once per base).

## D7 — Frozen-streak trail (`specstride.frozen-streak/1`, new; P4)

- **Serves**: F155-FR-038…-040, -043, -044. **Schema**: `contracts/schemas/frozen-streak.schema.json`. **Switch**: `loop.stop.frozenSignature`.
- **Store**: control plane, `features/<slug>/stops/phase<N>.json` (proposed logical name `feature:<slug>:stop:phase<N>`), written once when FS-2 fires, before the phase outcome is returned.

| Field | Type | Required | Source | FR |
|---|---|---|---|---|
| `phase` | integer | yes | the engine | F155-FR-040 |
| `key` | `{ failingTestIds[], exitCodes[] }` or `{ bareNoticeHash }` | yes | KY | F155-FR-040 |
| `k` | integer ≥ 1 | yes | the narrowing reader | F155-FR-036 |
| `firstOrdinal`, `lastOrdinal` | integers | yes | the notices | F155-FR-040, -043 |
| `marks` | per failing id | where `loop.digest.marks` is on | D4 | F155-FR-040 |
| `decisions` | const `["amend", "split", "refuse"]` | yes | the rule | F155-FR-040 |
| `trail[]` | one gist line per archived attempt (F101-FR-014's form) | yes | the archive | F155-FR-040 |
| `outcome` | const `blocked` (an existing phase outcome) | yes | FS-2 | F155-FR-038 |
| `stopReason` | the ruled member (`frozen_signature` under CQ-155-02 A) | yes | the ruling record | F155-FR-039 |
| `ruleId` | `FS-2` | yes | FS | F155-FR-003 |

- The streak itself is never stored: it is derived from the notices on every read, so a resume and a relaunch read the same streak, and only `--reset-counts` (which moves the pre-reset records aside, F153-FR-021) sets it aside (F155-FR-043).

## D8 — Phase end and the run's end (existing records; P4)

- **Serves**: F155-FR-038, -039, -041, -042. **Stores**: the existing terminal record and `run.ended`; the existing event `blocked` (`reason`, `needs`).
- The phase outcome is `blocked` (existing member). A skipped dependant is recorded by a proposed event `phase.skipped` (`phase`, `reason: prerequisite-blocked`, `prerequisite`), CQ-155-16; schema `$defs/phaseSkipped` of `contracts/schemas/events-155.schema.json`.
- The run ends `halted` with engine exit 2, stop reason per CQ-155-02 A, blocked reason per CQ-155-03 (open), state `blocked-on-human`, `retryable` false (PA-9).

## D9 — Diagnostician input, reduced (derived; P3)

- **Serves**: F155-FR-030, -075. **Switch**: `loop.diagnostician.idsOnly` (CQ-155-04 gated). No store: the reduction of each gate-death record to `### <commandId> — exit <n>` and its failing ids, one per line, replaces the notice text in the diagnostician's `feedback` and in each `history` entry. Critic and accelerated-attempt inputs are untouched (no critic input holds any of it, F155-SC-008).

## D10 — Slice check record and findings (`specstride.slice-check/1`, new; P7)

- **Serves**: F155-FR-056…-062. **Schema**: `contracts/schemas/slice-check.schema.json`. **Switch**: `launch.sliceCheck`.
- **Store**: the launch contract: findings in the existing `findings[]` (F107's finding shape: `id`, `severity`, `status`, `message`, `source`, `resolution`, `provenance`), and one `sliceCheck` block (proposed under CQ-155-16) holding the per-phase rule ids and the unchecked reasons.

| Finding id (proposed, CQ-155-07) | Severity | Class (F107-FR-040) | Rule |
|---|---|---|---|
| `slice-requires-red-suite` | blocker | `verification-commands` | SX-1 |
| `slice-artifact-missing` | blocker | `open-blocker` | SX-3 |
| `slice-oracle-editable` | blocker | `open-blocker` | SX-4 |
| `slice-requires-red-suite` (prose) | warning, with provenance | — | SX-2 |

- `unchecked` entries (SX-5 no oracle declared; SX-6 model unreadable) refuse nothing and carry their reason (F155-FR-060, -007). A pass reaches no critic input (F155-FR-056).

## D11 — Oracle declaration (`specstride.oracle-declaration/1`, new; P6)

- **Serves**: F155-FR-055, -060. **Schema**: `contracts/schemas/oracle-declaration.schema.json`. **Switch**: `loop.feedback.oracle`.
- **Store**: the launch contract, `oracles[]` (proposed under CQ-155-16), hashed with the contract.

| Field | Type | Required | Source | FR |
|---|---|---|---|---|
| `taskId` | string | yes | the canonical model | F155-FR-055 |
| `path` | repository-relative path | yes | the plan's declaration | F155-FR-055 |
| `expectedSha256` | hash of the declared expected content | yes | computed at derivation from declared data | F155-FR-055 |
| `declaredAt` | the plan's line (`path`, `line`) | yes | the declaration | F155-FR-062 |

- The engine invents no verification command (XIV); a change of `path` during the run halts as a changed source.

## D12 — Fixture exemption rule (engine rule data; P8)

- **Serves**: F155-FR-063, -064. **Store**: `packages/kernel/data/commit-gate/engine-v1.json`, one rule (proposed id `cg-fixture-exempt`), versioned and hashed into the launch contract by F152-FR-017.

| Field | Value |
|---|---|
| `rule` | `cg-fixture-exempt` (proposed) |
| `owner` | `155` |
| `requirement` | `F155-FR-063` |
| `effect` | `exempt` (a new value of the engine's own rule data; a project rule still may only add a block) |
| `shapes` | the `cg-*` rule ids it exempts |
| `paths` | test and fixture path patterns |
| `never` | `registered-secret` |

- The residual risk is in plan.md (P8 design). Its form is CQ-155-08 (open).

## D13 — The ruling record (`specstride.rulings-155/1`, new; every phase with an open row)

- **Serves**: F155-FR-002, -011 and every switch whose behaviour waits on an open row. **Schema**: `contracts/schemas/rulings-155.schema.json`.
- **Store**: `packages/contracts/data/rulings-155.json`, read-only to the engine; written by the owner when a row is answered (with the date). The trial harness may write a temporary copy into a fixture's control root; nothing else writes it.

| Row | Read by | `answer: null` means |
|---|---|---|
| CQ-155-03 | PA-9, the end of a run with a blocked phase | `loop.stop.frozenSignature` refuses `on` |
| CQ-155-04 | `diagnostician-input.ts` | `loop.diagnostician.idsOnly` refuses `on` |
| CQ-155-07 | the SX table's finding ids | `launch.sliceCheck` refuses `on` |
| CQ-155-08 | the exempt rule's form | `commitGate.fixtureExemption` refuses `on` |
| CQ-155-09 | the quota wait's row | the wait's state under `parity` stays unconfirmed |
| CQ-155-16 | every new record, field and event | every switch whose record it names refuses `on` |
| CQ-155-18 | the tier-A trial's dependency fixture | the trial record says the skip read PQ-3's default unproven |
| CQ-155-20 | KY-3 (the stop only; the report's frozen-run rows compare a bare notice's bytes, the form the record was measured in, F155-FR-016) | `loop.stop.frozenSignature` refuses `on` |
| CQ-155-21 | KY-1 | `loop.stop.frozenSignature` refuses `on` |
| CQ-155-24 | DC, the cap's default (`value`) | `loop.diagnostician.cap` refuses `on` |
| CQ-155-25 | the slice check on the skill path | the skill path is not bound |
| CQ-155-26 | the baseline capture's frequency | `loop.digest.marks` refuses `on` |
| CQ-155-27 | SX-1's declared expected exit code | SX-1 is not evaluated: `unchecked` with its reason |

- No switch is ever on under `parity`, whatever the record holds.

## Switches and keys

| Key | Default | `parity` | Proposed register-row fields | FR |
|---|---|---|---|---|
| `loop.rejections.reportRows` | off | absent | the five source-class rows, `unclassified`, the notice rows, the frozen-run rows, the shares | F155-FR-014…-017 |
| `budget.lever.bound` | off | off | the launch line, the lever call record | F155-FR-020…-024 |
| `loop.digest.markerNotOk` | off | off (`v1`) | the `not ok` marker lines | F155-FR-027, -028 |
| `loop.digest.marks` | off | off | the baseline and out-of-scope marks, the baseline capture record | F155-FR-032, -033 |
| `loop.stop.frozenSignature` (+ `.k`, default 3) | off | off | the stop reason line, the phase outcome, the trail, the `phase.skipped` event | F155-FR-036…-045 |
| `loop.diagnostician.signatureSource` | off | off (all-tasks fallback) | the signature source in the call record | F155-FR-046, -048 |
| `loop.diagnostician.idsOnly` | off | as-is | the reduced diagnostician input | F155-FR-030 |
| `loop.diagnostician.cap` | off | off | the cap line at launch, the refused-call warning | F155-FR-049 |
| `loop.feedback.handoffOutput` | off | off | the digest lines in the handoff | F155-FR-053 |
| `loop.feedback.groundingDocs` | off | off | the docs paths in the grounding snapshot | F155-FR-054 |
| `loop.feedback.oracle` | off | off | the oracle declaration and its hash | F155-FR-055 |
| `launch.sliceCheck` | off | off | the three findings and their ids | F155-FR-056…-062 |
| `commitGate.fixtureExemption` | off | off (the block on a fixture) | the engine rule data hashed by F152-FR-017 | F155-FR-063 |

The four deliveries (the digest everywhere, the `flaky` line, the report's reader, the one ingress for new lines) have no switch and stay on. The critic quota wait has no row: CQ-155-09.

## Closed sets touched

All as proposals in [contracts/closed-set-deltas.md](./contracts/closed-set-deltas.md): one stop reason (CQ-155-02 A), one blocked reason (CQ-155-03), the marker vocabulary `v2` (CQ-155-05 A), the signature source (CQ-155-06 A), three finding ids (CQ-155-07), the new records, fields and events (CQ-155-16). No exit code, attempt kind, kind of rejection, check condition, phase outcome, run state or validation class.
