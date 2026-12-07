# Quickstart: 155-true-rejections

How to see each tier of feature 155 work on a fixture, and how to read the result. Every
command here runs on fixtures with stub agents: **no model is called** (XII), so tier A's trial
costs no quota. The fixtures are in [contracts/fixtures-155.json](contracts/fixtures-155.json);
the records they produce are in [data-model.md](data-model.md); the rules in
[plan.md](plan.md) "Rule-id sets". The precedent is `specs/154-concurrency-and-parallelism/verified.md`
and `scripts/trial.mjs`.

**Prerequisites**: Node.js 22 or later; `scripts/trial.mjs` with the `--case`, `--tier` and `--ruling` options its tasks add (T126 to T128; today it takes `--switch`, `--fixtures`, `--seed`, `--out`); the repository built (`npm run build`); nothing else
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

### 2. The bound (P2; FX-155-BOUND)

```bash
(cd tests/fixtures/155/bound && node ../../../../packages/cli/bin/specstride launch --dry-run)
# then again with `budget.lever.bound` on through its environment alias
```

Expected (F155-FR-021, F155-SC-013): the first prints no bound line; the second prints
`bound: per attempt 1 proposer pass, ≤1 critic completion, ≤1 diagnostician call on a rejected attempt; multiplier 1` and, per lever that is on, its calls and cost. A project file that raises the bound
is ignored with a warning; one that lowers it is used.

### 3. The failure named (P3; FX-155-TAP)

```bash
node scripts/trial.mjs --switch loop.digest.markerNotOk --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-TAP
node scripts/trial.mjs --switch loop.digest.marks --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-TAP
```

Expected (F155-SC-003, -004, -007, -008):

- Attempt 1's red-gate notice carries the digest: per failed command the exit code, the argv, the marker lines under `Failing assertions / tests:` (the `not ok` lines with the first switch on; at most 40), the tails, the `flaky: [a, b]` line where F148-FR-016 set it.
- With the marks on: `marks: baseline …` for the test failing on the base tree, `marks: out-of-scope …` for the one outside every write scope; `baseline: not captured` where no capture was made.
- The gate's argv, order and exit code are identical in both arms (the trial's TRI-3 and the governance guard).
- The diagnostician input holds no marker line, tail or stream text only with `loop.diagnostician.idsOnly` on, which stays inert until CQ-155-04 is answered.

### 4. The stop (P4; FX-155-FROZEN, FX-155-DEPS)

```bash
node scripts/trial.mjs --ruling CQ-155-03=A --switch loop.stop.frozenSignature --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-FROZEN
node scripts/trial.mjs --ruling CQ-155-03=A --switch loop.stop.frozenSignature --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-DEPS
```

`--ruling` is a **trial-only** stand-in for the owner's answer: the trial harness writes it into
the fixture's own temporary ruling record; the engine reads the ruling record, which is empty until the owner rules (the switch then
refuses `on`).

Expected (F155-SC-009, -010):

- FX-155-FROZEN: the phase ends at attempt 3 with the outcome `blocked`; the trail `features/<slug>/stops/phase<N>.json` holds the key, K = 3, ordinals 1 to 3, the decisions `amend`, `split`, `refuse`; no proposer, critic or diagnostician call is made for that phase afterwards; the independent later phase runs.
- FX-155-DEPS: phase 2 (depends on 1) is skipped with `prerequisite-blocked`; phase 3 runs; the run ends `blocked-on-human`, engine exit 2, never `finished`.
- The sets of exit codes, stop reasons and run states are subsets of those with the switch off, plus the one ruled member.

### 5. The engine replay of the frozen record (P4; FX-155-REPLAY, FX-155-REPLAY152)

```bash
node --test tests/rejections/155/replay-153.test.ts
node --test tests/rejections/155/replay-152.test.ts
```

Expected (F155-SC-001, -002): on 153 the rule fires on phases 4 and 12 at attempt 3 and on no
phase that approved within 3 attempts; 8 phases end by it; the attempts under the rule count 117
against 319 — **a count under the stated rule, not a forecast**. On 152: 59 against 73. With
every switch off, the replayed records are byte-identical to today's.

### 6. The tier-A record

```bash
node scripts/trial.mjs --tier A --fixtures specs/155-true-rejections/contracts/fixtures-155.json
```

Writes one record per switch under `specs/155-true-rejections/trials/` and a summary
`specs/155-true-rejections/verified.md` in 154's form: the rows each trial measured, without a
pass mark beyond TRI-1…TRI-3, and the fixtures it could not run named `not exercised`. **The
record turns nothing on**: a switch turns on only when the owner reads it and writes the register
row (CQ-155-17 A), after the register-id drift is reconciled (CQ-155-19 A).

## Tier B — behind a live trial (Phases 13 to 16)

The stub runs come first (FX-155-MOVING, FX-155-ORACLE, FX-155-SLICE), then one live run of one
feature with tier B's switches on, read with the report of step 1 by the owner.

```bash
node scripts/trial.mjs --switch loop.diagnostician.signatureSource --fixtures specs/155-true-rejections/contracts/fixtures-155.json --case FX-155-MOVING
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
