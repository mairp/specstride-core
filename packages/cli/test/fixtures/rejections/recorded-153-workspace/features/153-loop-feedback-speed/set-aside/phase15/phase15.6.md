# Phase 15 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE15-EVIDENCE.md:

The phase is rejected because the runtime's own check of this tree failed, which contradicts the implementer's claim of a green suite.

- **The check result:** the runtime fact block records the `check` command with `"exit":1` and `"flaky":[1,1]`, so it failed on both runs against tree fingerprint `cd0fc8df…`. The implementer claims `npm test` exited 0 in every workspace. The pasted check output lists every workspace as exit 0 but shows no final run status, so it does not settle the conflict. The fact block is the runtime's record and outranks the claim.
- **T207:** this task requires every named test file to pass, and the suite does not pass on the checked tree.
- **Tests changed to match the new behavior:** the existing test "a secret in the change blocks the commit…" in `run-feature.test.ts` was moved to `profile: parity` so it would keep passing. That is defensible, but it makes the claim "the full suite is green with the switch on" weaker.
- **Smaller gaps:** T201 uses a 70,000-byte file and a window override instead of the 60,000 bytes the task names, and T206 reads the critic window from an environment variable instead of the role plan. The implementer explains both, so I did not count them against the tasks.

T200 to T206 look implemented in the diff.

T200: MET
T201: MET
T202: MET
T203: MET
T204: MET
T205: MET
T206: MET
T207: UNMET the runtime's own check exited 1 (flaky [1,1]) on this tree, contradicting the claimed green suite
VERDICT 4c67b16274dd52ed: REJECTED
