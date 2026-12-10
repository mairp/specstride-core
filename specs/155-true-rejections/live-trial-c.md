# The live trial of tier C — fake first, then live

**The fake half is done and green; the live half is not yet run.** This document holds the protocol
of tier C's gate and the empty record it fills. It holds no live measurement and forecasts nothing
(F155-FR-009, -011).

Tier C closes the two false-rejection classes (P8, US8), built in Phases 17 and 18:

| Class | The false rejection | What closes it | Switch or row |
|---|---|---|---|
| 1 | A commit-gate block on a test or fixture file: 4 of 4 blocks in feature 153 and 4 of 5 in feature 152 hit test or fixture data (T4) | The engine rule `cg-fixture-exempt` exempts a `cg-*` shape under a test or fixture path; the same shape under `src/` and a registered secret under a test path stay blocked (FE-1…FE-3) | `commitGate.fixtureExemption` (CQ-155-08 A) |
| 2 | A capacity reply scored as a verdict: one quota line counted as a rejection (T5) | The reply is classified before any verdict is looked for; the wait is a pause that spends no count and no budget; every re-call mints a new session id and a new nonce (F155-FR-065 to -067) | the register row `critic-quota-wait-154` (CQ-155-09 A) |

F155-FR-068: "Both classes MUST be proven by a fake first and then by a live trial; the trial is
tier C's gate." F155-SC-006: "In a live trial, the two false classes occur zero times."

## 1. The fake half (done; no model called)

| Class | Fixture | Proof | Result |
|---|---|---|---|
| 1 | FX-155-CGATE (`tests/fixtures/155/cgate/`) | `packages/kernel/test/commit-gate-exempt-155.test.ts` (FE-1…FE-3 over the kernel's own `scanCommitFiles`), `commit-gate-project-155.test.ts` (a project rule may still only add a block), `commit-gate-hash-155.test.ts` (the rule data's hash is pinned by F152-FR-017) | 4/4, 5/5, 4/4 |
| 1 | FX-155-CGATE | `packages/cli/test/engine/commit-gate-exempt-155.test.ts`: the approval commit is not blocked by the shape under a test path (exit 0, the run record pins the rule-data hash); `specstride scan` still reports it; off, the commit is blocked; a registered secret is blocked | 6/6 |
| 2 | FX-155-QUOTA (`tests/fixtures/155/quota/`) | `packages/cli/test/engine/critic-quota-wait-155.test.ts`: the quota line is classified first, the run pauses and spends nothing, the re-call's lever record counts 0 | 2/2 |
| 2 | FX-155-QUOTA | `critic-quota-recall-155.test.ts`: the re-call carries a new session id and a new nonce, and the prompt rebuilt for that nonce | 3/3 |
| 2 | FX-155-QUOTA | `critic-quota-malformed-155.test.ts`: an unrecognised reply, and a reply after the wait ceiling, are MALFORMED and count as rejected | 3/3 |
| both | every configuration | `tests/inertness/155/quota-wait-parity.test.ts` (under `parity` the wait follows the row of CQ-155-09), `one-critic.test.ts`, `tests/rejections/155/no-new-exit-code.test.ts` | 5/5, 21/21, 12/12 |

Run them:

```bash
node tests/isolate.ts node --test packages/kernel/test/commit-gate-exempt-155.test.ts packages/kernel/test/commit-gate-project-155.test.ts packages/kernel/test/commit-gate-hash-155.test.ts
node tests/isolate.ts node --test packages/cli/test/engine/commit-gate-exempt-155.test.ts packages/cli/test/engine/critic-quota-wait-155.test.ts packages/cli/test/engine/critic-quota-recall-155.test.ts packages/cli/test/engine/critic-quota-malformed-155.test.ts
node tests/isolate.ts node --test tests/inertness/155/quota-wait-parity.test.ts tests/inertness/155/one-critic.test.ts
```

## 2. The live half (not yet run)

**One live run of one feature** the owner chooses, with `commitGate.fixtureExemption` asked on and
the quota wait as its row rules (CQ-155-09 A is answered in the shipped record:
`packages/contracts/data/rulings-155.json`). The fixture exemption reads on today when asked; the
owner turns it on only after this read (CQ-155-17 A).

The live run may show neither class (no fixture-shaped commit, no quota line). Then the record
states exactly that — "zero occurrences, none occasioned" — and the proof of the classes stays the
fake half's. A zero the run never had the occasion to produce is written as such, never as a pass
the run earned.

## 3. The rows the record must state

Each from what the run left (`git`, the events, the control plane's records); a row the run cannot
give is `not derivable` with why.

| Row | Source | What it states |
|---|---|---|
| **commit-gate blocks on a test or fixture file** | `commit_gate.ended` events, the commit-gate records, the run's `commits_blocked` | the count: F155-SC-006 asks zero. For each block: the file, its path class (test / fixture / source), the rule, and whether the exemption was on |
| `specstride scan` over the committed tree | the command's own output | every hit it reports under a test path (the residual risk's backstop): the count and the rule |
| registered secrets under a test path | the scan and the gate | blocked or not; F152-FR-010's corrective block where one stands |
| **capacity replies scored as a verdict** | `critic.call` events, `run.paused` / `run.resumed` of kind `quota_window`, the `lever` ledger | the count of quota lines the critic answered, and how each ended: waited and re-called (a new session id and nonce per re-call), MALFORMED after the ceiling, or scored a verdict — F155-SC-006 asks zero of the last |
| what the waits spent | the ledger and the usage records | `countsAgainst {cap: 0, bound: 0}` on every re-call's record; the tokens and the cost of the waits, or `not derivable` where no usage record exists (M5) |
| the run's end | the terminal record | the exit code (a member of `packages/contracts/data/exit-codes.json`), the stop reason, the run state |
| governance | the events and records | one critic call per judged gate after the wait; one approval and one commit per approved phase |

## 4. The residual risk, stated with the record (F155-FR-064)

The exemption leaves one class open: a real credential echoed by the proposer's harness into a
file under a test path passes the gate. It is tracked in `residual-risks.md` in the form of spec
153's L-1 and L-2, and the live record states every `specstride scan` hit of that shape.

## 5. After the read

The owner writes the register row of `commitGate.fixtureExemption`
(`register-rows-draft.md`, row 13), applies the amendment of F152-FR-016 and -017
(`amendments-draft.md`, row 11), and carries the residual risk as a tracked limitation. The quota
wait's row (`critic-quota-wait-154`) is confirmed by the same reading or stays as it is.

## 6. The record (to fill)

| Field | Value |
|---|---|
| Feature run | — |
| Date, engine commit | — |
| `commitGate.fixtureExemption` on? | — |
| Commit-gate blocks on a test or fixture file | — (F155-SC-006: zero, or the count) |
| Occasioned? (a fixture-shaped commit occurred: yes / no) | — |
| `specstride scan` hits under a test path | — |
| Capacity replies: waited / MALFORMED / scored a verdict | — (F155-SC-006: the last is zero, or the count) |
| What the waits spent | — |
| The run's end | — |
| The owner's reading | — |
| Register row written | — |
