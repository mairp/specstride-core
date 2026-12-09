# Amendments of feature 155 (true rejections), tier A

Every change that tier A (Phases 1 to 12 of `tasks.md`) needs in a file it does not
own, as **final text**, ready to be pasted in. The owner ruled CQ-155-17 A and
CQ-155-19 A on 2026-12-06 (spec.md, "Clarifications"); the trial record of tier A is
`verified.md` (Phase 12), one record per switch under `trials/`. The register rows
below were written on 2026-12-09 by the owner's delegate on the owner's instruction,
after reading `verified.md` and the six trial records (CQ-155-17 A: the trial, read
by the owner, recorded in the register row). Tasks T130 and T131 of `tasks.md`; the
gate of tier A at `tasks.md:382`.

Nothing here turns a switch on (F155-FR-001, -011): every switch stays off by
default and off under `parity`. A register row is what makes `on` possible for the
owner's live trial of a switch (prompt 6, "Tier B's gate"); it changes no profile.

## 0. The register-id drift, reconciled (CQ-155-19 A)

Checked on 2026-12-09 against the files named. The divergence register
(`docs/ecosystem/consolidation.md`, section 6) ends at **DV-120**. The register map of
the oracle (`packages/oracle/data/register-map.json`) holds **131 rows, DV-001 to
DV-131**: DV-121 and DV-122 are feature 152's (owner rulings of 2026-11-09), and
DV-123 to DV-131 were requested by feature 153 and wait for the owner's approval.
Annex X §X.7 ends at row 135 and cites DV-121 and DV-123. The statement that the map
ends at DV-122 (`tasks.md:160`, the key notes of the profile rows) lagged behind the
map. The register lives on the private `main` only, which is why the map runs ahead
of it in this checkout; nothing here checks the one against the other.

**The reconciliation.** No id of feature 155 collides with an id taken or requested:
the rows of tier A start at **DV-132**, above the map's DV-131, whatever becomes of
the pending requests of 153. The ids DV-121 to DV-131 are not reused.

Three switches of tier A take their row now, because no open ruling gates them and
their trial record stands: `loop.rejections.reportRows` (DV-132), `budget.lever.bound`
(DV-133) and `loop.digest.markerNotOk` (DV-134; CQ-155-05 A). Three stay without a
row until their ruling is answered, and their switch refuses `on` until then
(`tasks.md`, "Ruling gates"): `loop.digest.marks` (CQ-155-26),
`loop.diagnostician.idsOnly` (CQ-155-04) and `loop.stop.frozenSignature`
(CQ-155-03, -16, -20, -21). The seven switches of tiers B and C take theirs after
their own trial.

## 1. Divergence register (`docs/ecosystem/consolidation.md`, section 6.6 "Other intended differences")

The register is kept on the private `main` only (not on `public-main`), as feature
152 found. Three rows, in the columns of the section (Id | As-is behaviour (origin) |
New behaviour | Decision behind it | Oracle handling | Owner's ruling). **Not applied
by this feature**: paste them on the private `main`, after the rows feature 153
requested, once the owner approves those.

```markdown
| DV-132 | `specstride report` reads the run files of a feature without attributing each file by a durable record, and prints no row for the source classes of the attempts, the notices, the frozen runs or the actionability shares (F154-FR-016 as delivered; the reader of F153-FR-039) | With `loop.rejections.reportRows` on, the report attributes every run file to a feature by a durable record, in this order: the tasks path of the run's snapshot, the total of its `phase.started`, then the manifest hash; it names each file it skips with the reason; and it prints, per run and per phase, the count of attempts in each of the five source classes (died at the verification gate; REJECTED by the critic; MALFORMED; approved and blocked by the commit gate; approved and committed) and a sixth line `unclassified` for an attempt the table cannot assign, the notice rows, the frozen-run rows and the actionability shares (F155-FR-012, -013, -014; T054 to T056) | Spec 155, US1 (P1); CQ-155-17 A | **Off** under the `parity` profile (row 154): the rows are read by `specstride report`, not by a run, so no fixture is compared differently | The trial of tier A read: `verified.md`, `trials/loop.rejections.reportRows.json` (TRI-1 to -3 ok; no row differs between the arms). Row written 2026-12-09 by the owner's delegate on the owner's instruction (CQ-155-17 A); id assigned above the map's DV-131 (CQ-155-19 A) |
| DV-133 | The diagnostician is called once per rejected attempt of the serial loop (`budget.lever.bound.diagnosticianCalls`, default 1, raised only by a pin or a flag), and no launch line and no record name the ceiling or the calls (the as-is lever of F155-FR-022) | With `budget.lever.bound` on, the launch prints one `bound:` line, and every call of the diagnostician and every refusal of one writes a lever-call record; the bound refuses before it narrows: where a pin lowers the count to 0 the call is refused (1 → 0) and the run goes on to the same end (F155-FR-022, -072; F155-SC-013; T057 to T068) | Spec 155, US2 (P2); CQ-155-17 A | **Off** under the `parity` profile (row 155): the stub fixtures of the trial (TAP, FROZEN, MOVING, DEPS, BOUND) are not families of the oracle | The trial of tier A read: `verified.md`, `trials/budget.lever.bound.json` (one `bound:` line on the 9 stub fixtures; 7 lever-call records; the refused call on FX-155-BOUND; TRI-1 to -3 ok). Row written 2026-12-09 by the owner's delegate on the owner's instruction (CQ-155-17 A); id assigned above the map's DV-131 (CQ-155-19 A) |
| DV-134 | A `node --test` notice lists no marker line, so the digest of a gate death carries no failing id and the key of a frozen streak is the exit code alone (research.md L-5; the as-is digest under vocabulary `v1`) | With `loop.digest.markerNotOk` on, the digest prints every `not ok ` marker line under `Failing assertions / tests:` (17 across the stub fixtures: TAP 5; FROZEN, MOVING, DEPS, BOUND 3 each; none where the gate passes), and under `parity` the vocabulary stays `v1` (F155-FR-028; T077 to T082) | Spec 155, US3 (P3); CQ-155-05 A (fixes L-5); CQ-155-17 A | **Off** under the `parity` profile (row 156): no fixture is compared differently | The trial of tier A read: `verified.md`, `trials/loop.digest.markerNotOk.json` (TRI-1 to -3 ok; KY-1 to KY-4). Row written 2026-12-09 by the owner's delegate on the owner's instruction (CQ-155-17 A); id assigned above the map's DV-131 (CQ-155-19 A) |
```

Change the count line at the end of section 6 to "Count: 134 rows, DV-001 to
DV-134 (… DV-120 after the analyze run of feature 107; DV-121 and DV-122 for feature
152, owner rulings of 2026-11-09; DV-123 to DV-131 for feature 153; DV-132 to DV-134
for feature 155, tier A, the owner's delegate 2026-12-09 …)". The line lags today:
it names 119 rows while DV-120 exists, as feature 152 noted.

## 2. Register map of the oracle (feature 141, `packages/oracle/data/register-map.json`)

One entry per register row (the file says so in its `note`). **Applied** by tier A,
appended to `rows` on 2026-12-09:

```json
{
  "row": "DV-132",
  "handling": ["off"],
  "rules": [],
  "families": [],
  "note": "The switch loop.rejections.reportRows (parity-profile row 154) is off under parity, so the as-is report runs and no fixture is compared differently: the rows are read by `specstride report`, not by a run (feature 155, tier A; specs/155-true-rejections/verified.md). Id assigned above the map's DV-131 (CQ-155-19 A, 2026-12-09).",
  "registerText": "**Off** under the `parity` profile (row 154); own tests T054 to T056 of specs/155-true-rejections/tasks.md"
},
{
  "row": "DV-133",
  "handling": ["off"],
  "rules": [],
  "families": [],
  "note": "The switch budget.lever.bound (parity-profile row 155) is off under parity, so the diagnostician is called as at the baseline and the stub fixtures of the trial are not families of the oracle. Feature 155, tier A; CQ-155-17 A. Id assigned above the map's DV-131 (CQ-155-19 A, 2026-12-09).",
  "registerText": "**Off** under the `parity` profile (row 155); own tests T057 to T068 of specs/155-true-rejections/tasks.md"
},
{
  "row": "DV-134",
  "handling": ["off"],
  "rules": [],
  "families": [],
  "note": "The switch loop.digest.markerNotOk (parity-profile row 156) is off under parity, so the digest names no marker line and no fixture is compared differently; under parity the vocabulary stays v1 (CQ-155-05 A). Feature 155, tier A; CQ-155-17 A. Id assigned above the map's DV-131 (CQ-155-19 A, 2026-12-09).",
  "registerText": "**Off** under the `parity` profile (row 156); own tests T077 to T082 of specs/155-true-rejections/tasks.md"
}
```

The map's twin under `specs/141-parity-oracle/contracts/` is not touched: it already
lags the oracle's copy by the rows of features 152 and 153, and no test compares the
two.

## 3. The `parity` profile (`packages/contracts/data/parity-profile.json`)

**Applied** by tier A: rows 154, 155 and 156 name their row in `registerRows`, and
their key notes name it instead of saying "Register row to come". The test of T012
(`packages/contracts/test/parity-155.test.ts`) pins the three ids for those rows and
the empty `registerRows` of the other ten, whose notes still say the register ends at
DV-120 and its map at DV-122 — as it did when T011 wrote them.
