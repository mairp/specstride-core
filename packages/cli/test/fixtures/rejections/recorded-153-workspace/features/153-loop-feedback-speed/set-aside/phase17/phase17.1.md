# Phase 17 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE17-EVIDENCE.md:

Phase 17 is mostly delivered, but T233 is not met, so I reject it.

**T233.** The task says `evidenceRef` is the name of the record T231 writes. That record's logical name is `attempt:<N>:<k>:<n>:verification` (`GATE_RECORD_NAME`). The engine builds `gateRecordName` with `k` set to `"1"`, so the name has four parts. `verification.ended` still emits `evidenceRef: attempt:${phase}:${ordinal}:verification`, which has three parts and names nothing the gate wrote. The red-gate notice's `record` field uses the same three-part form. For a gate that could not run (code 3), no record is written at all, yet `evidenceRef` still points at one. No test pins the `evidenceRef` value against the record's name, which is why the suite stays green.

Two smaller points do not change the verdict. `check.started` and `check.ended` are both emitted after the gate has finished, so the pair is not timed around the run. The T235 test uses a 5 s limit instead of the 1 s the task names; it still shows the declared limit applies, not 1,800 s.

T221: MET
T222: MET
T223: MET
T224: MET
T225: MET
T226: MET
T227: MET
T228: MET
T229: MET
T230: MET
T231: MET
T232: MET
T233: UNMET evidenceRef is a three-part name that does not match the record's four-part logical name, and it names a record that code 3 never writes
T234: MET
T235: MET
T236: MET

VERDICT 9a819036b4ba3752: REJECTED
