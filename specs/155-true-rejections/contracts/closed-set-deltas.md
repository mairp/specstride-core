# Closed-set deltas proposed by spec 155

**All proposals.** No row is applied by this feature's tasks: `closed-sets.json`,
`stop-reasons.json` and annex E stay as they are until the owner applies the amendment row named
(spec.md "Cross-spec amendments"). Behind its switch, the code reads a proposed member from the
ruling record of its row; with the switch off, the member never appears (F155-SC-017).

| # | Closed set | Delta | Ruling | State | Under the other answer |
|---|---|---|---|---|---|
| 1 | Stop reasons (annex E §E.3; `stop-reasons.json`; F100-FR-148 "exactly the 16") | + `frozen_signature`, written by the engine, engine exit 2, transient No, `retryable` false; F100-FR-148 becomes 17; next version of the file and the annex (CQ-155-22) | CQ-155-02 | Answered A (owner, 2026-12-06) | B: none; the cause maps onto `max_rejects` with the cause in the terminal record |
| 2 | Blocked reasons (annex E §E.2, `E-engine.md:149-159`) | + `frozen-signature` → stop reason of row 1, exit 2, `retryable` No | CQ-155-03 | **Open** | B: the existing reason the ruling names |
| 3 | Phase outcomes (`closed-sets.json:3940-3951`) | none: `blocked` | CQ-155-03 | — | — |
| 4 | Marker prefixes (F105-FR-037) | `v2` = `FAILED `, `ERROR `, `E   `, `not ok `; at most 40 lines as before | CQ-155-05 | Answered A | B: `v1` only |
| 5 | Signature of unmet criteria (F101-FR-019) | a versioned row: the test-id source for a gate death | CQ-155-06 | Answered A | B: P5 not built |
| 6 | Finding ids of the launch contract | + `slice-requires-red-suite`, `slice-artifact-missing`, `slice-oracle-editable` (whether a closed set of 107 is unverified) | CQ-155-07 | Check A answered; ids **open** | Other ids: a data change of `slice-check-table.json` |
| 7 | Error classes of validation (F107-FR-040, spec 107 :502) | none: `open-blocker`, `verification-commands` | — | — | — |
| 8 | Event types | + `phase.skipped`, `stop.frozen`, `lever.refused`, `verification.baseline-captured` (payloads: `schemas/events-155.schema.json`) | CQ-155-16 | **Open** | B: the behaviour that would emit the refused event is not turned on |
| 9 | Ledger kinds | + `lever` (`schemas/lever-call.schema.json`) | CQ-155-16 | **Open** | as row 8 |
| 10 | Control-plane logical names | + `feature:<slug>:verification:phase<N>:base`; + `feature:<slug>:stop:phase<N>` | CQ-155-16 | **Open** | as row 8 |
| 11 | Launch-contract fields (schema closed, F107) | + `configuration.leverBound`; + `oracles[]`; + `sliceCheck` | CQ-155-16 | **Open** | as row 8 |
| 12 | Commit-gate rule effects (engine rule data, F152-FR-016) | + effect `exempt` for engine rules only; rule `cg-fixture-exempt` | CQ-155-08 | Substance answered; form **open** | C: not built |
| 13 | Skip reasons of a phase | + `prerequisite-blocked` | CQ-155-16 | **Open** | as row 8 |
| 14 | Exit codes, attempt kinds, kinds of a rejection, check conditions, `endCause`, run states | none | — | — | — |

The register-row ids are not assigned: the register ends at DV-120 and its map at DV-122
(`docs/ecosystem/consolidation.md:1019, :1048`); no row takes an id until the owner reconciles
(CQ-155-19 A).
