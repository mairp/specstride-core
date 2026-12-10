# Residual risks of spec 155

**The one residual risk this feature carries is the fixture exemption's** (F155-FR-064). It is
tracked here in the form of spec 153's tracked limitations L-1 and L-2 (`specs/153-loop-feedback-speed/spec.md`,
"Tracked limitations"): **a name, the gap in one sentence, what covers it and what does not, and
what was re-checked when**. Nothing here is a saving or a forecast (F155-FR-009).

Spec 153's form, for reference:

> **L-1 Reuse inherits the fingerprint's gap.** Inside an ignored path from which a check executes,
> only a metadata listing detects a change (Principle III, CQ-197). A reused result carries that risk
> into the approval (F153-FR-014).
>
> **L-2 Processes that leave their group.** A grandchild that calls `setsid` escapes a group kill.
> The repository's own suite keeps its PID-namespace isolation (A16, F153-FR-043); for other projects
> this is a residual risk. *Implementation pass:* … the fixtures spawn no `setsid` grandchild, so
> that case stays a residual risk, untested on all three paths.

---

## L-155-1 The fixture exemption exempts a shape, not an intent

**The gap in one sentence.** A real credential echoed by the proposer's harness into a file under a
test path passes the commit gate while `commitGate.fixtureExemption` is on.

**Why it exists.** 4 of 4 commit-gate blocks in feature 153 and 4 of 5 in feature 152 hit test or
fixture data (T4): a `cg-*` shape inside a fixture is almost always test data, and each block was a
false rejection the owner had to clear by hand. The exemption is engine rule data
(`packages/kernel/data/commit-gate/engine-v1.json`, rule `cg-fixture-exempt`, F152-FR-016 to -018;
CQ-155-08 A), not a deviation under XII, and its hash is pinned by F152-FR-017.

**What covers it.**

- The rule exempts by **shape** (`shapes`: the fourteen `cg-*` block rules) **and path** (`paths`:
  test and fixture globs) together — never by shape alone.
- `never: registered-secret`: a **registered** secret is blocked wherever it stands, a test path
  included (FE-3; `packages/kernel/test/commit-gate-exempt-155.test.ts`,
  `packages/cli/test/engine/commit-gate-exempt-155.test.ts`).
- The same shape under `src/` is blocked (FE-2).
- A project rule may still only add a block: a project file cannot widen the exemption
  (`packages/kernel/test/commit-gate-project-155.test.ts`; F155-FR-010).
- **`specstride scan` reads no switch** and reports every hit under a test path with its rule: the
  backstop the owner reads after the commit (`commit-gate-exempt-155.test.ts`, "the scan still
  reports it").
- The switch is **off by default and off under `parity`**; under `parity` a fixture hit is blocked
  (profile row 166).

**What does not cover it.** A credential that is *not* registered, written by a harness into a
test path, on a run with the switch on: the gate passes it and the commit carries it. Only the scan
afterwards names it. An unregistered secret under a *source* path is a different, older risk (the
commit gate's own, F152), not this one.

**Re-checked on 2026-12-10** (phase 20): with every switch of the feature on under trial rulings on
the nine stub fixtures, the cgate fixture's approval commit passes and the run ends exit 0; no other
fixture's commit was exempted (none held a `cg-*` shape); the exit codes are members of the engine
table (`tests/rejections/155/no-new-exit-code.test.ts`, `governance-final.test.ts`). The risk
itself is **not tested end to end** — no fixture plants a real credential through a harness — and
stays a residual risk.

## L-155-2 The live trial may never occasion the class

**The gap in one sentence.** F155-SC-006 asks that the two false classes occur zero times in a live
trial; a live run that never meets a fixture-shaped commit or a quota line produces that zero
without proving anything.

**What covers it.** The fake half of tier C's gate is complete and green on FX-155-CGATE and
FX-155-QUOTA (`live-trial-c.md` §1). The live record must state, beside each zero, whether the run
gave the occasion (`live-trial-c.md` §3): a zero without an occasion is written "none occasioned".

**What does not cover it.** The code of both classes is in the tree and unproven by a live run
(T27, F155-FR-068). The quota wait's row (`critic-quota-wait-154`) is ruled (CQ-155-09 A) and its
re-call proven on the stub; its proof live is owed.

**Re-checked on 2026-12-10**: the fake half re-run through phase 20's suites (`one-critic.test.ts`
21/21, `quota-wait-parity.test.ts` 5/5, `no-new-exit-code.test.ts` 12/12). The live half: **not
run**.

---

## If CQ-155-08 were answered C, the class is not at zero

The owner answered CQ-155-08 **A** (substance 2026-12-06; form A 2026-12-09). The spec keeps what
holds under the other answer (F155-FR-064): *if the ruling is refused (C), the exemption MUST NOT be
built; the spec relies on `specstride scan` and the corrective block of F152-FR-010, and the class
is not at zero.*

So the risk is not "exemption or no risk". It is a choice between two states, and the owner should
read them side by side:

| | CQ-155-08 **A** (ruled): the exemption, on | CQ-155-08 **C** (refused): not built, or off |
|---|---|---|
| A `cg-*` shape in test or fixture data at the approval commit | passes (the false rejection is closed) | **blocked**: the false rejection stands — 4 of 4 in 153, 4 of 5 in 152 (T4) — and each costs the owner a manual clear |
| A real credential under a test path | **passes the gate** (L-155-1); `specstride scan` reports it afterwards | blocked by the gate (the shape is blocked everywhere) |
| The class "commit-gate block on a test or fixture file" | closed by rule, residual risk L-155-1 tracked | **not at zero**: F155-SC-006 cannot hold, by construction |

With the switch **off** — the default and `parity` — the tree is in the C column: the class is not
at zero there either, and that is the as-is behaviour the owner asked to change.

## Risks the phase-20 tests found (not residual risks: defects and gaps, named for the owner)

Found by the tests of phase 20 on 2026-12-10, each pinned or recorded by the test that found it,
none in a file the phase owns:

1. **The `phase.skipped` payload does not match its proposed schema.** The event phase 11 built
   carries `ruleId` and `prerequisite` as a list of phase numbers; `events-155.schema.json`'s
   `phaseSkipped` allows one integer and no other member
   (`tests/rejections/155/schemas-boundary.test.ts`). The amendment of CQ-155-16 should fix one of
   the two — `amendments-draft.md`, row 19.
2. **The ten schemas of the feature are not in the contracts package's schema map.** The product's
   one validator (`validate(schemaId, record)`) answers `unknown schema id` for each; the records
   are validated by their writers' own compiled schemas. The map is generated, and the generator
   (`packages/contracts/scripts/types.mjs`) refuses a schema without `x-schema-id` (phase 17's note).
3. **A malformed project value of K, the cap or the bound is dropped without a warning** the
   configuration surfaces (the merge of feature 110 refuses it before the narrowing);
   `loop-config.ts` promises one (`tests/rejections/155/narrowing.test.ts`, the recorded observation).
4. **A failed baseline capture records no reason.** `captureTheBaseline` returns why; the notice
   prints `baseline: not captured` and no record or line of the run holds the cause
   (`tests/rejections/155/degrade.test.ts`).
5. **`scripts/trial.mjs` cannot record a tier B or C switch** by `--switch`: its table of tier A
   names six switches and the trial record's `switch` pattern refuses the capital G of
   `commitGate.fixtureExemption` (`tests/fixtures/155/README.md`, the cgate row).
6. **Four switches of tiers B and C read `on` when asked**, gated by no ruling: only the register
   row stands between a consumer and tier B's or C's behaviour before the live trial is read
   (`register-rows-draft.md`, the table of state).
