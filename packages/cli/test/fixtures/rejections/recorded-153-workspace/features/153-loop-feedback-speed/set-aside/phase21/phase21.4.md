# Phase 21 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE21-EVIDENCE.md:

T295 is not shown to be met: its test never checks that both executions appear in the result. The other tasks look met, but one unmet task means rejection.

T295 requires a command that fails only beside another to run twice, the second time alone, with both executions stated in its result. The test confirms the double run only through the counter file's even line count. For the result it asserts a single `exitCode === 1` in the gate record. Its own comment concedes the gap: the record names the first execution and "the counter's even line count names the second". `runTheGateCommandsInBatches` builds each `GateCommandResult` from `placed.result` alone. The diff has no code that states the rerun in that result, and no assertion that it does.

The `sourceChangedPathsOf` filter, which drops `specs/` and `.specstride/` paths from the changed set, departs from the task's `changedPathsOf(workdir)`. I judged it defensible: without it, ticking tasks.md would widen every selection through WS-5. It is a deviation the implementer should have flagged against T290.

T292 asserts that the two sleepers' recorded spans overlap by more than 300 ms rather than that the gate takes under 1.8 s. That is an adequate proof of concurrency, so I did not count it against the task.

T280: MET
T281: MET
T282: MET
T283: MET
T284: MET
T285: MET
T286: MET
T287: MET
T288: MET
T289: MET
T290: MET
T291: MET
T292: MET
T293: MET
T294: MET
T295: UNMET the test shows the double run only through the counter file; it never checks that both executions are stated in the result
T296: MET
T297: MET
T298: MET
T299: MET
VERDICT bac7dadb2c7e212a: REJECTED
