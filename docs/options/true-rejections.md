# The option `true rejections`

**Feature 155.** Thirteen switches that make every rejection the loop hands back **true and
actionable**: the failure is named from attempt 1, the loop stops digging when the failure does not
move, and a slice that cannot pass is refused before the first attempt. The feature is built in
three tiers the owner fixed (F155-FR-011): **tier A** (measure, bound, name the failure, the frozen
stop), **tier B** (the moving signature, feedback that repairs, the slice check) and **tier C** (the
two false-rejection classes).

**Every switch is off by default and off under the `parity` profile** (F155-FR-001), and **none is
on in this checkout**: `packages/contracts/data/parity-profile.json` holds the 13 rows (numbers 154
to 166), each `default: off`, `parity: off`. A switch turns on only by a row of the divergence
register with the owner's ruling (CQ-155-17 A), after the trial that is its tier's gate.

This document promises no saving. Every number below is a count under a stated rule, a share, a
ceiling under stated assumptions or an invariant (F155-FR-009). The measured record is
`specs/155-true-rejections/verified.md`; the fixtures and commands are
`specs/155-true-rejections/quickstart.md`.

Sources: `specs/155-true-rejections/spec.md` (the requirements F155-FR-001 to -076, "Rows of the
`parity` profile", "Clarifications"), `specs/155-true-rejections/plan.md`, `data-model.md`,
`specs/155-true-rejections/register-rows-draft.md`, `amendments-draft.md`, `residual-risks.md`.

---

## 1. The thirteen switches

**Default** and **`parity`** are the register's values. **Reads on today?** is what the engine does
when a consumer asks the switch on at the user layer with the ruling record as shipped
(`packages/contracts/data/rulings-155.json`): `on`, or `off` with a configuration warning naming
the open ruling (F155-FR-011). **Ruling it waits on** is the Clarifications row of the spec;
**Register row** is the row that turns it on (T192 drafts one per switch; none takes an id before
the owner's reconciliation, CQ-155-19 A).

| # | Switch | Tier | Default | `parity` | Reads on today? | Ruling it waits on | Register row it needs |
|---|---|---|---|---|---|---|---|
| 1 | `loop.rejections.reportRows` | A · P1 | off | off | **on** | none open (CQ-155-12 A: the report reads the whole feature) | **DV-132, written** (`specs/155-true-rejections/amendments.md`) |
| 2 | `budget.lever.bound` (with `budget.lever.bound.diagnosticianCalls`) | A · P2 | off | off | **on** | none open (CQ-155-14 A) | **DV-133, written** |
| 3 | `loop.digest.markerNotOk` | A · P3 | off | off | **on** | none open (CQ-155-05 A, the owner) | **DV-134, written** |
| 4 | `loop.digest.marks` | A · P3 | off | off | off | **CQ-155-26** (once per base) — open | a draft row (no id) |
| 5 | `loop.stop.frozenSignature` (with `loop.stop.frozenSignature.k`) | A · P4 | off | off | off | **CQ-155-03, -16, -20, -21** — open (CQ-155-02 A, answered) | a draft row (no id) |
| 6 | `loop.diagnostician.signatureSource` | B · P5 | off | off | **on** | none open to read (CQ-155-06 A); tier B's live trial | a draft row (no id), after `live-trial-b.md` is read |
| 7 | `loop.diagnostician.idsOnly` | A · P3 | off | off | off | **CQ-155-04** — open | a draft row (no id) |
| 8 | `loop.diagnostician.cap` (with `loop.diagnostician.cap.calls`) | B · P5 | off | off | off | **CQ-155-24** (the cap's default) — open: no value, so the switch reads off | a draft row (no id) |
| 9 | `loop.feedback.handoffOutput` | B · P6 | off | off | **on** | none open; tier B's live trial | a draft row (no id) |
| 10 | `loop.feedback.groundingDocs` | B · P6 | off | off | **on** | none open; tier B's live trial | a draft row (no id) |
| 11 | `loop.feedback.oracle` | B · P6 | off | off | **on** | none open; tier B's live trial | a draft row (no id) |
| 12 | `launch.sliceCheck` | B · P7 | off | off | off | **CQ-155-07**, the finding ids — open (CQ-155-27 names the declared field: open, that check records `unchecked`) | a draft row (no id) |
| 13 | `commitGate.fixtureExemption` | C · P8 | off | off | **on** | none open (CQ-155-08 A, answered 2026-12-09) | a draft row (no id), with the residual risk tracked |

Two rows of the spec's table are not switches: **the critic quota wait** is in the tree as the
register row `critic-quota-wait-154` and is ruled by **CQ-155-09 A** (answered 2026-12-09: under
`parity` the wait runs as its row rules); **the critic panel** is not built and has no switch
(CQ-155-11 B; `tests/inertness/155/one-critic.test.ts` is its guard).

Four deliveries stay on as their own rows rule (row 126 and before): the digest on every gate death
(F153-FR-016), the `flaky` line (F148-FR-016), the report's reader (F154-FR-016) and the one
ingress. They are not switches of this feature and ask nothing of the owner.

## 2. What each switch changes when it is on

| Switch | Output fields (what the register row names) | Rule ids |
|---|---|---|
| `loop.rejections.reportRows` | the five source-class rows and `unclassified`, the notice rows, the frozen-run rows, the actionability shares (as printed by `specstride report`, terse and `--json`) | RC-0…RC-5 |
| `budget.lever.bound` | the launch line `bound: …`, the lever call record (`specstride.lever-call/1`) | LB-0…LB-4 |
| `loop.digest.markerNotOk` | the `not ok ` marker lines under `Failing assertions / tests:` (vocabulary `v2`, at most 40) | — |
| `loop.digest.marks` | the baseline and out-of-scope marks, the baseline capture record (`specstride.baseline-capture/1`) | BM-1…BM-3, OS-1…OS-3 |
| `loop.stop.frozenSignature` | the stop reason line, the phase outcome `blocked`, the trail (`specstride.frozen-streak/1`), the `phase.skipped` event | FS-0…FS-3, PA-1, -2, -8, -9, KY-1…KY-4 |
| `loop.diagnostician.signatureSource` | the signature source in the call record | DS-0…DS-3 |
| `loop.diagnostician.idsOnly` | the reduced diagnostician input (ids and exit codes only) | — |
| `loop.diagnostician.cap` | the cap line at launch, the refused-call warning | DC-1…DC-4 |
| `loop.feedback.handoffOutput` | the digest lines in the handoff | — |
| `loop.feedback.groundingDocs` | the docs paths in the grounding snapshot (under the cap of 12) | — |
| `loop.feedback.oracle` | the oracle declaration and its hash in the contract (`specstride.oracle-declaration/1`) | — |
| `launch.sliceCheck` | the three findings and their ids, the `sliceCheck` block (`specstride.slice-check/1`) | SX-0…SX-6 |
| `commitGate.fixtureExemption` | the engine rule `cg-fixture-exempt`, hashed by F152-FR-017 | FE-1…FE-3 |

Every decision is a pure table with a rule id (F155-FR-003); no model classifies a rejection
(F155-FR-005); nothing in the feature approves (F155-FR-004).

## 3. How a value is narrowed

`loop.stop.frozenSignature.k` (default 3), `loop.diagnostician.cap.calls` (the `value` of
CQ-155-24's ruling, no literal) and `budget.lever.bound.diagnosticianCalls` (default 1, the serial
loop's count) are read through one narrowing reader: the value in force is the default's, the
ruling's or the consumer's pin, **lowered by a project file and never raised** (F155-FR-010). A
project file that raises one is ignored with a warning; a slice blocker is cleared by no comment,
pin or profile (`tests/rejections/155/narrowing.test.ts`).

## 4. Before you switch one on

1. Read the switch's trial record: tier A's under `specs/155-true-rejections/trials/` and
   `verified.md`; tier B's in `live-trial-b.md` (one live run, read by the owner); tier C's in
   `live-trial-c.md` (fake first, then live).
2. Rule the row the switch waits on, if any is open (column "Ruling it waits on"). The engine
   answers `off` with a warning until then.
3. Write the register row from the draft of `register-rows-draft.md`, with the id the owner
   assigns (CQ-155-19 A) and the output fields of §2.
4. Apply the amendment of `amendments-draft.md` the row needs (a stop reason, a blocked reason,
   event types and record fields: CQ-155-16).
5. Run `specstride doctor` and `launch --dry-run`. With the bound or the cap on, both print the
   count and the multiplier as a ceiling before any cost; with the slice check on and a blocker
   open, the dry run prints every finding with its source line and stops.

Run the stub trial yourself (no model is called):

```bash
node scripts/trial.mjs --tier A --fixtures specs/155-true-rejections/contracts/fixtures-155.json --out /tmp/trials-155
```

## 5. What stays the same with every switch on

- **The gate.** The verification gate runs every declared command, in order, on every attempt, and
  selects nothing; its exit codes equal the run's with every switch off
  (`tests/rejections/155/governance-final.test.ts`).
- **The critic.** One call per judged gate, after the gate passed; the verdict is bound to the
  call's nonce; the critic's input holds no digest, no count and no history; one approval and one
  commit per approved phase.
- **The exit codes.** None is added: the engine's codes on every fixture with every switch on are
  members of `packages/contracts/data/exit-codes.json` (`tests/rejections/155/no-new-exit-code.test.ts`).
- **`parity`.** No file, event or call of the feature exists under the profile
  (`tests/inertness/155/parity.test.ts`).

## 6. A failed part degrades

A digest that cannot be built keeps the frame and the placeholder; a baseline not captured prints
`not captured`; a report row that cannot be derived prints `not derivable`; a slice check that
cannot read the model records `unchecked`. None stops a run (F155-FR-007;
`tests/rejections/155/degrade.test.ts`).

## 7. The risks the owner carries

The fixture exemption leaves one class open — a real credential echoed by the proposer's harness
into a file under a test path — tracked as L-1 / L-2 in the form of spec 153
(`specs/155-true-rejections/residual-risks.md`). `specstride scan` reports the hit whatever the
switch. The stop's key is as fine as the marker vocabulary the digest was written under: with
`loop.digest.markerNotOk` off, a `node --test` notice names no failing test, and the key is the
exit code alone (`verified.md`, "What the records show").
