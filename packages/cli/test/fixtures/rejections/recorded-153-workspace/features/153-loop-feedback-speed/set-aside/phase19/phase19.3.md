# Phase 19 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE19-EVIDENCE.md:

Phase 19 is not done: the runtime's own check exited 1, and the output-cap path does not do what T260 specifies.

**1. The runtime's check failed.** The fact block says the unit's `check` command exited 1, was not cached, and its freshness was current (`flaky: [1,1]`). The transcript of `npm test` shows every workspace at exit 0, which does not match that. The facts outrank the implementer's claim and the pasted output, and nothing explains the gap. A failing check on a tree whose new files all pass their own tests is consistent with another surface still failing, such as lint or format on the new `.mjs`, `.txt` and `scripts/` files. The evidence does not rule that out.

**2. The output cap never ends the child early.** In `collect` (`scripts/ci-test-lib.mjs`), the `data` handler sets `over = true` when the cap is crossed. The `SIGKILL` is only issued in the `done` callback, which runs on the stream's `end` event. That event comes only after the child has already finished or closed its pipe. A runaway child therefore keeps running and being read, and only its status is turned non-zero at the end. T260 says that beyond the cap the run "ends the child", and this does not.

**3. The cap test cannot catch this.** The cap case in T257 passes because the noisy child terminates on its own. It checks only that the status is non-zero and that the stderr note appears. It does not check that the child was ended early.

**Smaller point.** The exception added to `product-rules-vocabulary.ts` is not named by any task. It is plausible and matches the existing precedent in that file, so it is not what I am rejecting for.

T253 to T256, T258, T259, T261 to T265 and the parallel path demonstrated end to end look consistent with the diff.

T257: UNMET cap proof passes only because the child exits on its own; it does not show the child being ended
T260: UNMET kill on cap is issued only at stream end, so the child is not ended early
T253: MET
T254: MET
T255: MET
T256: MET
T258: MET
T259: MET
T261: MET
T262: MET
T263: MET
T264: MET
T265: MET
T266: MET
VERDICT 10e80913bfb1cf9a: REJECTED
