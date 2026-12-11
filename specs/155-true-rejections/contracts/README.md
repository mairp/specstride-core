# Contracts: 155-true-rejections

Everything in this directory is a **proposal** of spec 155 until the tasks of feature 155 copy it
into its package's `data/` (tables), `packages/contracts/schemas/155/` (schemas) or the test
fixtures, and pin its bytes with a test. A proposal is not a member of any closed set until the
owner applies the amendment row that adds it (spec.md "Cross-spec amendments"; CQ-155-16).

| Path | What | Serves |
|---|---|---|
| `closed-set-deltas.md` | Every closed-set change this feature proposes, each tied to its ruling row | F155-FR-002; CQ-155-02, -03, -05, -06, -07, -16 |
| `rule-tables/attribution-table.json` | RA-0…RA-4, the attribution of a run file | F155-FR-013 |
| `rule-tables/rejection-class-table.json` | RC-0…RC-5, the source class of an attempt | F155-FR-014 |
| `rule-tables/lever-bound-table.json` | LB-0…LB-4, the bound | F155-FR-019…-024 |
| `rule-tables/baseline-mark-table.json` | BM-1…BM-3 | F155-FR-032 |
| `rule-tables/scope-mark-table.json` | OS-1…OS-3 | F155-FR-033 |
| `rule-tables/notice-key-table.json` | KY-1, KY-2, KY-3A, KY-3B, KY-4 (KY-3's branch is CQ-155-20) | F155-FR-035, -037 |
| `rule-tables/frozen-signature-table.json` | FS-0…FS-3 | F155-FR-036…-038, -043 |
| `rule-tables/phase-admission-table.json` | PA-1, PA-2, PA-8, PA-9 | F155-FR-041, -042 |
| `rule-tables/signature-source-table.json` | DS-0…DS-3 | F155-FR-046, -047 |
| `rule-tables/diagnostician-cap-table.json` | DC-1…DC-4 | F155-FR-049 |
| `rule-tables/slice-check-table.json` | SX-0…SX-6 | F155-FR-056…-062 |
| `schemas/*.schema.json` | 10 records (draft 2020-12): `report-rows-155`, `lever-bound`, `lever-call`, `notice-digest`, `baseline-capture`, `frozen-streak`, `slice-check`, `oracle-declaration`, `events-155`, `rulings-155` | F155-FR-008 |
| `trial-155.schema.json` | `specstride.trial-155/1`, the record of one trial of a switch on the stub engine (`scripts/trial.mjs --tier A`, T126 to T130); validated before it is written under `trials/` | F155-FR-009, -011; F155-SC-013 |
| `fixtures-155.json` | FX-155-REPLAY, -REPLAY152, -TAP, -FROZEN, -MOVING, -DEPS, -BOUND, -SLICE, -ORACLE, -CGATE, -QUOTA | F155-SC-001…-017 |

The tables use the house op-tree of `specstride.table/1` (`packages/kernel/src/table/load.ts`:
the nine operators of annex X §X.3). The fixture exemption is not a table here: it is engine rule
data in `packages/kernel/data/commit-gate/engine-v1.json` (data-model.md D12), hashed by
F152-FR-017. No schema holds an exit code or a run state; the one stop reason appears only as a
free string in `frozen-streak.schema.json`, whose value is the ruled member.
