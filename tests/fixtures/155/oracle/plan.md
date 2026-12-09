# Implementation Plan: Oracle

FX-155-ORACLE: the plan declares one oracle for T001 — declared data, outside
every write scope of phase 1 (`src/oracle/`). The expected content is the
fenced block under the declaration line (F155-FR-055).

<!-- specstride: oracle: T001 path: oracles/expected.json -->
```json
{"answer": 42}
```
