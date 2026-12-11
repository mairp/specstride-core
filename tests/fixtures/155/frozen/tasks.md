# Tasks

FX-155-FROZEN: phase 1's gate fails with the same failing test on every attempt; phase 2 declares
no dependency on it (the dependency line of the canonical model, F154-FR-056).

## Phase 1: Frozen
<!-- specstride: depends-on: [] scope: src/frozen/ -->

- [ ] T001 Make `src/frozen/stuck.ts` pass

## Phase 2: Independent
<!-- specstride: depends-on: [] scope: src/free/ -->

- [ ] T002 Write `src/free/free.ts`
