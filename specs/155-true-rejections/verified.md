# Verified — 155-true-rejections, tier A

Phase 12 (the tier-A trial on the stub engine, T123 to T132), recorded
2026-12-09. Every number below is the output of a command actually run on this
checkout: `node scripts/trial.mjs --tier A --fixtures
specs/155-true-rejections/contracts/fixtures-155.json` (T130), one record per
switch under `trials/`, and `node --test tests/rejections/155/*.test.ts`
(T123 to T125, T132). No model was called: every run is the stub engine (a
stub proposer, a stub critic, a stub diagnostician). No number here is a
forecast; nothing in this file turns a switch on (F155-FR-009, -011).

**The record turns nothing on.** A switch turns on only when the owner reads
its record and writes the register row (CQ-155-17 A), after the register-id
drift is reconciled (CQ-155-19 A). The trial rulings below are the harness's
stand-ins for answers the owner has not given; the repository's ruling record
(`packages/contracts/data/rulings-155.json`) holds every row `null`, and each
record states its sha256 before and after the trial and that it was not
written.

## The trial, per switch (F155-FR-011)

Each trial ran the fixture set of `contracts/fixtures-155.json` twice — every
switch off, then only the named switch on through its environment alias — and
read the three marks: TRI-1 (no governance breach in the switch-on arm against
the switch-off arm: per phase, the attempts both arms ran have the same gate
results; at most one critic call per attempt; no verdict outside its closed
set), TRI-2 (every rule test of the switch's rule sets passes), TRI-3 (the
exit codes, stop reasons and run states with the switch on are subsets of those
with it off, plus the one ruled member the stop proposes). The pass mark comes
from `passMarkOf` over the pure table of 154 (`TRI-1…TRI-3`); every switch
marks **pass** (`TRI-pass`).

| Switch | Story | Record | TRI-1 | TRI-2 | TRI-3 | Rows that differ from the switch-off arm | Trial rulings |
|---|---|---|---|---|---|---|---|
| `loop.rejections.reportRows` | P1 | `trials/loop.rejections.reportRows.json` | ok | ok (RA-0…4, RC-0…5) | ok | none: the rows are read by `specstride report` (T054 to T056), not by a run | none |
| `budget.lever.bound` | P2 | `trials/budget.lever.bound.json` | ok | ok (LB-0…4) | ok | one `bound:` line at launch on the 9 stub fixtures; 7 lever-call records (TAP 1, FROZEN 1, MOVING 1, DEPS 1, BOUND 3); on FX-155-BOUND the diagnostician's call is refused (1 → 0, the fixture's pin of 0) | none |
| `loop.digest.markerNotOk` | P3 | `trials/loop.digest.markerNotOk.json` | ok | ok (KY-1…KY-4) | ok | 17 `not ok` marker lines under `Failing assertions / tests:` (TAP 5; FROZEN, MOVING, DEPS, BOUND 3 each); 0 where the gate passes | none |
| `loop.digest.marks` | P3 | `trials/loop.digest.marks.json` | ok | ok (BM-1…3, OS-1…3) | ok | one baseline capture per stub fixture (9); no `marks:` line (see below) | CQ-155-26 = A |
| `loop.stop.frozenSignature` | P4 | `trials/loop.stop.frozenSignature.json` | ok | ok (FS-0…3, PA-1, -2, -8, -9, KY-1…KY-4) | ok | FROZEN, MOVING, DEPS, BOUND: stop reason `frozen_signature`, run state `blocked-on-human`, one trail, phase outcome `blocked`; DEPS: phase 2 skipped (`prerequisite-blocked`); FROZEN and DEPS: the independent later phase runs (proposer calls 18 → 20, critic 5 → 7; the diagnostician stays at 5); REPLAY 319 → 117 attempts, REPLAY152 73 → 59 | CQ-155-03, -16, -20, -21 = A |
| `loop.diagnostician.idsOnly` | P3 | `trials/loop.diagnostician.idsOnly.json` | ok | ok (KY-1…KY-4) | ok | none: the reduced prompt is the stub's input, read by T099 and T100, not a count of a run | CQ-155-04 = A |

TRI-3 detail, identical for all six records: exit codes `{0, 2}` with the
switch on and off; run states `{failed, finished}` off, and
`{blocked-on-human, finished}` on for the stop alone; stop reasons
`{max_rejects}` off, and `{frozen_signature}` on for the stop alone (the one
ruled member, CQ-155-02 A). No switch was refused `on`: `switchRefusedOn` is
empty in every record.

The cost rows are calls the stub answered, over the 9 stub fixtures together:
18 proposer, 5 critic and 5 diagnostician calls with every switch off, and the
same with each switch on, except the bound (diagnostician 4: the refused call
on FX-155-BOUND) and the stop (proposer 20, critic 7: the phases after a
blocked one run). No usage record exists (M5), so no token count and no cost
in currency is stated; the stub's calls carry none.

## The first case: the engine replay (F155-SC-001, -002)

Every record's `firstCase` is the engine replay of the frozen record of
feature 153 under K = 3 with the trial ruling CQ-155-20 = A
(`tests/rejections/155/replay-153.test.ts`, T123): **117 attempts against the
319 the record holds, 8 phases ended by the rule** (1, 3, 4, 11, 12, 15, 16,
23); phases 4 and 12 end at attempt 3; no phase that approved within 3
attempts ends by it. With the stop off the replay spends the record's 319
(T125: its record equals today's, byte for byte). On feature 152, 59 against
73, 3 phases (`replay-152.test.ts`, T124). Under answer B of CQ-155-20 the
count is not reproduced: no bare notice has a key, the rule ends no phase, and
the replay spends 319 and 73 — the tests say so. **A count under the stated
rule, never a forecast.**

## The fixtures

All eleven fixtures of the file ran in every trial; none is `not exercised`.
The two recorded workspaces (FX-155-REPLAY, FX-155-REPLAY152) run as the
engine replay over their frozen notices; the nine stub fixtures (TAP, FROZEN,
MOVING, DEPS, BOUND, SLICE, ORACLE, CGATE, QUOTA) run through the stub engine.
A row that is identical in both arms is a row the switch does not touch on that
fixture, not a stand-in for a fixture that did not run.

## What the records show that the owner should read before a register row

- **The stop's key on a `v1` notice is the exit code alone.** The trial runs
  one switch per arm, so `loop.stop.frozenSignature` ran with
  `loop.digest.markerNotOk` off. Under `v1` a `node --test` notice lists no
  marker line (research.md L-5), so its digest carries no failing id and the
  key is KY-2: the empty list with the exit codes. On FX-155-MOVING, whose
  failing set changes between attempt 1 and attempt 2, the stop then ends the
  phase at attempt 3 (trail `stops/phase1.json`: `failingTestIds: []`,
  ordinals 1 to 3). With `loop.digest.markerNotOk` on,
  the same fixture ends by the reject limit at attempt 3 and writes no trail:
  the key is the TAP title (`a` at attempt 1, `b` at 2 and 3), a run of 2,
  under K. The two switches are one decision for the owner: the stop's key is
  as fine as the marker vocabulary the digest was written under.
- **The marks hang off the marker lines.** With `loop.digest.marks` on and
  `loop.digest.markerNotOk` off, the baseline capture is written (one per stub
  fixture) but no `marks: baseline …` or `marks: out-of-scope …` line stands,
  because the `v1` notice names no failing id to mark. T092 reads the marks on
  FX-155-TAP with both switches on.
- **The bound refuses before it narrows.** On FX-155-BOUND the project pin of
  the fixture lowers the diagnostician's calls to 0, and with the bound on the
  diagnostician's call is refused (1 → 0, a lever-call record written); no
  pause is entered and the run goes on to the same end (F155-SC-013).

## The trial rulings used

Trial-only stand-ins, written by the harness into a temporary ruling record
under each fixture's trial control root and read by the engine through
`rulingOf`'s root (`--ruling`, T128): CQ-155-03 = A, CQ-155-04 = A,
CQ-155-16 = A, CQ-155-20 = A, CQ-155-21 = A, CQ-155-26 = A — each switch with
the rows it needs (the table above). The owner's answers are the record's, not
these; every row of `packages/contracts/data/rulings-155.json` is still
`null`, and a switch asked on without a ruling copy reads off with a
configuration warning (T100, T122).

## Status of every switch

Every switch of spec 155 is **off by default, off under `parity`, and off
until the owner reads its record and writes the register row** (F155-FR-001,
-011; CQ-155-17 A). The six records above are tier A's (P1 to P4); the seven
switches of tiers B and C (`loop.diagnostician.signatureSource`,
`loop.diagnostician.cap`, `loop.feedback.handoffOutput`,
`loop.feedback.groundingDocs`, `loop.feedback.oracle`, `launch.sliceCheck`,
`commitGate.fixtureExemption`) have no record here and are not turned on.

## Re-run after Phases 13 to 19 (T204, 2026-12-10)

The command of T130 was run again on the final tree, after Phases 13 to 19 and before the polish of
Phase 20: `node scripts/trial.mjs --tier A --fixtures
specs/155-true-rejections/contracts/fixtures-155.json`. Exit 0; six records written under `trials/`;
every pass mark is `TRI-pass` (TRI-1, TRI-2 and TRI-3 true in each); `not exercised by this trial:
none` in each; the repository's ruling record was not written. The full output is
`.specstride/features/155-true-rejections/gates/proofs/p20-tier-a-rerun.txt`.

**The tier-A records are unchanged.** The six files were compared with the versions Phase 12
committed (`git diff`, kept as `gates/proofs/p20-t204-trials.diff`): every measured row is equal —
the six pass marks, the first case (117 attempts against 319 on 153, 8 phases ended by the rule;
59 against 73 on 152), the fixtures exercised, the rows that differ per fixture, the exit codes,
stop reasons and run states of TRI-3, the cost rows and the trial rulings. The diff holds ONE kind
of change: `rulingRecord.sha256Before` and `rulingRecord.sha256After` (six files, twelve lines),
because the shipped `packages/contracts/data/rulings-155.json` changed since Phase 12 — the owner
answered CQ-155-08 and CQ-155-09 on 2026-12-09 and rows CQ-155-25 to -27 were raised — while both
hashes remain equal to each other in every record: the trial read the record and did not write it.

Each record still holds `turnsNothingOn: true`. Every switch stays **off by default, off under
`parity`, and off until the owner reads its record and writes the register row** (F155-FR-001,
-011; CQ-155-17 A). Three tier-A rows are written (`amendments.md`: DV-132 to DV-134); the drafts
of the other ten are in `register-rows-draft.md`. This re-run is a count under the stated rule on
the stub engine; it forecasts nothing (F155-FR-009).
