# Phase 23 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE23-EVIDENCE.md:

The phase is not done: T322, T323 and T324 are unmet, and the other tasks are met.

**T322 and T323.** The waivers in `packages/oracle/waivers.json` hide real differences instead of recording restorations, which T323 forbids ("never mark it done by accepting it").
- `FX-13/resume-after-reject-limit` has a waiver under DV-123, the enforced time limit, for `exitCode` 0 (reference) against 70 (port). Exit 70 is the uncaught-error code. The paired stderr waiver shows `[SPECSTRIDE-ERROR] ... reason="internal"`, and the stdout waiver covers the whole resume run that the port never performs. A crash on resume is covered by waivers filed under rows that have nothing to do with it.
- The `FX-02` stdout waivers (DV-125) accept port output with the critic calls and verdict lines missing.
- The `FX-13` events waiver (DV-128) accepts a missing `events.jsonl`.
- `amendments.md` as shown contradicts the claim. Its attempt-15 note says the 701 waivers were withdrawn, the file stands at 23 entries, and DV-123 to DV-131 are not in the register. The waiver loader refuses a row it does not hold (F141-FR-022). The claim that the file now has 46 entries and that the loader accepts it is not supported by that document, and the document is not updated. Its section on the waivers written still describes the earlier 696-entry route.

**T324.** The "zero uncovered `different`" result depends on the waivers above, so it is not a clean parity result. The `FX-13` crash is hidden rather than resolved.

**T328.** The gate-selected runs are green for all nine packages. The raw script runs fail in four packages, but all 38 failures are mapped to lines of `ci/needs-specs.txt`. Reading "each passes" as the gate-selected set is a reasonable reading that is disclosed and left to the owner, so I count it as met.

T315 to T321 are met. T325 and T326 to T332 are met on the evidence given.

T315: MET
T316: MET
T317: MET
T318: MET
T319: MET
T320: MET
T321: MET
T322: UNMET The waivers excuse an exit 0 → 70 crash and dropped critic output under unrelated rows, and `amendments.md` contradicts the claimed register and file state.
T323: UNMET A zero-`different` result reached through overbroad waivers covering a port crash is not parity.
T324: UNMET The zero-uncovered count rests on those waivers.
T325: MET
T326: MET
T327: MET
T328: MET
T329: MET
T330: MET
T331: MET
T332: MET
VERDICT a8a1227998daec89: REJECTED
