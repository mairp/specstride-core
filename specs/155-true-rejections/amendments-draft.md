# Amendments of feature 155 — drafts of the 19 cross-spec amendment rows

**Drafts.** The 19 rows of spec.md "Cross-spec amendments", each with **the text it needs**, the
**ruling it waits on** and the **version bump** of CQ-155-22. None is applied by this feature's
tasks ("None of these is edited by this spec"); this file is where the owner takes the text from
when a register row turns its switch on (F155-FR-002, -011). Tier A's three written register rows
and their own amendments (the profile rows 154 to 156) are final in `amendments.md`.

The bumps follow **CQ-155-22** (answered by the owner 2026-12-06, with CQ-155-02, -05, -06): "one
bump per ruling. Each file's current number is read at amendment time." So no number is written
here as a fact; each row names the file and says **which bump** it takes.

| Bump of CQ-155-22 | What it bumps | Rows |
|---|---|---|
| **a** | `packages/contracts/data/stop-reasons.json` and annex E §E.2, §E.3, F100-FR-148: the next version of each with the member; "exactly the 16" becomes 17 | 17 |
| **b** | Feature 105's marker vocabulary: the next version with the member `not ok ` (implemented as vocabulary `v2` beside `v1`, F155-FR-028) | 5 |
| **c** | F101-FR-019: a versioned row (the test-id source for a gate death) | 1 |
| **d** | every OTHER changed set, versioned as CQ-155-16 rules when it is answered: the event types, the ledger kind `lever`, the control-plane logical names, the launch-contract fields, the blocked reason | 2, 3, 7, 9, 10, 12, 15, 18, 19 |

Open rulings the rows wait on, as the shipped record holds them on 2026-12-10
(`packages/contracts/data/rulings-155.json`): **CQ-155-03, -04, -07 (the ids), -16, -20, -21, -24,
-25, -26, -27** open; CQ-155-02, -05, -06, -08, -09 answered.

---

| # | Spec / requirement | The text it needs (draft) | Ruling it waits on | Bump |
|---|---|---|---|---|
| 1 | **F101-FR-019** (the signature's source) | "Where the feedback is the notice of a failed verification gate and its digest holds failing test ids, the signature MUST be the sorted list, without repeats, of those ids in the form the check runner printed them. Where the digest holds none, the set falls back to every task of the phase and the event says so." | CQ-155-06 (answered A, 2026-12-06); the switch `loop.diagnostician.signatureSource` waits on tier B's live trial | **c** |
| 2 | **F101-FR-021** (once per signature) | Add: "Calls per phase are additionally capped by a declared count (`loop.diagnostician.cap.calls`, whose default is the `value` of the ruling CQ-155-24, never a literal). A refused call writes no hint and only warns; nothing pauses." | CQ-155-24 (open: the default), CQ-155-16 (open) | **d** |
| 3 | **F101-FR-017** (the post-rejection order) | Add: "The frozen-signature stop is evaluated after the diagnostician step and before the archive; on `end-phase` the planner's `next` is not called for the phase, no outer count is spent, and the archive follows F101-FR-014's rule." | CQ-155-02 (A, answered) | **d** |
| 4 | **F103-FR-032** (the feedback block's digest) | Name it: "The full feedback includes the notice's digest and marks of F155-FR-026 to -033." | none (a naming) | none |
| 5 | **F105-FR-037** (the marker vocabulary) | "`not ok ` is added to the marker prefixes as vocabulary `v2` (`v1` keeps the three prefixes as-is); at most 40 lines as before, then `… <n> more`." | CQ-155-05 (A, answered; row DV-134 written) | **b** |
| 6 | **F107** (the slice check's preconditions) | "Three slice findings of the launch contract at validation: `slice-requires-red-suite`, `slice-artifact-missing`, `slice-oracle-editable`, each of the error class `verification-commands` or `open-blocker`, with its source line and provenance; advice at task generation. No comment, pin or profile clears an open one." | CQ-155-07 (the check: A; **the ids: open** — whether finding ids are a closed set of 107 is unverified); CQ-155-27 (the declared field, open) | **d** |
| 7 | **F117-FR-013** (the grounding snapshot's docs files) | Add: "The documentation files the tasks name are in the path list, after today's paths, under the same cap of 12 and the same budget." | CQ-155-16 (open) | **d** |
| 8 | **F117-FR-022** (the diagnostician's history) | Under CQ-155-04 A: "Each gate-death entry of the history carries failing test ids and exit codes only." | CQ-155-04 (open) | **d** |
| 9 | **F127-FR-036** (the bound) | Add: "The lever bound is announced at launch as a count and a multiplier, in calls and in cost, with a finite default (`budget.lever.bound.diagnosticianCalls`, 1: the serial loop's count); a consumer may raise it by pin or flag, a project file may only lower it." | CQ-155-14 (A, answered); row DV-133 written | **d** |
| 10 | **F148-FR-016** (the flaky flag surfaced) | State: "The notice carries the condition and both observed results (`flaky: [<in the batch>, <alone>]`); no change of rule." | none (a delivery) | none |
| 11 | **F152-FR-016, F152-FR-017** (the fixture exemption) | "An engine rule with effect `exempt` for `cg-*` shapes by pattern and by test or fixture path, never for a registered secret (`cg-fixture-exempt`, `engine-v1.json` 1.1.0); its hash pinned as before. A project rule may still only add a block." | CQ-155-08 (A, answered; form A 2026-12-09); the register row of `commitGate.fixtureExemption` waits on tier C's live trial | **d** (the rule data is versioned 1.1.0 already) |
| 12 | **F153-FR-016** (the digest everywhere) | "Delivered on every gate death; adds the failing-test-id list and the three marks (`baseline`, `out-of-scope`, `scope not derivable`) under the switch `loop.digest.marks`." | CQ-155-10 (A, answered); CQ-155-26 (open, for the marks); CQ-155-16 (open) | **d** |
| 13 | **F153-FR-019** | Under CQ-155-04 **B only**: "exclude the diagnostician by name." Under A, the row is not applied and row 8 stands instead. | CQ-155-04 (open) | **d** |
| 14 | **F153-FR-058** (the handoff) | "The failing output (the digest's marker lines and ids) stands beside the pointer, inside the cap: marker lines first, then ids, the pointer always kept." | CQ-153-14's seam B; tier B's live trial | **d** |
| 15 | **F153-FR-039** (the report) | No change of text: "the rows of P1 are added under their own row." | CQ-155-16 (open); row DV-132 written | **d** |
| 16 | **F154-FR-016** (the report's reader) | Add the attribution rule: "snapshot tasks path, then `phase.started` total, then manifest hash; a file not attributable is named and skipped (`hash-alone`, `unattributable`)." | none (a delivery) | none |
| 17 | **F100 annex E §E.2, §E.3, F100-FR-148** | §E.3: "+ `frozen_signature`, written by the engine, engine exit 2, transient No, `retryable` false; never relaunched by a supervisor." §E.2: "+ the blocked reason `frozen-signature` → stop reason `frozen_signature`, exit 2, `retryable` No." F100-FR-148: "exactly the 16" becomes **17**. `stop-reasons.json` and `run-state-machine.json` take the member in the same change. | CQ-155-02 (A, answered: no new exit code); **CQ-155-03 (open)** — under B, the existing reason the ruling names | **a** |
| 18 | **F100-FR-138** (one critic) | "Amended only if the panel is ever built: K = 3 disjoint families, majority among well-formed nonce-bound replies; a MALFORMED reply counts as a rejection." **Not applied by this feature**: the panel is not built (CQ-155-11 B). | a future ruling | none now |
| 19 | **Spec 153 L-5** | "Closed by the row of `loop.digest.markerNotOk` (DV-134, CQ-155-05 A): a `node --test` notice lists its `not ok` lines under the heading." **And, found in phase 20:** the event types and record fields of CQ-155-16 must be amended to what the engine built — the `phase.skipped` payload carries `ruleId` and a list of `prerequisite` phases, where the proposed `phaseSkipped` allows one integer and no other member; and `oracles[]` is not yet among the composed launch-contract schema's properties, so a contract holding it is refused (`packages/pipeline/test/contract/slice-155-helpers.ts`, `tests/rejections/155/schemas-boundary.test.ts`). | CQ-155-05 (A); CQ-155-16 (open) | **d** |

No other spec is amended.

---

## The closed sets each row touches (`contracts/closed-set-deltas.md`)

| Row above | Closed set | Delta | State |
|---|---|---|---|
| 17 | Stop reasons; blocked reasons | + `frozen_signature`; + `frozen-signature` | proposals; not in `stop-reasons.json` nor `run-state-machine.json` (T012 pins their absence) |
| 5 | Marker prefixes | + `not ok ` (vocabulary `v2`) | built behind DV-134 |
| 1 | Signature of unmet criteria | the test-id source, versioned | built behind `loop.diagnostician.signatureSource` |
| 6 | Finding ids of the launch contract | + three ids | the check: A; the ids: open |
| 7, 8, 9, 12, 14, 15, 19 | Event types (`phase.skipped`, `stop.frozen`, `lever.refused`, `verification.baseline-captured`); ledger kinds (`lever`); logical names; launch-contract fields (`configuration.leverBound`, `oracles[]`, `sliceCheck`); phase outcome `blocked` | + the members | proposals; **CQ-155-16 open** |
| 11 | Commit-gate rule effects | + effect `exempt` (engine rules only); rule `cg-fixture-exempt` | in the hashed rule data (1.1.0), read only through the switch |
| — | Exit codes | none: the stop uses engine exit 2, the slice refusal 20 | — |

## How to apply a row

1. Rule the row it waits on, if open (the owner's answer goes to `rulings-155.json` only where a
   switch reads it: CQ-155-03, -04, -07, -16, -24 to -27).
2. Read the switch's trial record (`verified.md`, `live-trial-b.md`, `live-trial-c.md`).
3. Write the register row (`register-rows-draft.md`) and paste the amendment's text above into the
   spec it names, with the bump of CQ-155-22 read from the file at that time.
4. Run the feature's suite: `node tests/isolate.ts node --test tests/rejections/155/*.test.ts tests/inertness/155/*.test.ts`
   — T012 and T121 pin what may appear only after the bump.
