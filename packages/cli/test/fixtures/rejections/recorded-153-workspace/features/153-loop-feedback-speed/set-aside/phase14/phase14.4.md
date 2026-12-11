# Phase 14 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE14-EVIDENCE.md:

Phase 14 is not done: the budget accounting in `perTaskEvidenceOf` is still inconsistent, which is what T198 and F153-SC-012 are about.

**The defect.** In the task loop (`per-task.ts`, ~174-194), the size of a task section is estimated as `heading + Σ rendered.bytes`. The section is later built with `lines.join("\n")`, which adds one `"\n"` per file. The estimate therefore undercounts by one byte per file. Each file is added to `shown` once the estimate says it fits. Then `admitSection(lines.join("\n"))` measures the real piece, and it can fail at the boundary. When it fails, the section is dropped silently. Its paths are neither added to `excluded` nor removed from `shown`.

**What follows.**
- A path can be reported in `shown` while its text is absent from `text`, and it is not named under `NOT-SHOWN` either.
- That breaks the F153-SC-012 guarantee that every path is shown or named. The claimed "shown + notShown covers every path exactly once" holds only when no section lands on a boundary.
- The same off-by-n sits in the `Changes outside every task` section.
- The final `byteLength` guard cannot catch this, because it only checks the bound, not that `shown` matches `text`.

**Why the tests miss it.** The 200-round property test checks `shown + notShown` against the input paths, not against the paths actually present in `text`. A boundary hit would therefore go unnoticed.

**Other weaknesses:**
- Under very small budgets, the final candidate `text` alone, and the empty text, drop the `NOT-SHOWN` names from the rendered output. The paths survive only in the returned `notShown`.
- The fixed-point loop is argued to be monotone, but greedy admission does not guarantee that.
- The `@ts-expect-error` cases are not enforced by the test run, which only strips types.

The earlier-phase timing loosening in the cli tests is disclosed and not part of this verdict.

T184: MET
T185: MET
T186: MET
T187: MET
T188: UNMET shown can list a path whose section was dropped, so it is neither in the text nor under NOT-SHOWN
T189: MET
T190: MET
T191: MET
T192: MET
T193: MET
T194: MET
T195: MET
T196: MET
T197: MET
T198: UNMET section size undercounts join newlines, so admitted sections can be silently dropped and shown disagrees with text
T199: MET

VERDICT 6677e7873623ca57: REJECTED
