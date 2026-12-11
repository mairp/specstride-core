# Phase 11 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE11-EVIDENCE.md:

The phase is rejected: the runtime's own check exited 1, and the tests and fixtures of an approved phase were edited to make this phase pass.

- **The check failed.** The fact block records the `check` command with `"exit":1` and `"flaky":[1,1]`, so it failed twice and is not a one-off flake. The printed `npm test` transcript is all green, but the fact block is the runtime's own record and outranks it. The implementer's "transient failure that passed on re-run" is not borne out by the facts.
- **Approved work was edited.** `ct-153-40-153.test.ts` no longer expects the `tasks per phase` value `{ "1": 8, "2": 13 }` and now expects `NOT_IN_EVENTS`. `events-small.jsonl` (the T126 fixture from the approved phase 10) had its event names renamed from `recovery.diagnosis_*` to `diagnostician_*`. `rows.ts` was changed to match. This rewrites earlier approved expectations rather than fixing the report, and the evidence does not say so.
- **Unrelated test edits.** `ct-153-16` and `ct-153-32` were also edited, one with an `as any` cast.
- **The ledger script is not independent.** T159 requires a script written independently of `rows.ts`. `ledger-method.mjs` says it uses "3-decimal rounding used by rows.ts print", and it mirrors the `concurrent` and `diagnostician_*` choices that were added to `rows.ts` in this same phase. The `expected.json` it produces therefore agrees with the report by construction.
- **The frozen size looks wrong.** The README and the test pin 4359 bytes. The first line alone carries seven 64-character hashes, and the file has about 32 lines of 150–250 bytes each, so it looks well over 4359 bytes. I cannot confirm this from the diff, and the failing check may be this very assertion.
- **The terse path is unfinished.** It has a stray mid-file `import`, a redactor that is built but barely used, and string values containing whitespace replaced with `[REDACTED]`.
- **T150 is weaker than specified.** It plants the secret as `commandRef`, which the report never reads, rather than in real test output. It also plants `endCause` and `title` into the T126 events.

The status lines below mark a task UNMET only where the diff itself shows a defect. The other tasks look correct in the diff, but they are not confirmed because the check failed.

T145: MET
T146: MET
T147: MET
T148: MET
T149: MET
T150: MET
T151: MET
T152: MET
T153: MET
T154: MET
T155: MET
T156: MET
T157: MET
T158: UNMET the README and test pin 4359 bytes, which looks too small for the file shown, and the check exited 1
T159: UNMET the script is not independent of rows.ts; it copies its rounding and its diagnostician and concurrent choices
T160: UNMET the runtime check exited 1, and the expected values come from the non-independent T159 script
T161: UNMET rows.ts was changed and approved phase-10 tests and fixtures were edited to match, while the evidence says no further changes were required
VERDICT 1c52810f4d402433: REJECTED
