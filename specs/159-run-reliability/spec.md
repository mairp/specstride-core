# Feature Specification: A run is reliable on a real host

**Feature Branch**: `feat/159-run-reliability` (a label: Spec Kit creates no branch in this repository; the directory is `specs/159-run-reliability`)

**Created**: 2026-12-15

**Status**: Specified; its eight clarifications ruled by the owner on 2026-12-15; revised once after an adversarial review (`prompts/159-run-reliability/research/R5-red-team-spec.md`: three blockers and eleven majors, each corrected below). Not planned, not built. No constitution is amended (`constitution-grounding.md`). The feature adds no stop reason, exit code, run state, notice mark or kill class. It widens five closed sets, each a ruling: annex X row 230 (the values of `discovery`), the integrity kinds (row 66), the noted kinds, the preamble kinds (a new set), and the switch table of annex X §X.7 (one key per changed behaviour).

**Input**: The owner's ask of 2026-12-15 (`prompts/159-run-reliability/README.md`): "Prepare the specification to address all issues make sure after evals are tested reconcile locally and remote". Four research reports and one adversarial review, their anchors verified (`grounding-ledger.md`, L-159-01 … L-159-28), joined into decisions (`research-synthesis.md`, D-159-01 … D-159-13).

**Sources**: Specs 103 (the pass loop), 105 (verification), 107 (the launch contract's commands), 116 (check integrity), 119 (the front door), 141 (the parity oracle), 143 (the survivor search), 148 (the check runner), 153 (loop feedback speed), 154 (concurrency and parallelism), 155 (true rejections), 156 (the native format). The grounding of stage 1: `specs/159-run-reliability/constitution-grounding.md`.

**Platform**: Linux and macOS are both first-class (feature 100, Decision 12; F100-FR-025).

## What this feature is

The first engine run of feature 158, on a host of twenty-two threads with another loop live, was rejected twice on tests its tasks never touched, told its proposer to "fix the CODE it points at", watched that proposer edit the engine's own source for four sessions, and was stopped after three hours and forty-five minutes with no task ticked. None of that was the proposer's fault alone: every link was a gap or a defect in this product. This feature closes each one where it lives.

The second run, with the same documents and a hand-rigged verification plan, approved its first phase in under an hour. Feature 159 makes that rig the default: **the gate decides on declared commands; a failure is attributed to the phase or outside it and the feedback says which; the proposer's edits outside every task's files are detected and told to the critic; progress means a task-named file or the evidence changed; the tests that failed have margins that hold under load; the runner has one command builder; the front door accepts what its launchers pass; `contract derive` reads its flags.**

| In scope | Behaviour | Story | Lands in |
|---|---|---|---|
| A loaded document is the declaration: discovery gates nothing; a phase with no declared command is unchecked, loudly | US1 | C |
| A failing command is attributed; a pass alone annotates, never clears; the feedback says which kind of failure it is | US2 | C |
| A change to a file no task names is detected, noted, told to the critic and named in the feedback | US3 | C |
| Progress is a task-named file or the evidence; an idle pass ends | US4 | C |
| The two tests that failed take margins; a killed holder is waited for; an expired hold is named | US5 | A |
| One command builder; the files that signal process groups run alone | US6 | A |
| `--live`, `--no-live` and relative paths are accepted by `run`; a missing document is refused | US7 | B |
| `contract derive` reads `--comment-selects`, `--learning-mode`, `--applied-file` | US8 | B |
| A path that does not exist is prose, not a command | US9 | B |
| The heading form is said once | US10 | B |
| Every added output exists only where its switch is on; under parity nothing changes | US11 | A, B, C |

### Out of scope

- The inventory record of a verification document: F158-FR-021, task T010 of feature 158.
- mol's own phase parser and its habit of appending `--no-live` (mol's repository); the host skills
  (their repositories); the reference engines (never modified, XVIII).
- A verdict that changes because a second execution passed: F155-FR-034 stands; CQ-159-02 asks
  whether the owner wants it amended, and the recommended answer is no.
- A sandbox that denies the serial proposer a write (posture is detect; VIII, DP-008/011 stay).
- The divergence register's rows DV-120 and DV-122; the gaps of 012; the `batch` verb.
- Restoring `SPECSTRIDE_LIMITS` for a run is an act of the launch, not of the product: it is ruled
  in CQ-159-08 and written in the runbook.

## User stories

### US1 — The gate decides on declared commands (P1)

As a consumer who declared verification commands in a document, I run the engine and each phase's
gate decides on those commands alone; what the engine discovered by itself is never the reason a
phase is rejected.

#### Acceptance criteria

- [ ] On a repository whose toolchain discovery finds a test command, a run started with `--verification-commands <document>` whose document sets no `discovery` holds no `toolchain-discovery` command in the plan of the run (PT-159-001).
- [ ] The same document with `"discovery": "all"` holds the discovered commands, as before this feature (PT-159-001).
- [ ] A run started without a document keeps every discovered command (PT-159-001).
- [ ] A phase of a document-loaded run with no declared command is named in the plan's assumptions and in the digest as unchecked; it is neither rejected nor passed for that reason (PT-159-002).
- [ ] The plan carries the assumption "discovery is off: a verification-commands document is loaded" (PT-159-003).
- [ ] With the key of F159-FR-001 off, or under `SPECSTRIDE_PROFILE=parity`, all four lines above read as they do on `main` today (PT-159-027, CT-159-006).

### US2 — A failure is attributed (P1)

As a proposer, I am told whether the gate failed on the work of my phase or on something outside it,
and I am never sent to edit a file no task names.

#### Acceptance criteria

- [ ] A declared command whose every attributable failing test id lies in a file no task of the phase names and that did not change since the phase began is attributed `outside-the-phase`; one whose failing ids all lie in named or changed files is `in-scope`; otherwise `mixed`; a failure with no attributable id is `in-scope` (PT-159-004).
- [ ] A failing command that ran in a batch of one is run once more alone, as a failed member of a larger batch already is; a pass alone keeps the first exit result, adds `flaky: [<batch>, <alone>]`, and clears nothing (PT-159-005, PT-159-006).
- [ ] The gate's feedback begins with the heading of F105-FR-006, then the four lines of its kind: `in-scope` is today's frame verbatim; `outside-the-phase` says that no task of the phase names the failing files and that the proposer must not edit them; `mixed` names the in-scope ids first (PT-159-008).
- [ ] The proposer's prior-rejection block carries the same kind and the same sentence, for a gate failure, a critic rejection and a commit-gate rejection alike (PT-159-009).
- [ ] A gate failure outside the phase spends one unit of the red-gate budget and none of the reject limit, as every gate failure does; the red-gate stop line and the digest name the command, its failing files and the attribution (PT-159-007).

### US3 — The proposer's scope is known (P1)

As a critic, I am shown every change no task of the run names, and the proposer is told to undo it.

#### Acceptance criteria

- [ ] The run's task-named path set holds every file path a task's text names, read through `pathsNamedByTheTextOfATask` from the task list as it stood when the phase began, plus the evidence document, the verification documents and the three feature files; a task whose text names no path names nothing (PT-159-010).
- [ ] A change made since the phase began to a path outside that set — the paths a `git diff --name-only` against the phase-entry commit reports, and the untracked paths — is detected at the pre-critic scan and at the unit boundary, noted as `out-of-scope-change`, carried in the fact block, and listed under "Changes outside every task" with "no task names this path" (PT-159-011, PT-159-012).
- [ ] Nothing is refused or reverted: the posture is detect (PT-159-011).
- [ ] The critic's instruction says that a change no task names is rejected unless a task's done-when requires it, and names the paths (PT-159-013).
- [ ] The feedback of a rejected phase lists the paths and says to undo the change or name the need in the evidence (PT-159-014).

### US4 — Progress means progress (P1)

As an owner, a proposer session that edits nothing my tasks name ends by itself, in minutes, not
after three quarters of an hour.

#### Acceptance criteria

- [ ] A pass made progress when a file named by an open task of the phase changed or the evidence document grew — its size increased — with the rules of F103-FR-016 for background jobs and ignored paths kept; a change to any other file is not progress (PT-159-015).
- [ ] A pass with no progress for `roles.proposer.idleSec` seconds, counted from the last progress, is ended by the `progress_stall` watchdog with kill class `futility`, and counts toward the no-progress breaker (PT-159-016).
- [ ] `SPECSTRIDE_LIMITS=off` lifts neither the idle ceiling nor the no-progress breaker (PT-159-017).
- [ ] The digest names the ceiling and the seconds idle (PT-159-018).

### US5 — The engine and its tests under load (P1)

As an owner on a loaded host, the two tests that failed twice on 2026-12-15 pass every time, and the
engine does what they assert.

#### Acceptance criteria

- [ ] `host-hold-154.test.ts` writes its hold with a horizon of at least sixty seconds and shortens the record once the pause is observed, so that no boot latency under load can expire the hold before the pass reads it (PT-159-019).
- [ ] The engine writes one terse line when the hold it read before a pass has expired by the time the pass would start: `hold expired before the pass: <account> <reset time>` (PT-159-019).
- [ ] After the kill rung, `stopTheWorker` waits until the holder is gone, for at most `KILL_SETTLE_MS` (2 000 ms), before it returns; the survivor search's answer follows it (PT-159-020).
- [ ] `group-run.test.ts` asserts the settle with a holder that is slow to be reaped (PT-159-020).
- [ ] Both files pass alone and inside the whole suite at the runner's default concurrency in twenty runs of twenty on the loaded host — checked by the orchestrator before the pull request, not by a test of the suite (recorded in the plan's Debug Log).

### US6 — The runner has one builder (P2)

As a maintainer, `npm test` and `npm run test:parallel` run a workspace's files under the same rule.

#### Acceptance criteria

- [ ] `scripts/ci-test.mjs` builds every workspace command through `commandOf`; the line it reports for each workspace is byte-identical to today's, on the serial path and on the parallel path (CT-159-002).
- [ ] Every file of `ALONE_FILES` runs alone, one at a time, after the rest of its workspace (CT-159-003).
- [ ] `ALONE_FILES` is a sorted data table in `scripts/ci-test-lib.mjs` naming the files that start and signal real process groups (CT-159-003).

### US7 — The front door accepts its launchers (P2)

As a launcher built by another tool, I pass `--no-live` and a relative `-s` and the engine runs.

#### Acceptance criteria

- [ ] `specstride run … --no-live` and `… --live` are accepted as no-ops and listed in the usage (PT-159-021).
- [ ] A relative `--specs`/`-s` and a relative `--verification-commands` are resolved against the directory the process was started in — captured at entry, before the engine enters the workdir — and made absolute before the plan of the run is built (PT-159-022).
- [ ] A named document that is missing, unreadable or empty is refused with exit 3 and its path named; it is never silently replaced by another source (PT-159-022).
- [ ] The protocol integer is 1; the usage is at or under 2,240 bytes (CT-159-004).

### US8 — `contract derive` reads its flags (P2)

As the run skill, I pass `--comment-selects relaunch` with `--comment` and the option is narrowed as
F107-FR-035 says.

#### Acceptance criteria

- [ ] `specstride contract derive --repo . --feature specs/x --comment "…" --comment-selects relaunch` is accepted and the contract's `configuration.comment.changed` holds the option (PT-159-023).
- [ ] `--comment-selects` without `--comment` is refused as F107-FR-035 says (PT-159-024).
- [ ] `--learning-mode` and `--applied-file` reach the pipeline command (PT-159-025).

### US9 — A path that does not exist is prose (P3)

As a task author, an error message I quote in back-ticks is never executed.

#### Acceptance criteria

- [ ] A back-ticked span whose first token is path-like — it carries `/`, or ends in `.ts`, `.mjs`, `.js` or `.sh` — and names no existing file is not a declaration: no command, no blocker (PT-159-026).
- [ ] The same form naming an existing script declares it (PT-159-026).

### US10 — The heading form is said once (P3)

As a task author, I am told which phase heading every reader accepts.

#### Acceptance criteria

- [ ] The grammar's annex states that `## Phase N: title` is the form and the dash is tolerated (CT-159-005).
- [ ] The task-list template and the plan prompt emit the colon (CT-159-005).

### US11 — Nothing changes under parity (P1)

As the owner of the oracle, I run the four hundred and eighty-nine fixtures after this feature and
every golden is as it was.

#### Acceptance criteria

- [ ] Under `SPECSTRIDE_PROFILE=parity`, and with every key this feature adds set off, the plan of a run, the gate's feedback, the fact block, the events, the digest and the stop lines are byte-identical to `main` (CT-159-006).
- [ ] The oracle's suite and the generated-data check pass on the pull request of each part (CT-159-006).

## Requirements

Every changed behaviour sits behind one key of annex X §X.7, on by default, whose parity column reads `off`, as row 87 does for `discovery.enabled`. The key names below follow the grammar of the existing keys; the plan confirms each against `config-keys-sources.json`.

### The gate decides on declared commands

- **F159-FR-001**: Where the engine call names a verification-commands document, the commands the toolchain discovery found MUST NOT be selected for any gate of the run. The document opts back in with `"discovery": "all"`; `"discovery": "none"` keeps its meaning; where the call names no document, discovery contributes as before. Key: `verification.discovery.deferToDocument`, default on, parity off.
  - origin: F105-FR-015 (four equal sources); F105-FR-016 (`"discovery": "none"`); constitution XIV (`:392-397`)
  - disposition: amend — the default where a document is loaded; annex X row 230 gains `all`
  - test: PT-159-001, PT-159-027; CT-159-006
  - divergence: DV-159-01 (the default with a document)
- **F159-FR-002**: A phase of a document-loaded run with no declared command MUST be recorded as unchecked in the plan's assumptions and in the digest; it MUST NOT be rejected, and MUST NOT be passed, for that reason. Same key.
  - origin: constitution XIV ("recorded as unchecked, never as rejected and never as passed"); F105-FR-016
  - disposition: new
  - test: PT-159-002
  - divergence: under DV-159-01
- **F159-FR-003**: The plan of a document-loaded run MUST carry the assumption "discovery is off: a verification-commands document is loaded" among its `assumptions`. Same key.
  - origin: F105-FR-016; `discoveryIsOffAssumption` (`packages/verification/src/plan/create.ts:114`)
  - disposition: amend (the wording covers the default)
  - test: PT-159-003
  - divergence: under DV-159-01

### Attributing a failure

- **F159-FR-004**: When a declared command of a phase gate fails, the runtime MUST attribute it. The file of a failing test id is the `location` the check result recorded for it; an id with no recorded location is in phase. An id is outside the phase where its file is named by no task of the phase, as the task list stood when the phase began, and is among neither the paths a `git diff --name-only` against the phase-entry commit reports nor the untracked paths at the scan. All in phase gives `in-scope`; all outside gives `outside-the-phase`; otherwise `mixed`. Key: `verification.gate.attribution`, default on, parity off.
  - origin: F153-FR-052 (changes outside every task); F155-FR-031 (the marks); `packages/verification/src/summary/failing-test-ids.ts`
  - disposition: new
  - test: PT-159-004
  - divergence: under DV-159-02
- **F159-FR-005**: A failing command that ran in a batch of one MUST be run once more alone, as a failed member of a batch of more than one already is. A pass alone MUST leave the first exit result as the runtime observed it, add the `flaky` condition with both results, and clear nothing: the gate is cleared by the next attempt or by the owner. Same key.
  - origin: F148-FR-016; F155-FR-034 ("no mark replaces an exit result"); `packages/check-runner/src/batch/run-batch.ts:226-229` (`statedTogether`); `packages/cli/src/engine/run-feature.ts:1390-1396`
  - disposition: amend (F148-FR-016 extended from batches of more than one to every batch)
  - test: PT-159-005, PT-159-006
  - divergence: under DV-159-02
- **F159-FR-006**: A gate failure attributed `outside-the-phase` MUST spend one unit of the red-gate budget of the phase and none of the reject limit, as F153-FR-020 rules every gate failure. The red-gate stop line of F153-FR-021 and the digest MUST name the command, its failing files and the attribution.
  - origin: F153-FR-020; F153-FR-021; constitution VIII (`:279-281`)
  - disposition: new (F153-FR-020 and F153-FR-021 unchanged)
  - test: PT-159-007
  - divergence: under DV-159-02
- **F159-FR-007**: The gate's feedback MUST begin with the heading of F105-FR-006 and continue with the four lines of one preamble kind, a closed set: `in-scope` (today's frame, verbatim), `outside-the-phase`, `mixed`. The kind MUST be chosen from the attribution of the failed commands; its lines MUST come from a data table of `@specstride/contracts`. Key: `verification.feedback.kinds`, default on, parity off.
  - origin: F105-FR-006; F153-FR-016; `packages/verification/src/gate/feedback.ts:76-84`
  - disposition: amend (the frame gains kinds)
  - test: PT-159-008; CT-159-001 (the bytes of each kind)
  - divergence: DV-159-03
- **F159-FR-008**: The proposer's prior-rejection block MUST carry the preamble kind and, for `outside-the-phase`, the sentence that no task of the phase names the failing files and that the proposer MUST NOT edit them — for a gate failure, for a critic rejection and for a commit-gate rejection alike. Same key as F159-FR-007.
  - origin: F155-FR-017 (the hint reaches the proposer); F153-FR-016; `packages/cli/src/engine/run-feature.ts:6135`
  - disposition: new
  - test: PT-159-009
  - divergence: under DV-159-03

### The proposer's scope

- **F159-FR-009**: The run's task-named path set MUST hold every file path a task's text names, read through `pathsNamedByTheTextOfATask` from the task list as it stood when the phase began, and MUST also hold the evidence document, every verification document and `spec.md`, `plan.md`, `tasks.md` of the feature. A task whose text names no path names nothing. The evidence and those documents are never out of scope.
  - origin: F153-FR-052; `packages/layer-parallel/src/scope.ts:285`; annex X row 66 (`task-list-changed`)
  - disposition: new
  - test: PT-159-010
  - divergence: under DV-159-04
- **F159-FR-010**: A change made since the phase began to a path outside the task-named set MUST be detected at the pre-critic scan and at the micro layer's unit boundary, by the comparison of 116 against the phase entry; noted with the kind `out-of-scope-change`; carried in the fact block's protected facts; and listed under "Changes outside every task" with "no task names this path". The posture is detect: nothing is refused and nothing is reverted. The note is neutral, as F142-FR-066 rules. Key: `integrity.taskScope`, default on, parity off. `out-of-scope-change` joins `INTEGRITY_KINDS` of `packages/integrity` (annex X row 66) and `NOTED_KINDS`; the breach set of `packages/layer-micro` is not touched.
  - origin: F116 (check integrity; the library at `packages/integrity/src/protected/`); F142-FR-066; constitution III (`:186-187`)
  - disposition: new (a class of protected change; a tenth integrity kind)
  - test: PT-159-011, PT-159-012
  - divergence: DV-159-04 (the fact block is hashed into goldens)
- **F159-FR-011**: The critic's instruction MUST say that a change no task names is rejected unless a task's done-when requires it, and MUST name the paths.
  - origin: constitution IX; F142-FR-067
  - disposition: new
  - test: PT-159-013
  - divergence: under DV-159-04
- **F159-FR-012**: The feedback of a rejected phase MUST list the paths detected as out of scope and say: "no task of this phase names: …; undo the change, or name the need in the evidence".
  - origin: F153-FR-016
  - disposition: new
  - test: PT-159-014
  - divergence: under DV-159-04

### Progress and limits

- **F159-FR-013**: A pass MUST count as progress only where a file named by an open task of the phase changed or the evidence document grew — its size increased. The rules of F103-FR-016 for background jobs and for ignored paths stand. A change to any other file is not progress. Key: `loop.progress.taskFiles`, default on, parity off.
  - origin: F103-FR-016
  - disposition: amend
  - test: PT-159-015
  - divergence: DV-159-05
- **F159-FR-014**: A pass with no progress for `roles.proposer.idleSec` seconds, counted from the last progress, MUST be ended by the `progress_stall` watchdog with kill class `futility`, and MUST count toward the no-progress breaker (stop reason `proposer_no_progress`). `SPECSTRIDE_LIMITS=off` MUST lift neither the ceiling nor the breaker.
  - origin: constitution VIII; F118 (pass supervision); F103-FR-003; `packages/core/src/pass-supervision/watchdogs/reasons.ts:24-30`
  - disposition: new (a config key)
  - test: PT-159-016, PT-159-017
  - divergence: none (a limit)
- **F159-FR-015**: The digest line of a pass ended by the ceiling MUST name the ceiling and the seconds idle; where the value is unknown it MUST say `null`.
  - origin: constitution XI
  - disposition: new
  - test: PT-159-018
  - divergence: none

### The engine and its tests under load

- **F159-FR-016**: The contract of F154-FR-041 stands: a hold is read before a pass, and a hold that has expired is ignored. `host-hold-154.test.ts` MUST write its hold with a horizon of at least sixty seconds and MUST shorten the record once the pause is observed. The engine MUST write one terse line when the hold it read has expired by the time the pass would start: `hold expired before the pass: <account> <reset time>`.
  - origin: F154-FR-041 (unchanged); `packages/cli/src/engine/run-feature.ts:4307-4308`; `packages/cli/test/engine/host-hold-154.test.ts:193,253`
  - disposition: new (a test's margin; one line of telemetry)
  - test: PT-159-019
  - divergence: none (the hold is already a ruled difference from the reference, which has none)
- **F159-FR-017**: After the kill rung, `stopTheWorker` MUST wait until the holder is gone, polling `processIsGone`, for at most `KILL_SETTLE_MS` (2 000 ms), before it returns. The survivor search MUST take its answer after that wait.
  - origin: F143-FR-018
  - disposition: amend (probed at once: `packages/cli/src/engine/group-run.ts:256`; the ladder at `worker-supervisor.ts:248-280`)
  - test: PT-159-020
  - divergence: none

### The runner

- **F159-FR-018**: `scripts/ci-test.mjs` MUST build every workspace command through `commandOf` of `scripts/ci-test-lib.mjs`, on its serial path as on its parallel path; the line reported for each workspace MUST stay byte-identical.
  - origin: feature 153, US3 and CT-153-43; `scripts/ci-test.mjs:43`; `scripts/ci-test-lib.mjs:49-60`
  - disposition: amend
  - test: CT-159-002
  - divergence: none
- **F159-FR-019**: Every file of `ALONE_FILES` — a sorted data table of `scripts/ci-test-lib.mjs` naming the files that start and signal real process groups — MUST run alone, one at a time, after the rest of its workspace, under the one line reported for that workspace.
  - origin: commit `81e66f93` (the cap of two, 2026-11-13); `scripts/ci-test-lib.mjs:37-49`
  - disposition: new
  - test: CT-159-003
  - divergence: none

### The front door and the wiring

- **F159-FR-020**: `run` MUST accept `--live` and `--no-live` (no value) as no-ops and MUST list both in its usage. The protocol integer MUST stay 1.
  - origin: F119-FR-005; F156-FR-014 (the accepted-flag table)
  - disposition: amend (two rows join the accepted-flag table)
  - test: PT-159-021; CT-159-004
  - divergence: DV-159-07 (the table)
- **F159-FR-021**: `run` MUST capture its working directory at entry and resolve a relative `--specs`/`-s` and a relative `--verification-commands` against it, making them absolute before the plan of the run is built, as `-w` already is. A named document that is missing, unreadable or empty MUST be refused with exit 3, its path named; it MUST NOT be replaced silently by the document of the control plane.
  - origin: F105-FR-013, F105-FR-016, F105-FR-039; F119-FR-006; the reference (`/root/specstride/orchestrator.sh:326-342,856-860`)
  - disposition: new (a restoration of the reference's rule)
  - test: PT-159-022
  - divergence: none
- **F159-FR-022**: The routed `contract derive` MUST read `--comment-selects` (refused without `--comment`, as F107-FR-035 says), `--learning-mode` and `--applied-file`, and MUST pass them to the pipeline's command.
  - origin: F107-FR-035; `packages/pipeline/src/contract/commands/derive.ts:104-107,691`
  - disposition: defect — defined since the first import, read by no routed handler (`packages/cli/src/engine/handlers.ts:480-545`)
  - test: PT-159-023, PT-159-024, PT-159-025
  - divergence: none (a restoration)
- **F159-FR-023**: A back-ticked span of a task line whose first token is path-like — it carries `/`, or ends in `.ts`, `.mjs`, `.js` or `.sh` — MUST declare a command only where that token names an existing file: absolute, or relative to the repository root. Where it names none, the span is not a declaration: no command and no blocker. Key: `verification.literal.existingPath`, default on, parity off.
  - origin: F105-FR-015; `packages/verification/src/sources/literal.ts:279-284`
  - disposition: amend (narrowed)
  - test: PT-159-026
  - divergence: DV-159-08
- **F159-FR-024**: The annex of the tasks grammar MUST state that `## Phase N: title` is the form and that `## Phase N — title` is tolerated; the task-list template and the plan prompt MUST keep the colon.
  - origin: B-2024 (the explicit heading rule of the adapter, `packages/spec-formats/src/adapters/speckit-tasks.ts:8,96`)
  - disposition: new (a document)
  - test: CT-159-005
  - divergence: none

### Parity

- **F159-FR-025**: Every output this feature adds — a plan assumption, a preamble kind, a note, a fact, a digest line, a stop line — MUST exist only where its key is on. Under `SPECSTRIDE_PROFILE=parity` every key MUST read off. The gate of each landing part MUST run the oracle's suite and the generated-data check.
  - origin: constitution XVIII (`:451-469`); annex X §X.7; feature 141
  - disposition: new (the rule that binds the rest)
  - test: CT-159-006
  - divergence: none

## Landing

The feature lands in three parts, in this order, each its own pull request and its own constitution
check kept short (CQ-159-07):

| Part | Requirements | Stories | A closed set it touches | A ruling it needs |
|---|---|---|---|---|
| **A — the engine and its tests under load; the runner** | F159-FR-016 … 019, 025 | US5, US6, US11 | none | none |
| **B — the front door and the wiring; the literal source; the guidance** | F159-FR-020 … 024, 025 | US7 … US11 | the accepted-flag table | DV-159-07, DV-159-08 |
| **C — the gate and the proposer** | F159-FR-001 … 015, 025 | US1 … US4, US11 | annex X rows 66 and 230; the noted kinds; the preamble kinds; the §X.7 table | DV-159-01 … 05; CQ-159-01 … 04 |

## Success criteria

- [ ] **SC-1** — With a document loaded on a repository whose discovery finds a test command, the plan of the run holds zero discovered commands; with `"discovery": "all"` it holds them all (PT-159-001).
- [ ] **SC-2** — On a fixture whose declared command fails on a file no task names: the command is rerun once alone; a pass alone leaves the first result and adds `flaky`; the feedback kind is `outside-the-phase`; the red-gate stop line names the command, its files and the attribution (PT-159-004 … PT-159-009).
- [ ] **SC-3** — A proposer change to an unnamed file appears under "Changes outside every task" as "no task names this path", in the critic's instruction and in the feedback; nothing is refused (PT-159-010 … PT-159-014).
- [ ] **SC-4** — `host-hold-154.test.ts` and `group-run.test.ts` pass twenty runs of twenty alone and inside the whole suite at the runner's default concurrency, with the host loaded (recorded by the orchestrator before the pull request of part A).
- [ ] **SC-5** — `specstride run … --no-live -s specs/x/tasks.md --verification-commands plan.json` is accepted and the plan's `specPath` is absolute; a missing document exits 3 (PT-159-021, PT-159-022).
- [ ] **SC-6** — `specstride contract derive … --comment "…" --comment-selects relaunch` is accepted and the option is narrowed (PT-159-023).
- [ ] **SC-7** — Under `SPECSTRIDE_PROFILE=parity` every golden is byte-identical to `main`, for each of the three parts (CT-159-006).
- [ ] **SC-8** — The usage of `run` is at or under 2,240 bytes; the cold start at or under 150 ms p90 (CT-159-004).

## Clarifications

Answered by the owner on 2026-12-15, in one round: **A for all eight** — the recommended answer each time
(`packages/contracts/data/rulings-159.json`, pinned by its test).

| # | Question | A | B | C | Recommended | Anchors | Status |
|---|---|---|---|---|---|---|---|
| CQ-159-01 | What does a loaded document do to discovered commands? | A loaded document is the declaration: discovery gates nothing, unless the document says `"discovery": "all"`; a phase with no declared command is unchecked (F159-FR-001, F159-FR-002) | Keep today's default; every document of every feature must remember `"discovery": "none"` | Discovered commands become informational everywhere, document or not | **A** — the constitution's XIV names no third source; C is a larger parity step | F105-FR-015/016; annex X row 230; XIV `:392-397`; L-159-12 | answered A 2026-12-15 |
| CQ-159-02 | A command fails, then passes alone. May the gate go on? | No: the first exit result stands, `flaky` records both, and the gate is cleared by the next attempt or by the owner — F148-FR-016 and F155-FR-034 as they stand (F159-FR-005) | Yes: amend F148-FR-016 and F155-FR-034 so a pass alone lets the gate go on, with a divergence row | No rerun for a batch of one | **A** — the gate decides on exit results alone (II); a second execution is not a verdict | F148-FR-016; F155-FR-034; `run-batch.ts:226-229`; B1 of R5 | answered A 2026-12-15 |
| CQ-159-03 | How is a proposer confined to its tasks' files? | Detect: note the change, tell the critic, name it in the feedback; refuse nothing (F159-FR-010) | Refuse and revert the edit where the harness offers a sandbox | Leave it to the critic's judgment with no note | **A** — III orders detection, VIII keeps containment an opt-in, and the library exists | III `:186-187`; `packages/integrity/src/protected/`; L-159-04, L-159-05 | answered A 2026-12-15 |
| CQ-159-04 | The idle ceiling's default, `roles.proposer.idleSec` | 900 seconds | 600 seconds | 1800 seconds | **A** — fifteen minutes is thrice the longest reading pass observed on 2026-12-15 and a third of the blind session | F103-FR-016; `accounting.ts:724`; `reasons.ts:30`; L-159-07, L-159-08 | answered A 2026-12-15 |
| CQ-159-05 | What does `run` accept of the reference engine's flags and paths? | `--live` and `--no-live` as no-ops; relative paths resolved against the directory of entry, as the reference does; a missing document refused (F159-FR-020, F159-FR-021) | Relative paths and the refusal only; mol learns not to append the flag | Neither; mol's launchers adapt | **A** — mol's launcher is owned here and the flags are presentation only | F119-FR-005; `engine-args.ts:61-104`; `orchestrator.sh:326-342`; L-159-13, L-159-15, L-159-27 | answered A 2026-12-15 |
| CQ-159-06 | Does the runner get a lane for the files that signal process groups? | Yes: `ALONE_FILES`, after the settle of F159-FR-017 (F159-FR-019) | No: the settle and the one builder are enough | Run the whole CLI suite one file at a time | **A** — the runner's own note says the failure is load; the lane costs minutes | `ci-test-lib.mjs:37-49`; `81e66f93`; CT-153-43 | answered A 2026-12-15 |
| CQ-159-07 | How is the feature implemented and landed? | Through the engine after the run of 158 ends, proposer `dsh:zai/glm-5.3-flash` and critic `dsh:compass-gpt5-high/gpt-5`, in three stacked pull requests: A, then B, then C after CQ-159-01 … 04 are ruled | Through the engine, in one pull request | By hand, without the engine | **A** — A needs no ruling and makes the suite trustworthy for the rest; one pull request of twenty-five requirements with a small proposer repeats the first run of 158 | F of R5; the record of 158's runs | answered A 2026-12-15 |
| CQ-159-08 | `SPECSTRIDE_LIMITS=off` is set on this host. For engine runs from now on? | The launch restores the limits: the stage's environment sets the variable empty, so the ceilings and breakers of F103 apply | Keep the host's setting; rely on the critic | Restore the limits and raise the pass ceiling to one hour | **A** — the limits exist for exactly the session 2026-12-15 produced | `kernel/src/limits/index.ts:4,20`; L-159-08 | answered A 2026-12-15 |
