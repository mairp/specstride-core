# Tasks

FX-155-DEPS: phase 1 freezes; phase 2 depends on it; phase 3 does not (the dependency line of
feature 154, F154-FR-056).

## Phase 1: Freezes
<!-- specstride: depends-on: [] scope: src/one/ -->

- [ ] T001 Make `src/one/stuck.ts` pass

## Phase 2: Depends on one
<!-- specstride: depends-on: [1] scope: src/two/ -->

- [ ] T002 Write `src/two/two.ts`

## Phase 3: Independent of one
<!-- specstride: depends-on: [] scope: src/three/ -->

- [ ] T003 Write `src/three/three.ts`
