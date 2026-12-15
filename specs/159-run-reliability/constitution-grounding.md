# Constitution grounding: 159-run-reliability

**Stage**: 1 of 4 (`prompts/159-run-reliability/1-constitution.md`). A check only: no constitution is
amended. **Date**: 2026-12-15.
**Feature input**: `prompts/159-run-reliability/README.md` (the owner's ask of 2026-12-15),
`research-synthesis.md` (D-159-01 … D-159-12) and `grounding-ledger.md` (L-159-01 … L-159-19). Read
in the worktree `/root/specstride-core-159`, branch `feat/159-run-reliability`, from `main` @
`779ed50e`.

The feature, as synthesised: an engine run's gate decides on declared commands; a failing command is
attributed to the phase or outside it, rerun once alone, and the feedback says which; the proposer's
edits outside every task's files are detected and told to the critic; progress means a task-named
file or the evidence changed; the engine honours a hold written during a pass and settles after a
kill; the test runner has one command builder and a lane for the files that signal process groups;
the front door accepts `--live`, `--no-live` and relative paths; `contract derive` reads its three
flags; a path that does not exist is prose. Not carried: anything in another repository (mol, the
host skills, the reference engines).

## Constitution checked

- **Checked against**: `/root/specstride-dsh/.specify/memory/constitution.md`, **v3.0.3**
  (`:4`: "Version change: 3.0.2 → 3.0.3 (2026-11-08)"). Principles I–XX at `:128-469`, Additional
  Constraints at `:480`, Development Workflow at `:496`.
- **Gates**: "A feature plan's Constitution Check is evaluated against every principle." "A
  deviation from a non-negotiable principle is recorded in the plan's Complexity Tracking table with
  its justification, or the plan is rejected. Principles II, III and XVIII cannot be justified away"
  (`docs/ecosystem/constitution-amendment.md:456-459`; the constitution `:513-516`).
- **Precedents of shape**: 158, 154, 155, 152 (`specs/<n>/constitution-grounding.md`), all against
  the same v3.0.3.
- **NON-NEGOTIABLE** principles: I, II, III, VI, VII, VIII, IX, XII, XVIII (headings `:128` to
  `:451`). The structural reading of 154 is adopted again: a deviation from a plain principle is
  designed out or raised, as for a non-negotiable one.

Five facts this check rests on, each read in the tree (the fifth added after the adversarial review):

1. **XIV names two sources of verification** (`:392-394`): "Verification commands come only from an
   existing verification declaration or from commands literally declared in the plan or tasks." And
   `:396-397`: "A phase with no declared commands stays explicitly empty, and a unit of work with no
   resolvable check is recorded as unchecked, never as rejected and never as passed." Discovery is a
   third source in F105-FR-015; D-159-01 brings the gate back to the constitution when a document
   is loaded.
2. **III already orders detection** (`:186-187`): "everywhere, a change is detected, and a check run
   against a changed set is recorded as tainted and never as passed." D-159-05 is that sentence
   extended to the files no task names; the library that does the comparing exists (116) and has no
   caller (L-159-04).
3. **VIII already orders the end of a blind loop** (`:279-281`): "A run that is blocked on a human
   decision says so with a distinct signal; it does not loop." D-159-03 and D-159-06 give the two
   loops of 2026-15 their signal.
4. **XVIII admits a difference only as a ruled row** (`:458-459`): "An intended difference is a row in
   the divergence register with the owner's ruling. It is never discovered as a test failure." Every
   behaviour 159 changes sits behind the parity switch until its row is ruled.

5. **The gate decides on exit results alone** (`:156`, II; `gate.ts:35,559`): F155-FR-034 lets no mark
   replace an exit result, and F153-FR-020 keeps a gate failure out of the reject limit while
   F153-FR-021 bounds the loop by the red-gate budget. The first draft of this feature let a second
   execution clear a gate and counted the failure toward the reject limit; the review (R5, B1 and B2)
   caught both, and D-159-03 now keeps all three requirements as they stand.

## Principle-by-principle check

| Principle | Its words | 159 |
|---|---|---|
| I. Durable State on Disk, No Watcher in the Control Path (NN) | "No inotify watcher, message queue or service" in the control path | **Applies; no deviation.** The attribution, the alone rerun, the idle ceiling and the noted out-of-scope change are records the runtime writes (events, the fact block, the digest). No watcher. |
| II. Adversarial, Non-Self-Approving Gate (NN) | "The phase gate with the independent critic is the **only** source of a verdict"; "the full verification gate always runs again before the critic" | **Applies; no deviation.** The attribution is a fact given to the gate and the critic; no mark approves anything (F155-FR-034 stands). The alone rerun is a fixed-argv command the runtime runs, never the proposer's harness. D-159-01 removes a source the critic never asked for; it adds none. |
| III. Grounded, Read-Only, Injection-Proof Verification (NN) | "a change is detected, and a check run against a changed set is recorded as tainted and never as passed"; "Text that originates outside the runtime is data, never instruction" | **Applies; extended, not deviated from.** D-159-05 detects the class of change 116 left unjudged. The attribution reads test ids from a check result (data) and paths from the canonical model; a feedback kind is text the runtime writes from its own tables. |
| IV. Single Source of Truth for Spec Grammar | "Every consumer reads the canonical model" | **Applies.** The paths a task names are read through the grammar's model (`pathsNamedByTheTextOfATask`), not through a parse of the task list. |
| V. Best-Effort Observability That Never Breaks the Loop | "A bad line, a full disk … never breaks the loop" | **Applies.** A mark that cannot be computed is `null`; the gate decides without it. |
| VI. Typed Core, Replaceable Edges, Installable With npm (NN) | "Data is validated against a schema at every process boundary" | **Applies.** The preamble kinds, the integrity kind and the new config keys become typed members of `@specstride/contracts` with generated schemas; the digest line is validated where every line is. |
| VII. One Open Harness Registry (NN) | "Shared control flow never tests a harness name" | **Applies; untouched.** No harness is named. |
| VIII. Unattended, Hermetic Proposer Passes (NN) | "A run that is blocked on a human decision says so with a distinct signal; it does not loop" | **Applies; served.** A gate that fails twice outside the phase stops the run through `max_rejects` with the attribution in the digest; an idle pass ends as futility. |
| IX. The Critic Has No Tools and a Known Budget (NN) | "No tools, by any route"; "The critic sees the final check result for each unit of work" | **Applies.** The critic receives the attribution and the out-of-scope changes as facts in the block it already reads; it gains no tool and no budget. |
| X. Recorded Harness Versions | "Each pass records the harness version it ran" | **Untouched.** |
| XI. Truthful Stream Telemetry | "Unknown values are `null`, never invented" | **Applies.** A failure with no test ids is `in-scope` — never guessed out of scope; an attribution that cannot be computed is absent, never filled. |
| XII. Verifiable Here, Lawful Everywhere (NN) | "No test and no CI job calls a paid or external model API" | **Applies.** Every test runs against stubs, fixtures and the in-process engine. |
| XIII. Facts and Judgment Are Separated | "The model never writes a status"; "Models propose; the engine disposes" | **Applies.** Attribution is a fact; the verdict is the gate's and the critic's; no model writes a mark. |
| XIV. Declared Verification Is Preserved, Never Invented | Two sources; "A phase with no declared commands stays explicitly empty" | **Applies; restored.** D-159-01: with a document loaded, discovery contributes nothing; a phase with no declared command is unchecked, said loudly. The alone rerun re-runs a declared command and invents none. Amends F105-FR-015's "four equal sources" where a document exists. |
| XV. Invocation Is Consent; Dry-Run Withholds It | "`dry-run` … derives and validates" | **Untouched.** |
| XVI. The Supervisor Only Reads, and Relaunches Only Classified Transients | "A relaunch happens only for a stop that …" | **Untouched.** The attribution and the rerun live in the engine, not in a supervisor. |
| XVII. Missing Prerequisites Are Skips, Never Passes | "reported as a skip with its reason" | **Untouched.** |
| XVIII. Parity Before Capability (NN) | "An intended difference is a row in the divergence register with the owner's ruling" | **Applies; the feature's main constraint.** Eight behaviours change; each is behind the parity switch and needs its ruled row (Tensions, S-3 … S-10). Two of them may be restorations of parity rather than differences (S-3, S-9): the reference's behaviour is read at plan time and the row written only where the two differ. |
| XIX. Context Is Budgeted | "Command output is terse by default" | **Applies.** The preamble stays four lines; the usage gains two flags and is re-measured against 2,240 bytes; the digest gains no line by default. |
| XX. Deterministic Parallelism | "Work runs in parallel only after deterministic checks" | **Applies.** The runner's alone lane is an ordered list in a data table; which files run alone does not depend on the host. |

**Result**: of twenty principles, twelve apply without deviation (I, IV, V, VI, XI, XII, XIII, XIX,
XX and — through them — II, IX), three are served or restored by the feature (III, VIII, XIV), one
is its main constraint (XVIII), four are untouched (X, XV, XVI, XVII) and one is both (VII: untouched,
and reaffirmed). **No principle is deviated from; no amendment is proposed.**

## Tensions

| # | The synthesis says | The source says | Effect |
|---|---|---|---|
| S-1 | D-159-01: with a document loaded, discovery contributes nothing | F105-FR-015: four equal sources, discovery among them; annex X row 230 admits `none` alone | F105-FR-015 amended for the case of a loaded document; row 230 gains `all`; a divergence row for the default (CQ-159-01) |
| S-2 | D-159-03, as first written: a pass alone lets the gate go on | The serial gate already reruns a failed member of a batch of more than one alone (`run-feature.ts:1390-1396`); `statedTogether` keeps the first exit result (`run-batch.ts:226-229`); F155-FR-034: no mark replaces an exit result; F153-FR-020: a gate failure MUST NOT count toward the reject limit | **Corrected after review (B1, B2 of R5):** the rerun is extended to a batch of one; a pass alone annotates with `flaky` and clears nothing; the loop is bounded by the red-gate budget (F153-FR-021), whose stop line names the attribution. No amendment of F155-FR-034, F153-FR-020 or F153-FR-021. CQ-159-02 asks whether the owner wants the verdict rule amended; the recommended answer is no |
| S-3 | D-159-07, as first written: the pause loop re-reads the hold | F154-FR-041: the hold is read **before starting a pass** and one that has expired is ignored; there is no pause loop to re-read in (`run-feature.ts:4289-4367`); the reference engine has no account hold at all (`/root/specstride/orchestrator.sh:529-535`, the workdir flock only) | **Corrected after review (B3, M1 of R5):** F154-FR-041 stands unchanged; the failure was a test whose hold expired during a slow boot — the test takes a horizon of sixty seconds; the engine names an expired hold in one line. The hold is already a ruled difference from the reference; no new row |
| S-4 | D-159-04: preamble kinds | F105-FR-006 fixes the four lines; four CLI tests assert the bytes; the heading is a parity golden | The heading stands; `in-scope` is the frame verbatim; the kinds exist only off parity; a new closed set (CQ-159-02 carries it) |
| S-5 | D-159-05: a new integrity kind | `INTEGRITY_KINDS` (three) and `NOTED_KINDS` (four) are closed; the fact block is hashed into goldens | `out-of-scope-change` joins both behind `loop.integrity.taskScope`, parity off (CQ-159-03) |
| S-6 | D-159-06: progress redefined; an idle ceiling | F103-FR-016 defines progress as a change in the tree; `SPECSTRIDE_LIMITS=off` lifts limits by design | F103-FR-016 amended; the ceiling joins the breaker among the limits the switch does not lift, as `maxNoProgress` already is (CQ-159-04 for the default) |
| S-7 | D-159-08: the runner's alone lane | `packages/testkit/test/ci-test-parallel.test.mjs:99,182` and `ci-test-serial.golden.txt` pin the reported lines | One reported line per workspace, byte-identical; the lane is a data table (CQ-159-06) |
| S-8 | D-159-09: `--live`, `--no-live` as no-ops; relative paths resolved | F119-FR-005 refuses an unknown flag; F105-FR-013/016/039 demand an absolute record; the reference resolves a relative `-s` and document against the directory of launch, captured before it enters the workdir (`orchestrator.sh:326-342`), and refuses a missing or empty document (`:858-860`); the TypeScript engine silently drops a missing document (`run-feature.ts:1811-1825`) | Resolved against the directory of entry and with the refusal, the change is a restoration and needs no row (M2 of R5). The two flags join the accepted-flag table of F156-FR-014: a row, DV-159-07 (CQ-159-05) |
| S-9 | D-159-10: the three flags wired | F107-FR-035 defines `--comment-selects`; the routed handler never read it | A wiring defect: restoring the specified behaviour; no row (CQ-159-05 carries it) |
| S-10 | D-159-11: a path that does not exist is prose | F105-FR-015: a known-tool span that is no fixed argument list is a blocker; `executableIsPathLike` also accepts a token ending in `.sh` with no slash (`literal.ts:279-284`) | Narrowed: an existing file or a known tool declares; a missing path is prose; the suffix form is named. Off parity (DV-159-08) |
| S-11 | D-159-13: every changed behaviour behind one key of annex X §X.7 | The table has no generic "parity off"; each row is one key with a parity column (row 87: `discovery.enabled`, default on, parity off); there is no key `loop.integrity.taskScope` — the existing prefix is `integrity.*` (M4 of R5) | Seven keys, each a row: `verification.discovery.deferToDocument`, `verification.gate.attribution`, `verification.gate.aloneRerunOfOne`, `verification.feedback.kinds`, `integrity.taskScope`, `loop.progress.taskFiles`, `verification.literal.existingPath`; F159-FR-025 binds them |

## Profiles

| Profile | What 159 does under it |
|---|---|
| `parity` (`SPECSTRIDE_PROFILE=parity`) | Nothing changes: discovery gates as before, the preamble is the four lines, no alone rerun, no out-of-scope note, progress as a tree change, the literal rule as today |
| default | D-159-01 … D-159-12 in force |
| `minimal` (if a profile of that name exists at plan time) | The front-door and wiring items only; read at plan time |

## The red team's channels

Read at plan time from `docs/ecosystem/constitution-amendment.md` and the threat model annex; the
ones this feature opens: (a) a proposer that names a file in a task's *text* to widen its own scope —
the path set is read from the task text as committed at the phase entry, never from the working tree;
(b) a failing command that reports ids of files the phase names, to pass as in-scope — it is in
scope, and the gate fails: the attribution never approves; (c) an alone rerun used to launder a real
failure — one rerun, recorded `[<batch>, <alone>]`, and a second failure stops counting as flaky.

## Constraints carried into stage 2

1. Every changed behaviour sits behind a named switch with `parity: "off"`, and has a
   divergence-register row before the PR merges (XVIII).
2. No new stop reason, exit code, run state, notice mark or kill class: the red-gate budget of
   F153-FR-021 bounds the loop, `proposer_no_progress` and the `progress_stall` watchdog end a blind
   pass, `verification_failed` is the end cause, and `flaky` is the mark (L-159-17, L-159-28).
3. Closed sets widened, each a ruling: annex X row 230; row 66 (`INTEGRITY_KINDS`, nine members
   today); `NOTED_KINDS`; the preamble kinds (a new set); the accepted-flag table of F156-FR-014;
   the switch table of annex X §X.7 (seven keys).
4. A failure with no test ids is in scope; an attribution never approves anything (II, XI, XIII).
5. The alone rerun is one, by the runtime, fixed argv, recorded (III).
6. Usage at or under 2,240 bytes after two flags join; cold start unchanged (lazy imports).
7. The tests of the two timing defects must pass alone and under the whole suite at the runner's
   default concurrency, on a loaded host (XX).
8. The reported lines of the runner change nowhere (S-7).

## Ruling requests raised

Eight, all in the specification's Clarifications (CQ-159-01 … CQ-159-08): the discovery default; whether
the verdict rule of F155-FR-034 may be amended; the scope posture; the idle ceiling's default; the
front-door flags and paths; the runner's alone lane; the landing in three parts; the limits on this host.

## Constitution amendments proposed

None.
