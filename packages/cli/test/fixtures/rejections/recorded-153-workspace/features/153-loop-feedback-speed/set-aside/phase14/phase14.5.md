# Phase 14 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE14-EVIDENCE.md:

Phase 14 has one real defect left, in the budget accounting that this attempt claims to have repaired. The reserve for the `NOT-SHOWN` list leaves out the `"\n"` that joins it to the sections.

- **Where it happens:** the fixed-point loop sets `free = totalBudgetBytes - reserve`. `reserve` is `byteLength(notShownSectionOf(excluded))`, and sections may fill up to `free`.
- **Why it breaks:** the final candidate `${text}\n${listed}` costs `used + 1 + reserve`, so it can exceed the budget by 1 byte.
- **What the fallback does:** the code then falls to the count line, and finally to the bare `text`. For a single short left-out path, the count line (about 30 bytes) is longer than the list (about 26 bytes) and also does not fit.
- **Example:** one task naming `src/a.ts` and `src/b.ts`, with budget = size of the section holding only `a` plus the reserve for `b`. `notShown` is `["src/b.ts"]`, but the text names `b` nowhere.
- **What this violates:** F153-FR-052 and F153-SC-012, which require that no changed path is neither shown nor named.
- **Why the tests miss it:** the 200 seeded runs never land on this edge. The new boundary test only checks the section's own size and one byte less, not the reserve boundary.
- **Unrelated nit:** a task whose files were all already shown under an earlier task gets no section at all, though the one-section-per-task rule says it should.

The other tasks look met from the diff. `T199` is the one I could not fully check: the new `critic-input/index.ts` exports only `evidence`, and the diff does not show how `pins` is exported.

T184: MET
T185: MET
T186: MET
T187: MET
T188: UNMET a left-out path can be named nowhere because the reserve omits the join newline, off by one at the budget edge
T189: MET
T190: MET
T191: MET
T192: MET
T193: MET
T194: MET
T195: MET
T196: MET
T197: MET
T198: UNMET budget accounting still off by one: reserve ignores the "\n" before NOT-SHOWN, so `notShown` can be named nowhere in the text
T199: MET
VERDICT bc0eeec1ecc9b14d: REJECTED
