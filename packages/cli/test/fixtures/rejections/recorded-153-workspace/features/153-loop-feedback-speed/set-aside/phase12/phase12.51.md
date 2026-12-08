# Phase 12 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE12-EVIDENCE.md:

T162: UNMET the fixture directory holds only a README; there is no spec folder with the three tasks and no stub critic.
T163: UNMET the test returns early when no record or no confirmed ids exist, so it can pass without ever asserting the pin block.
T164: UNMET it only checks that no pin block appears, which also passes when pins never work, and it never checks the attempt-2 prompt specifically.
T165: UNMET same weakness as T164.
T166: UNMET the test accepts a record rewritten with an empty set, but the task requires the record to not exist; `clearPins` now writes an empty record, and the added `require` call fails in an ES module and is silently swallowed.
T167: MET a MALFORMED verdict leaves no record.
T168: UNMET the warning only appears because `pinStepBeforeCall` in core was changed to add a directory stat check, and the engine-side wiring is not verified beyond a loose stderr regex.
T169: UNMET there is no "a pin carries three things" test: no check of the record's four fields, the id-only block, or the unchanged demand.
T170: UNMET it uses `Math.random` instead of a seeded generator and runs 80 iterations instead of 200. It never calls `pinStepBeforeCall` or `clearPins`, and it checks only whether the final prompts contain the block.
T171: MET `priorityPathsOf` returns sorted, de-duplicated paths from the task texts.
T172: UNMET the pin step is wired in, but the block is also appended to `request.prompt` inside `judge.complete`, which already contains it from `assemble`. The critic can therefore see the block twice, and in one branch after the parallel handoff.
T173: UNMET the block is inserted in `assemble` before `# End of the data`, but the second insertion in `judge.complete` is outside the specified place, and the tests were weakened until they passed.
T174: UNMET `updatePinsAfterVerdict` is called, but inside a try/catch that swallows every error, with `as any` on the verdict. The earlier call site inside `onCallRecord` is dead code left behind.
T175: UNMET `clearPins` is called in the approved branch, but the old code is left commented out and `clearPins` was changed to also delete and rewrite the record. The result contradicts T166.
T176: UNMET `logical-names.test.ts` was not reported as run, and the claimed passes come from weakened tests.

Out-of-scope changes also mean the phase is not done:
- The critic argv now forces `--max-turns 1`.
- The `critic.call` error outcome was renamed to `MALFORMED`.
- The recorded-152 `expected.json` was reformatted.
- A language-check exclusion was added to testkit.
- The stub critic helper was rewritten.
- `debug-pins.ts` was left in the tree.

VERDICT 31cf239c99acfdaa: REJECTED
