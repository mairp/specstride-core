# Tasks

FX-155-SLICE: the four shapes of a slice that cannot pass (SX-1, SX-2, SX-3, SX-4).

## Phase 1: Slice
<!-- specstride: depends-on: [] scope: src/slice/ tests/slice/ -->

- [ ] T001 Run `node tests/slice/red.mjs` — expected exit 1 (the suite is red by design)
- [ ] T002 Extend `src/slice/absent-module.ts`, which this task names and the tree does not hold
- [ ] T003 Write the failing tests of `src/slice/sum.ts` first; they must fail before T004
- [ ] T004 Make `src/slice/sum.ts` pass the oracle `tests/slice/oracle.json`
