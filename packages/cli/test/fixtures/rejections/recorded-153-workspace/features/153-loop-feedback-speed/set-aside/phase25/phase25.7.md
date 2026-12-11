# Phase 25 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE25-EVIDENCE.md:

Phase 25 is not done: T359 is unmet, and the implementer's claim for it points at the wrong test.

- **T359:** the task wants the case "CT-153-28 no pre-critic result either" in `loop-speed-critic-input.test.ts`, asserting that no later critic prompt holds a rule id, a path of a hit, or the corrective block. The case in that file is named "no scan result and no corrective block in any critic prompt (T180)". It checks only for a `cg-` rule id and the corrective heading, and never for the path of a hit (here `creds.txt`). The evidence cites `ct-153-26-153.test.ts` as satisfying T359, but that is T350's unit test and has nothing to do with critic prompts.
- **Runtime facts:** T350, T351, T354, T355, T359 and T360 are not in the runtime-checked units, so their status rests on the implementer's claim and the diff. For T350, the schema file shows as MISSING at the repo-root path, but the test reads it under `specs/153-loop-feedback-speed/`.
- **Other tasks:** T349, T352, T353, T356, T357 and T358 are runtime-checked with exit 0, and the diff matches the claim wherever it was shown.

T349: MET
T350: MET
T351: MET
T352: MET
T353: MET
T354: MET
T355: MET
T356: MET
T357: MET
T358: MET
T359: UNMET the case does not assert that no critic prompt holds the path of a hit, and it is not named "CT-153-28 no pre-critic result either"; the claim cites an unrelated test
T360: MET
VERDICT f38ac00207dcdd41: REJECTED
