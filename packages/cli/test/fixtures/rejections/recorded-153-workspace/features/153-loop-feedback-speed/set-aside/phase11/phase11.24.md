# Phase 11 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE11-EVIDENCE.md:

Phase 11 is not done: T159 fails, and T161 with it. The tests, the handler, the registration and the fixture are in place, and `npm test` passes in every package.

**T159.** The claim says the script no longer refers to `rows.ts` and works independently of it. The diff contradicts that:
- `ledger-method.mjs` line 4 still carries the comment "3-decimal rounding used by rows.ts print".
- The script copies the logic of `rows.ts`, and this attempt changed `rows.ts` to match. Examples are the `Object.hasOwn(..., "concurrent")` guard, the diagnostician start/done pairing, and the median taken in milliseconds before the conversion to seconds.
- `expected.json` therefore looks fitted to the implementation instead of derived independently by the ledger method.
- `expected.json` also lists almost every row, including the `not-in-events` ones. That makes the "every other row is `not-in-events`" check in T160 close to vacuous.

**T161.** This task requires fixing `rows.ts` until T160 passes without editing T159. Here `rows.ts` and the T159 artefacts were changed together in the same attempt, so the requirement is not shown.

**Smaller points that did not change a verdict.**
- T150 checks only the first 8 characters of the secret as a fragment, not every substring of length 8 or more.
- The README for T158 claims a commit scan with 0 hits, but the diff shows no evidence of that scan.

T147 is met: the test now validates the `--json` output with Ajv against the schema. The schema was rewritten in this phase to match the output, which is a weakness but not a failure.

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
T158: MET
T159: UNMET ledger-method.mjs still references rows.ts and mirrors its logic; expected.json looks fitted to rows.ts and the claim of independence is contradicted by the diff
T160: MET
T161: UNMET rows.ts and the T159 artefacts were changed together in this attempt, so "without editing T159" is not shown
VERDICT 7adf85ec7d4f55e8: REJECTED
