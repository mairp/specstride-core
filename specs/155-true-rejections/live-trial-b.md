# The live trial of tier B — as the owner runs it

**Not yet run.** This document is the protocol of tier B's gate and the empty record it fills; it
holds no measurement. It forecasts nothing (F155-FR-009, -011).

Tier B is the moving signature (P5), feedback that repairs (P6) and the slice check (P7), built in
Phases 13 to 16 behind six switches:

| Story | Switches |
|---|---|
| P5 | `loop.diagnostician.signatureSource`, `loop.diagnostician.cap` |
| P6 | `loop.feedback.handoffOutput`, `loop.feedback.groundingDocs`, `loop.feedback.oracle` |
| P7 | `launch.sliceCheck` |

The gate of a tier is "a measurement read and a register row with the owner's ruling" (F155-FR-011;
CQ-155-15 A, CQ-155-17 A). Tier B's read is **one live run of one feature with tier B's switches
on, read with the report of P1 by the owner** — the pattern of F154-FR-018. It adds no exit code,
stop reason or run state, and decides when a story is *turned on*, never whether it is specified:
every story is specified in full.

## What is proven before the live run (stubs and fakes; no model called)

| Proof | Where |
|---|---|
| Two diagnostician calls where the failing set changes once, one where it holds; no gate death carries `all-tasks` where its digest names a failing test (F155-SC-005) | `packages/cli/test/engine/moving-155.test.ts`, `signature-test-ids-155.test.ts` |
| The cap: at the cap no call, no hint, only a warning; nothing pauses | `packages/cli/test/engine/diagnostician-cap-155.test.ts` |
| The handoff holds the digest within the cap; the critic prompt holds the docs excerpt and no digest | `packages/cli/test/engine/handoff-digest-155.test.ts`, `grounding-docs-155.test.ts` |
| A declared oracle's edit halts the run as a changed source; no command is added | `packages/cli/test/engine/oracle-change-155.test.ts`, `packages/pipeline/test/contract/oracle-no-command-155.test.ts` |
| The slice check: 0 model calls, promotion exits 20 on 100 % of the runs (F155-SC-016) | `packages/pipeline/test/contract/slice-*-155.test.ts` |
| With all six on (and the other seven), governance holds and no exit code is added | `tests/rejections/155/governance-final.test.ts`, `no-new-exit-code.test.ts` |

## What the live run is

1. **One feature**, chosen by the owner, not one of the recorded ones (153 and 152 are the frozen
   reads the trial is compared against).
2. **Tier B's six switches asked on** in the user configuration. Three read on today; three refuse
   `on` while their ruling is open, with a configuration warning:
   - `loop.diagnostician.cap` needs **CQ-155-24** (the cap's default: 3, 1 or another finite number);
   - `launch.sliceCheck` needs **CQ-155-07** (the three finding ids) and **CQ-155-27** (the declared
     field, without which that one check records `unchecked`).
   A trial ruling copy (`scripts/trial.mjs --ruling`, T128) stands in only on the stub engine; a
   live run reads the owner's record.
3. **With the report of P1** (`loop.rejections.reportRows`, DV-132) on, so the run reads itself:
   `specstride report --feature <slug>` and `--json` after the run ends.
4. **Beside a control**: the same feature's phases under the frozen read of feature 153 (M2), or a
   run of the owner's choosing with tier B off. The record states which.

## The rows the record must state (F155-SC-011, -012)

The record is written only from what the run left. Each row is a count or a share, or says it
cannot be derived.

| Row | Source | What it states |
|---|---|---|
| **approvals per attempt started** | the report's `share: approvals per attempt started` | the share of the live run and the share of the control; F155-SC-011: it rises by a margin the record names, or it does not — the record states which |
| approvals on the attempt right after a hint | `share: approvals on the attempt right after a hint` | the live share against the frozen read's 19 of 87 (T13: 21.8 % against 9.1 % is the recorded relation, not an expectation) |
| approvals on the attempt right after a critic rejection | `share: approvals on the attempt right after a critic rejection` | the live share against the frozen read's 3 of 16 |
| **window hours per approved phase** | the run's `phase.started` / `phase.ended` events | hours per approved phase, stated against the frozen read (161.0 h over four phases, M2: 32.9 / 33.1 / 44.6 / 50.3 h re-derived) and lower, or the record says they are not (F155-SC-012) |
| source classes per phase | `source classes phase <N>` | gate deaths, critic rejections, MALFORMED, commit-blocked, approved, `unclassified` |
| **red-gate notices carrying a digest** | `notices over the attributed run files` (`red-gate with a digest=`) and `notice: … digest=` | F155-SC-004: the share of red-gate notices that carry a digest in the live run (100 % is the criterion), each notice without one named |
| notices and frozen runs | `notices phase <N>`, `frozen run: phase=<N>` | red-gate notices under 400 bytes, with a digest; the longest run of consecutive equal keys per phase |
| diagnostician calls per phase | the `lever` ledger (`specstride.lever-call/1`) | calls with `signatureSource: test-ids` against `all-tasks`; the calls refused at the cap (DC-3) |
| gate deaths signed by the test ids | the call records and `recovery.unmet-report-fallback` events | F155-SC-005: none carries `all-tasks` where its digest names a failing test |
| the slice check's findings | the launch contract's `sliceCheck` block and findings | each finding with its id, source line and provenance; whether the launch was refused |
| the oracle | the contract's `oracles[]` | the declared hash; whether a changed source halted the run |
| the bound | the launch line and the ledger | calls per attempt within the announced bound (F155-SC-013); no pause before a lever narrowed |
| governance | the events and records | one critic call per judged gate; one approval and one commit per approved phase; no digest, count or history in a critic input (F155-FR-004) |
| run files read and skipped | `totals counted over` and `run file skipped` | the attributed run files, each skipped file with its reason (RA-0…RA-4) |

A row the run cannot give is written `not derivable` with why (F155-FR-007); it is never estimated.

## What the record must not contain

No forecast and no promise of a saving (F155-FR-009): none of the words `faster`, `save`, `speed-up`,
`will`, `percent faster`, `less time`, `shorter` (`tests/rejections/155/wording.test.ts` holds the
list). A number here is a count under a stated rule, a share, a ceiling under stated assumptions, a
cost or an invariant. The replay's 117 against 319 is a count under the stop's rule on a frozen
record, not what the live run does.

## After the read

The owner writes one register row per switch turned on, from `register-rows-draft.md` (rows 6, 8,
9, 10, 11, 12), and applies the amendments those rows need (`amendments-draft.md`). A switch the
read does not favour stays off: its story is specified and built, and nothing else changes
(F155-FR-011).

## The record (to fill)

| Field | Value |
|---|---|
| Feature run | — |
| Date, engine commit | — |
| Switches on (and the rulings they needed) | — |
| The control | — |
| Approvals per attempt started: live / control | — |
| Window hours per approved phase: live / control (161.0 h over four phases, M2) | — |
| F155-SC-011: rose by … / did not rise | — |
| F155-SC-012: lower / not lower | — |
| Rows above, each stated or `not derivable` | — |
| The owner's reading, per switch | — |
| Register rows written | — |
