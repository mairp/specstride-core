# Phase 19 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE19-EVIDENCE.md:

Phase 19 is not done because the T254 test never checks the degree-1 case it names. All other tasks hold up against the diff.

- **T254, unmet.** The task says "with degree 1 never more than 1" running at once. In `ci-test-parallel.test.mjs` the degree-3 case asserts `peak <= 3`. The degree-1 case only asserts `one.length === 10`, and it reuses the same `peak` variable without resetting or checking it. A pool that ignored the degree at 1 would still pass.
- **The others are met.** T257's cap test now ends the child group from the `data` handler and checks that both pids are gone. The serial loop is unchanged under `if (parallel === 1)`. The golden file, the `test:parallel` script and the `checkLanguage` exceptions are all in the diff. The `npm test` run exits 0 for every workspace.

T260's `runOne` also drops `NODE_TEST_CONTEXT` from the child environment, which the serial path does not. The task does not ask for it, but it is harmless to the criteria.

T253: MET
T254: UNMET degree-1 case never asserts peak ≤ 1
T255: MET
T256: MET
T257: MET
T258: MET
T259: MET
T260: MET
T261: MET
T262: MET
T263: MET
T264: MET
T265: MET
T266: MET
VERDICT 0bc0667f20ec3ff2: REJECTED
