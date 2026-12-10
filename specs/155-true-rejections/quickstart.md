# Quickstart: 155-true-rejections

How to see each tier of feature 155 work on a fixture, and how to read the result. Every
command here runs on fixtures with stub agents: **no model is called** (XII), so tier A's trial
costs no quota. The fixtures are in [contracts/fixtures-155.json](contracts/fixtures-155.json);
the records they produce are in [data-model.md](data-model.md); the rules in
[plan.md](plan.md) "Rule-id sets". The precedent is `specs/154-concurrency-and-parallelism/verified.md`
and `scripts/trial.mjs`.

**Prerequisites**: Node.js 22 or later; `scripts/trial.mjs` with the `--case`, `--tier` and `--ruling` options of T126 to T128 (and `--switch`, `--fixtures`, `--seed`, `--out`); `mkdir -p /tmp/trials-155` before a `--case` run; the repository built (`npm run build`); nothing else
running the full suite on the host (the suite is never run beside a live run). Every switch of
this feature is off by default and off under `parity`; the trial turns one on at a time through
its environment alias.

## Tier A — the trial on the stub engine (Phases 3 to 12)

### 1. The recorded read of feature 153 (P1; FX-155-REPLAY)

```bash
node packages/cli/bin/specstride report --workdir <a workdir whose control root is a copy of recorded-153-workspace> --feature 153-loop-feedback-speed
# the test of T042 opens the copy directly as the control plane
# then again with `loop.rejections.reportRows` on through its environment alias (annex K §K.8; the name is fixed with the parity row, T009)
```

Expected (F155-SC-014, -015):

- The first command (rows off, the reader's fix on as a delivery): 336 attempt records over 319 unique attempts, the run files read, and each skipped file named with its reason (`hash-alone` or `unattributable`); 0 files attributed by hash alone.
- The second adds the rows: 227 gate deaths, 58 critic rejections, 1 MALFORMED, 4 commit-blocked, 29 approved, and an `unclassified` count; 227 red-gate notices, 219 under 400 bytes, 8 with a digest; frozen runs: phase 4 at 92, phase 12 at 50, each labelled a count; shares: 10 of 25 named tests in scope on the sample of 8, "not derivable" for the bare notices, never "not baseline".
- No file written (`git status` and the workspace's `ls -R` unchanged); no forecast printed.


**Real output (2026-12-10, this checkout)** — `gates/proofs/p20-quickstart-step1.txt` under `.specstride/features/155-true-rejections/`, whose path each block names:

```text
### rows off: exit 0 lines 112
totals counted over: 31 attributed run files of 153-loop-feedback-speed, 3 skipped
source classes over the attributed run files (rule RC): gate-death=227, critic-rejected=58, malformed=1, commit-blocked=4, approved=29, unclassified=0
notices over the attributed run files: notices=290, red-gate=227, red-gate under 400 bytes=219, red-gate with a digest=8
frozen run: phase=4 length=92 first=1 last=92 compared-by=bytes (count)
frozen run: phase=12 length=50 first=1 last=50 compared-by=bytes (count)
share: named failing tests in scope, on the 8 digest-bearing notices: 10 of 25
share: named failing tests not in scope, on the 8 digest-bearing notices: 15 of 25
share: named failing tests out of scope, on the 8 digest-bearing notices: 13 of 25
share: named failing tests scope not derivable, on the 8 digest-bearing notices: 2 of 25
share: named failing tests baseline, on the 8 digest-bearing notices: not derivable
share: named failing tests flaky, on the 8 digest-bearing notices: 0 of 25
share: named failing tests out of scope of the bare notices, on the 219 bare red-gate notices: not derivable
share: named failing tests baseline of the bare notices, on the 219 bare red-gate notices: not derivable
share: named failing tests flaky of the bare notices, on the 219 bare red-gate notices: not derivable
share: approvals per attempt started: 29 of 336
share: approvals on the attempt right after a hint: 19 of 87
share: approvals on the attempt right after a critic rejection: 3 of 16
### json: exit 0 ["schema","feature","runFiles","classes","notices","frozenRuns","shares"] not derivable: 5
```

### 2. The bound (P2; FX-155-BOUND)

The stub engine, with only `budget.lever.bound` on (no model is called; `--out` keeps the one-fixture
record out of `trials/`, where the tier-A records of step 6 stand). Every `--case` command below writes
to `/tmp/trials-155` (make it first); the real output quoted under each was recorded on 2026-12-10 with
the same command and `--out .specstride/features/155-true-rejections/scratch/p20/cases`, which is why
those lines name that directory:

```bash
node scripts/trial.mjs --switch budget.lever.bound --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-BOUND --out /tmp/trials-155
```

The launch and the dry run print the same line from the same record (T065, on the contract path):

```bash
node packages/cli/bin/specstride launch --dry-run   # in a work dir that holds a promoted launch contract
```

Expected (F155-FR-021, F155-SC-013): with the switch off no bound line is printed; with it on the launch and the
dry run print `bound: per attempt 1 proposer pass, ≤1 critic completion, ≤1 diagnostician call on a rejected attempt; multiplier 1`
— the diagnostician's count is the value in force: the default 1, lowered by the fixture's own pin to 0 (F155-FR-022). A
project file that raises the bound is ignored with a warning; one that lowers it is used.


**Real output — the `launch --dry-run` of the earlier text of this step, on the fixture as it stands (it holds no launch contract, so the front door refuses before any line)** — `gates/proofs/` under `.specstride/features/155-true-rejections/`, whose path each block names:

```text
[SPECSTRIDE-REFUSE] action=launch reason=no-contract next="contract derive"
next: contract derive
exit=20
[SPECSTRIDE-REFUSE] action=launch reason=no-contract next="contract derive"
next: contract derive
exit=20
```
`gates/proofs/p20-quickstart-run.txt`, lines 1–8.


**Real output — the trial command above (`--out` naming a directory of this phase's scratch)** — `gates/proofs/` under `.specstride/features/155-true-rejections/`, whose path each block names:

```text
trial.mjs: wrote .specstride/features/155-true-rejections/scratch/p20/cases/budget.lever.bound.json
  pass mark: pass (TRI-pass: TRI-1 true, TRI-2 true, TRI-3 true)
  first case: 117 attempts against 319 under the rule (K = 3), 8 phases ended by it — a count, never a forecast
  trial rulings: none; the repository's ruling record was not written
  not exercised by this trial: FX-155-REPLAY, FX-155-REPLAY152, FX-155-TAP, FX-155-FROZEN, FX-155-MOVING, FX-155-DEPS, FX-155-SLICE, FX-155-ORACLE, FX-155-CGATE, FX-155-QUOTA
exit=0
```
`gates/proofs/p20-quickstart-cases.txt`, lines 1–7.


**Real output — the line at launch, with every switch of the feature on under trial rulings (the bound on; the cap line beside it)** — `gates/proofs/` under `.specstride/features/155-true-rejections/`, whose path each block names:

```text
diagnostician cap: at most 3 calls per phase; multiplier 3 against the serial loop's 1
bound: per attempt 1 proposer pass, ≤1 critic completion, ≤1 diagnostician call on a rejected attempt; multiplier 1; run ≤90 calls, cost unknown
```
`gates/proofs/p20-all-switches-on.log`, the `bound` run (one pair per phase it started).

### 3. The failure named (P3; FX-155-TAP)

```bash
node scripts/trial.mjs --switch loop.digest.markerNotOk --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-TAP --out /tmp/trials-155
node scripts/trial.mjs --ruling CQ-155-26=A --switch loop.digest.marks --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-TAP --out /tmp/trials-155
```

Expected (F155-SC-003, -004, -007, -008):

- Attempt 1's red-gate notice carries the digest: per failed command the exit code, the argv, the marker lines under `Failing assertions / tests:` (the `not ok` lines with the first switch on; at most 40), the tails, the `flaky: [a, b]` line where F148-FR-016 set it.
- With the marks on: `marks: baseline …` for the test failing on the base tree, `marks: out-of-scope …` for the one outside every write scope; `baseline: not captured` where no capture was made.
- The gate's argv, order and exit code are identical in both arms (the trial's TRI-3 and the governance guard).
- The diagnostician input holds no marker line, tail or stream text only with `loop.diagnostician.idsOnly` on, which stays inert until CQ-155-04 is answered.


**Real output (2026-12-10, this checkout)** — `gates/proofs/p20-quickstart-cases.txt` under `.specstride/features/155-true-rejections/`, whose path each block names:

```text
trial.mjs: wrote .specstride/features/155-true-rejections/scratch/p20/cases/loop.digest.markerNotOk.json
  pass mark: pass (TRI-pass: TRI-1 true, TRI-2 true, TRI-3 true)
  first case: 117 attempts against 319 under the rule (K = 3), 8 phases ended by it — a count, never a forecast
  trial rulings: none; the repository's ruling record was not written
  not exercised by this trial: FX-155-REPLAY, FX-155-REPLAY152, FX-155-FROZEN, FX-155-MOVING, FX-155-DEPS, FX-155-BOUND, FX-155-SLICE, FX-155-ORACLE, FX-155-CGATE, FX-155-QUOTA
exit=0
### node scripts/trial.mjs --ruling CQ-155-26=A --switch loop.digest.marks --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-TAP --out <dir>
trial.mjs: wrote .specstride/features/155-true-rejections/scratch/p20/cases/loop.digest.marks.json
  pass mark: pass (TRI-pass: TRI-1 true, TRI-2 true, TRI-3 true)
  first case: 117 attempts against 319 under the rule (K = 3), 8 phases ended by it — a count, never a forecast
  trial rulings: CQ-155-26=A; the repository's ruling record was not written
  not exercised by this trial: FX-155-REPLAY, FX-155-REPLAY152, FX-155-FROZEN, FX-155-MOVING, FX-155-DEPS, FX-155-BOUND, FX-155-SLICE, FX-155-ORACLE, FX-155-CGATE, FX-155-QUOTA
exit=0
```
`gates/proofs/p20-quickstart-cases.txt`, lines 8–21 (the marks need `--ruling CQ-155-26=A`, else the switch reads off).

### 4. The stop (P4; FX-155-FROZEN, FX-155-DEPS)

```bash
node scripts/trial.mjs --ruling CQ-155-03=A --switch loop.stop.frozenSignature --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-FROZEN --out /tmp/trials-155
node scripts/trial.mjs --ruling CQ-155-03=A --switch loop.stop.frozenSignature --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-DEPS --out /tmp/trials-155
```

`--ruling` is a **trial-only** stand-in for the owner's answer: the trial harness writes it into
the fixture's own temporary ruling record; the engine reads the ruling record, which is empty until the owner rules (the switch then
refuses `on`).

Expected (F155-SC-009, -010):

- FX-155-FROZEN: the phase ends at attempt 3 with the outcome `blocked`; the trail `features/<slug>/stops/phase<N>.json` holds the key, K = 3, ordinals 1 to 3, the decisions `amend`, `split`, `refuse`; no proposer, critic or diagnostician call is made for that phase afterwards; the independent later phase runs.
- FX-155-DEPS: phase 2 (depends on 1) is skipped with `prerequisite-blocked`; phase 3 runs; the run ends `blocked-on-human`, engine exit 2, never `finished`.
- The sets of exit codes, stop reasons and run states are subsets of those with the switch off, plus the one ruled member.


**Real output (2026-12-10, this checkout)** — `gates/proofs/p20-quickstart-cases.txt` under `.specstride/features/155-true-rejections/`, whose path each block names:

```text
trial.mjs: wrote .specstride/features/155-true-rejections/scratch/p20/cases/loop.stop.frozenSignature.json
  pass mark: pass (TRI-pass: TRI-1 true, TRI-2 true, TRI-3 true)
  first case: 117 attempts against 319 under the rule (K = 3), 8 phases ended by it — a count, never a forecast
  trial rulings: CQ-155-03=A, CQ-155-16=A, CQ-155-20=A, CQ-155-21=A; the repository's ruling record was not written
  not exercised by this trial: FX-155-REPLAY, FX-155-REPLAY152, FX-155-TAP, FX-155-MOVING, FX-155-DEPS, FX-155-BOUND, FX-155-SLICE, FX-155-ORACLE, FX-155-CGATE, FX-155-QUOTA
exit=0
### node scripts/trial.mjs --ruling CQ-155-03=A --switch loop.stop.frozenSignature --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-DEPS --out <dir>
trial.mjs: wrote .specstride/features/155-true-rejections/scratch/p20/cases/loop.stop.frozenSignature.json
  pass mark: pass (TRI-pass: TRI-1 true, TRI-2 true, TRI-3 true)
  first case: 117 attempts against 319 under the rule (K = 3), 8 phases ended by it — a count, never a forecast
  trial rulings: CQ-155-03=A, CQ-155-16=A, CQ-155-20=A, CQ-155-21=A; the repository's ruling record was not written
  not exercised by this trial: FX-155-REPLAY, FX-155-REPLAY152, FX-155-TAP, FX-155-FROZEN, FX-155-MOVING, FX-155-BOUND, FX-155-SLICE, FX-155-ORACLE, FX-155-CGATE, FX-155-QUOTA
exit=0
```
`gates/proofs/p20-quickstart-cases.txt`, lines 22–35 (the harness adds the rows CQ-155-16, -20 and -21 to the one ruling given).

### 5. The engine replay of the frozen record (P4; FX-155-REPLAY, FX-155-REPLAY152)

```bash
node tests/isolate.ts node --test tests/rejections/155/replay-153.test.ts tests/rejections/155/replay-152.test.ts tests/rejections/155/replay-off.test.ts
```

Expected (F155-SC-001, -002): on 153 the rule fires on phases 4 and 12 at attempt 3 and on no
phase that approved within 3 attempts; 8 phases end by it; the attempts under the rule count 117
against 319 — **a count under the stated rule, not a forecast**. On 152: 59 against 73. With
every switch off, the replayed records are byte-identical to today's.


**Real output (2026-12-10, this checkout)** — `gates/proofs/p20-quickstart-run.txt` under `.specstride/features/155-true-rejections/`, whose path each block names:

```text
ok 1 - T124 the replay of 152 under the rule, K = 3, CQ-155-20 = A: 59 attempts against 73
ok 2 - T124 under answer B of CQ-155-20 the count is not reproduced: the record says so
ok 3 - T123 the replay of 153 under the rule, K = 3, CQ-155-20 = A: 117 attempts against 319
ok 4 - T123 under answer B of CQ-155-20 the count is not reproduced: the record says so
ok 5 - T123 with the ruling open (the shipped record, CQ-155-20 null) no bare notice has a key
ok 6 - T125 the replay of 153 with every switch off writes records byte-identical to today's
ok 7 - T125 with the stop asked on but the ruling record the shipped one, the record is today's
# tests 7
# pass 7
# fail 0
```
`gates/proofs/p20-quickstart-run.txt`, lines 66–118.

### 6. The tier-A record

```bash
node scripts/trial.mjs --tier A --fixtures specs/155-true-rejections/contracts/fixtures-155.json
```

Writes one record per switch of tier A under `specs/155-true-rejections/trials/` (six): the rows each
trial measured, a pass mark that is TRI-1…TRI-3 and nothing more, and the fixtures it could not run
named `not exercised`. The summary `specs/155-true-rejections/verified.md` (T131) is written from
those records, in 154's form; the command does not write it. **Add `--out <dir>` to keep a run of
your own apart from the committed records.** **The
record turns nothing on**: a switch turns on only when the owner reads it and writes the register
row (CQ-155-17 A), after the register-id drift is reconciled (CQ-155-19 A).


**Real output (2026-12-10, this checkout)** — `gates/proofs/p20-tier-a-rerun.txt` under `.specstride/features/155-true-rejections/`, whose path each block names:

```text
trial.mjs: wrote specs/155-true-rejections/trials/loop.rejections.reportRows.json
  pass mark: pass (TRI-pass: TRI-1 true, TRI-2 true, TRI-3 true)
  trial rulings: none; the repository's ruling record was not written
trial.mjs: wrote specs/155-true-rejections/trials/budget.lever.bound.json
  pass mark: pass (TRI-pass: TRI-1 true, TRI-2 true, TRI-3 true)
  trial rulings: none; the repository's ruling record was not written
trial.mjs: wrote specs/155-true-rejections/trials/loop.digest.markerNotOk.json
  pass mark: pass (TRI-pass: TRI-1 true, TRI-2 true, TRI-3 true)
  trial rulings: none; the repository's ruling record was not written
trial.mjs: wrote specs/155-true-rejections/trials/loop.digest.marks.json
  pass mark: pass (TRI-pass: TRI-1 true, TRI-2 true, TRI-3 true)
  trial rulings: CQ-155-26=A; the repository's ruling record was not written
trial.mjs: wrote specs/155-true-rejections/trials/loop.stop.frozenSignature.json
  pass mark: pass (TRI-pass: TRI-1 true, TRI-2 true, TRI-3 true)
  trial rulings: CQ-155-03=A, CQ-155-16=A, CQ-155-20=A, CQ-155-21=A; the repository's ruling record was not written
trial.mjs: wrote specs/155-true-rejections/trials/loop.diagnostician.idsOnly.json
  pass mark: pass (TRI-pass: TRI-1 true, TRI-2 true, TRI-3 true)
  trial rulings: CQ-155-04=A; the repository's ruling record was not written
TRIAL EXIT 0
```
`gates/proofs/p20-tier-a-rerun.txt` — the re-run of T204, after Phases 13 to 19: every measured row of the six records equals the record of Phase 12; the files differ only in the sha256 of the ruling record they read before and after (the owner answered CQ-155-08 and -09 and raised -25 to -27 since), see `verified.md`.

## Tier B — behind a live trial (Phases 13 to 16)

The stub runs come first (FX-155-MOVING, FX-155-ORACLE, FX-155-SLICE), then one live run of one
feature with tier B's switches on, read with the report of step 1 by the owner.

```bash
node scripts/trial.mjs --switch loop.diagnostician.signatureSource --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-MOVING --out /tmp/trials-155
```

The declared oracle, on the stub engine:

```bash
node scripts/trial.mjs --switch loop.feedback.oracle --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-ORACLE --out /tmp/trials-155
```

Expected: the diagnostician is called twice where the failing set changes once, and once where it
holds; no gate death carries the all-tasks fallback where its digest names a failing test
(F155-SC-005). The cap's default stays unset until CQ-155-24 is answered.

The slice check, on the contract path:

```bash
MOL_VIA=shell python3 /root/.agents/skills/mixture-of-loops/scripts/bootstrap_contract.py --repo tests/fixtures/155/slice --feature specs/001-slice --learning-mode off --output /tmp/slice/launch-contract.json
node packages/cli/bin/specstride contract validate /tmp/slice/launch-contract.json; echo "exit=$?"
```

Expected (F155-SC-016): with `launch.sliceCheck` on, the product's validation prints
`slice-requires-red-suite` and `slice-artifact-missing` with their source lines, the prose finding
as a warning, the contract stays `draft`, exit 20, and 0 model calls. The skill's own bootstrap
path binds only once CQ-155-25 is answered.

The live trial (F155-SC-011, -012): the trial record states approvals per attempt started and
window hours per approved phase against the frozen read (161.0 h over four phases, M2), and says
whether each is lower — or that it is not. It forecasts nothing.

## Tier C — by ruling (Phases 17 and 18)

Built only after CQ-155-08's form and CQ-155-09 are answered. On fakes first:
FX-155-CGATE (a `cg-*` shape under a test path passes the scan; the same shape under `src/` and a
registered secret under a test path are blocked) and FX-155-QUOTA (a quota line is waited out, the
re-call carries a new session id and nonce; an unrecognised line is MALFORMED and rejected). Then
a live trial; F155-SC-006 counts zero occurrences of either class there.

## `parity`

```bash
node --test tests/inertness/155/parity.test.ts
```

Expected (F155-SC-017): under the `parity` profile, in both suites, no file, event or call of
this feature exists; the four deliveries (the digest everywhere, the `flaky` line, the reader, the
one ingress) behave as their own rows say.

## The dry run that prints the plan

The owner's next step after this stage, verbatim:

```bash
MOL_VIA=shell python3 /root/.agents/skills/mixture-of-loops/scripts/bootstrap_contract.py --repo /root/specstride-core --feature specs/155-true-rejections --learning-mode off --output .mixture-of-loops/155-true-rejections/launch-contract.json
MOL_VIA=shell python3 /root/.agents/skills/mixture-of-loops/scripts/validate_contract.py --promote .mixture-of-loops/155-true-rejections/launch-contract.json
MOL_VIA=shell python3 /root/.agents/skills/mixture-of-loops/scripts/render_launcher.py --contract .mixture-of-loops/155-true-rejections/launch-contract.json --output .mixture-of-loops/155-true-rejections/run-155.sh
bash -n .mixture-of-loops/155-true-rejections/run-155.sh
.mixture-of-loops/155-true-rejections/run-155.sh --dry-run
```

Expected: the bootstrap inventories the 20 phases of `tasks.md`; promotion exits 0 or prints each
open blocker and exits 20 (never resolve one to pass); the dry run prints the stages and stops,
with no model call.
