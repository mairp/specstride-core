# Research: The verb `orchestrate`, composed

Learnings about the sources of 158: where something really lives, what the source says against the
synthesis and stage 1, and the decisions this spec takes on them. No status reports. Rows are those
of `prompts/158-orchestrate-composed/grounding-ledger.md` (L-T, L-C, L-R) unless a spec or a file is
named. Code was read in `/root/specstride-core-158` at `9a8d278a` on `feat/158-orchestrate-composed`.
Each decision carries its evidence on the next line as `kind`, `confidence`, `contradicts`,
`validation`.

## Where the errata live

- **The stage prompt names the wrong file for S1 to S5.** `research-synthesis.md` has no errata
  section (232 lines, §1 to §10). The five rows are at `constitution-grounding.md:50-58`. The spec
  cites them there.

## What exists today

- **The delegated judgment is less wired than "imported by no file".** `delegateBatch` returns a
  draft in memory (`delegate.ts:140-220`); it writes nothing, and on the final batch it calls
  `completeWhenSettled` and discards the result (`:212-218`). The write and the
  verification-commands documents belong to `runTheCompletion`, which is private to `derive.ts`
  (`:476-512`). And no product code builds a `HarnessRegistryPort`: the type is at
  `ports.ts:130-139`, its only other reader is `delegate.ts`, and no adapter implements `complete`
  (`harness/src/port/port.ts:18-27` lists it; `adapter-dsh/src/start-pass/index.ts` is a
  `startPass` door; `createHarnessPort` has no caller outside the harness package).
  kind: fact · confidence: high (grep counts: 0, 0, 1) · contradicts: L-T04 ("wiring into
  `contractDeriveHandler`" is not enough) · validation: `grep -rl judgment/delegate`,
  `grep -rl createHarnessPort`, `grep -rn 'complete[:=(]' packages/adapter-*/src`
- **`launchCommand` launches the newest pipeline and returns no run id.** `pipelineId =
  newestPipelineId(controlRoot)` (`launch.ts:440`), the run id is minted inside (`:494-495`), and
  `LaunchCommandResult` carries `lines`, `exit`, `mode`, `handshakeCalled`, `launchRecordWritten`
  only (`:293-302`). A foreground supervision needs the run it launched: the spec adds a
  `pipelineId` seam to `LaunchCommandDeps` and two fields to the result (F158-FR-011).
  kind: fact · confidence: high · contradicts: nothing; the synthesis did not look · validation:
  read `launch.ts:268-302`, `:438-447`, `:494-512`
- **`launchCommand` takes no comment record into the handshake.** `request: { pipeline, launcher }`
  (`:512`); the comment reaches `launch` only as `parsed.commentShown` for the dry run (`:401`).
  F107-FR-034's "launch MUST compare the hash" is read against the promoted contract by the launch
  checks (`contract-validated`, `launch-checks/checks.ts:46`), not by the handshake.
  kind: fact · confidence: medium (the comparison's line was not read) · contradicts: nothing ·
  validation: `grep -n comment launch.ts`
- **Valueless flag: two exits in the tree.** The front door's parsers give 127
  (`router/inspect-args.ts:17`, F119-FR-005, register row B-0235); `launch`'s own parser gives 2
  (`modes.ts:57`, `:154-164`); `wait` gives 3 for a usage error (`wait.ts:65-72`, F129-FR-029). The
  spec takes 127 for a valueless flag and 2 for the others (F158-FR-002), as the stage prompt
  rules.
  kind: fact · confidence: high · contradicts: nothing · validation: the three files read
- **Validate prints nothing on success; promote and render print one line each.** `validate.ts`
  returns `stdout: ""` at exit 0; promote prints `promoted to validated: <id>` (`:245`); render
  prints `rendered <path>` and `bundle <path>` (`render.ts:193`). The judgment step's line is
  `[SPECSTRIDE-JUDGMENT]` with keys `batch, recorded, remaining, state, delegated?`
  (`contract/commands/lines.ts:88-94`). There is no validate, promote or render product line
  (`:71, 88, 95, 111` are the four). So "each step with its line" means the command's own output;
  the verb adds no label (F158-FR-009).
  kind: fact · confidence: high · contradicts: nothing · validation: `grep -n 'stdout:'` in the
  three command files
- **The ceilings reach validate only.** `ValidateArgs.ceilings` exists (`validate.ts:44`);
  `renderContract` takes `(input, learning?)` and nothing else (`render.ts:72-75`); `derive(input,
  learning?)` likewise (`derive.ts:673`). `resolvedCeilings()` is the default `{5, 86_400}`, not a
  reader of user configuration (`validate/supervision.ts:37-39`); the CLI must read
  `supervise.maxRelaunches` (default 2) and `supervise.wallClockSec` (default `derived`) itself
  (`catalogue-data.ts:2722-2745`).
  kind: fact · confidence: high · contradicts: the synthesis §3 G4 ("pass neither … to derive,
  validate and render") and the stage prompt's "passed to derive, validate and render" · validation:
  the three signatures read
- **The learning port has no builder in the product.** `LearningBindingRulesPort`
  (`ports.ts:185-192`) is referenced by the three commands and one test only; `deriveLearningBlock`
  (`learning/src/binding.ts:224`) and `validateLearningBinding` (`:325`) are the functions a port
  wraps. The composition root builds it (F158-FR-008). `@specstride/learning` is outside the
  `mayImport` set of the pipeline layer (`ports.ts:33-37`), so the builder belongs in the CLI,
  reached by relative path as `handlers.ts:52-55` reaches the view.
  kind: decision · confidence: high · contradicts: nothing · validation: `grep -rl
  LearningBindingRulesPort packages`
- **`SPECSTRIDE_HARNESS` has no alias row.** `harnessNameFrom` reads it (`delegate.ts:96`,
  `:103-104`); `alias-table.json` and the catalogue hold 0 hits for the name (CQ-158-08). The
  catalogue row of the key has layers `F E U` and no `P` (`catalogue-data.ts:2710-2719`), which is
  the anchor for "never project configuration".
  kind: fact · confidence: high · contradicts: nothing · validation: `grep -n SPECSTRIDE_HARNESS`
- **The order of the harness name is 107's, not the ranks'.** user configuration, then the
  environment, then the flag (`delegate.ts:93-107`), against L-T15's environment at rank 4 over
  user configuration at rank 6. S3 confirmed; the spec restates 107's order (F158-FR-007).
  kind: fact · confidence: high · contradicts: L-T15 as read into 107 · validation: read
- **The terms gate is not on `launch`'s path.** `launch.ts`, `launch-handshake.ts` and
  `launch-checks/*.ts` hold 0 hits for "terms". The gate is asked before every harness-port
  operation (`port.ts:105`, `createHarnessPort` `:239`) and by the engine call's role resolution
  (`commands/launch-roles.ts:73, 85-93`, imported by `run-feature.ts`). So the delegated judgment
  passes the gate through the port, and the launch passes it where the engine call does.
  kind: fact · confidence: high · contradicts: the stage prompt's "`launchCommand` with its six
  checks and the terms gate" and stage 1's "where `launch` evaluates it today" · validation:
  `grep -n -i terms` over the launch files
- **A dry run that judges writes the completion's documents too.** `runTheCompletion` writes the
  verification-commands documents under the repository root (`derive.ts:499-510`). CQ-158-02's B
  is widened from "only the draft" to "the draft and those documents" (F158-FR-010).
  kind: fact · confidence: high · contradicts: stage 1 t5 (narrowed to the draft) · validation:
  read `:476-512`
- **`stopped` has two exits.** §R.7's exit map gives `stopped` 2 (`spec 123 :259`;
  `supervisor/verbs.ts:258`); the root's `exitCodeForState("stopped")` gives 22
  (`executor/exit.ts:40`). `orchestrate` follows §R.7 (DV-158-06).
  kind: fact · confidence: high · contradicts: nothing · validation: read
- **`digestLineOfThePipeline` is the terminal test and the replay.** It reads the newest
  supervision record, the run's `state.json`, and returns the last `[DIGEST]` line only for
  `completed`, `failed` or `stopped` (`state-readers.ts:216-235`); `waitHandler` already prints it
  after a change (`handlers.ts:283-289`, F100-FR-180). `runWait` returns on the first change or at
  `wait.timeoutSec` (`wait.ts:362-380`), so a supervision is a loop of `runWait` calls with the
  returned token as the cursor.
  kind: decision · confidence: high · contradicts: nothing · validation: read
- **A `orchestrate` on a live run would clobber the contract.** The pipeline id is a function of the
  feature directories (`features.ts:141`), derive writes at `pipeline:<id>:contract`
  (`layout.ts:23`, `handlers.ts:579`), and the running root's contract lives at the same name. The
  state guard refuses 24 before any write (F158-FR-003, DV-158-02) where `launch` attaches
  (`launch.ts:470-474`).
  kind: decision · confidence: medium (the overwrite follows from the names; not exercised) ·
  contradicts: nothing · validation: PT-158-007
- **Anchors that drifted.** `runLaunchChecks` is `pipeline/src/launch-checks/checks.ts:370` and
  `LAUNCH_CHECKS` `:46-86` (the synthesis and stage 1 say `contract/launch-checks/checks.ts:46-100`;
  no such directory). `resolveRelaunchOwner` is `owner.ts:32-38` (stage 1: `:29-65`). Glossary row
  12 is `consolidation.md:58` and row 46 `:107`; `:90` is decision 34 (compatibility projection),
  as cited. Stage 1's `handlers.ts:634` for "launch's dry-run prints nothing under parity" is a
  doctor comment; the rule is F107-FR-039 / F100-FR-176 and `lines.ts:129-131`. Table 2's rows are
  in `packages/pipeline/data/relaunch-root.table.json` (R-14 `:208`, R-15 `:231`, R-16 `:254`,
  R-21 `:323`, R-22 `:334`, R-23 `:345`, R-24 `:356`), evaluated by `evaluateRootTable`
  (`root-table.ts:234`).
  kind: fact · confidence: high · contradicts: L-R2a, stage 1 t3/t4 anchors · validation: read
- **The verb table and the protocol table are not the same 21 rows.** `verbs.ts` lists
  `--protocol`, `launch`, `unlock`, `wait`, …; `cli-protocol.json` lists `tripwire clear`, `contract
  derive`, … (`protocol` 1, keys `schema, note, annex, protocol, commands, outputModes, budgets,
  judgmentExchange, judgmentSchema`). "Agree" means: the verb is in both; the test is
  `packages/contracts/test/protocol.test.ts`. The default usage is about 1,165 bytes by a parse of
  the table (21 rows), leaving roughly 1,075 bytes of the 2,240 (`usage.ts:23, 36-43`); the
  budget test is the authority, not this estimate.
  kind: fact · confidence: medium (the estimate is a parse, not the function) · contradicts: nothing
  · validation: `usageWithinLimit()`
- **The old brand's carriers.** 226 files under `packages/` and `tools/` carry `mixture-of-loops`
  outside tests, fixtures and `old/`: 214 under `packages/oracle/`, 12 elsewhere (listed in
  F158-FR-020). `[MOL-` or `MOL_` appears in nine source files outside tests. The existing rule
  keys on legacy `.sh`/`.py` names (`product-rules-packaging.ts:64-73`) and on the as-is
  placeholders used as a path component (`:119-136`); `.mixture-of-loops/` is already a placeholder
  (`layout-old-side.json:12, 2555`), which is why `retro.ts:56` passes today. The register ends at
  DV-120 (`consolidation.md:1019`) while `register-map.json` runs to DV-122 (`:1048`).
  kind: fact · confidence: high · contradicts: nothing · validation: the greps of this section

## Divergences from mol and from the sources (DV-158)

| Id | What differs | Why |
|---|---|---|
| DV-158-01 | A valueless flag exits 127 (F158-FR-002) | The front door's status (F119-FR-005, B-0235), not `launch`'s 2 |
| DV-158-02 | A held lock refuses 24 before any write (F158-FR-003) | derive would overwrite the promoted contract at the same logical name |
| DV-158-03 | Completion runs in the delegated call (F158-FR-006) | F107-FR-041 names the `--answer` call; the delegation records the same answers |
| DV-158-04 | Ceilings to validate only (F158-FR-008) | The source: `renderContract` and `derive` take none |
| DV-158-05 | `--dry-run` leaves the draft and the completion's documents (F158-FR-010) | S1: derive always writes; the README's "writes nothing" is said of `launch` |
| DV-158-06 | `stopped` exits 2 (F158-FR-014) | §R.7's exit map, which the stage prompt rules; the root exits 22 |

From mol, the deliberate divergences stay those of DV-096 (one `specstride` stage per feature by
completion), DV-061 (`configuration.relaunch`), DV-074 (the root owns the relaunch) and DV-038; 158
adds none to that list. Not carried: infra health, the `supervise` sub-verbs, `batch`, the Bash
launcher, `.mixture-of-loops/`, coexistence with the Python runtime, the `MOL_*` variables
(ruling 4; L-R2e).

## The naming decision

- **The verb is `orchestrate` (the owner's ruling of 2026-12-15); the concept word is *pipeline*.**
  The naming specialist had scored `conduct` 26 of 30 over `shepherd` 24 and `usher` 24, and the
  composition researcher proposed `go` (L-R5a; L-R4, "Rebrand"): each says what the feature does
  without narrowing it to launching or to contracts. The owner ruled `conduct` on 2026-12-14 and,
  asked the next day whether it was the best word, ruled `orchestrate` instead: it names the whole
  pass in one word (derive, validate, promote, render, launch, supervise), fits
  `specstride orchestrate`, collides with no verb of `verbs.ts` (21 rows) and no host skill, and
  its completion prefix `o` is unique in the table. The concept word stays **pipeline** (glossary
  row 12, `consolidation.md:58`: "The ordered stages of one launch contract"); `orchestrate` is
  not a noun of the glossary. **External collisions are unverified**: the web search failed on
  every attempt (L-C05); no npm registry, GitHub or CLI survey of either word exists in the
  record. The working name remains in this branch's history up to `e7323744`.
  kind: ruling · confidence: high (the ruling) / unverified (the collisions) · contradicts: nothing
  · validation: `grep -rn -E 'conduct|orchestrate' packages/cli/src/router/verbs.ts` (0 hits)

## What the rehearsal established (L-C01 to L-C08)

- **The native path works end to end by hand on feature 156.** derive prints one line and exits 0
  (L-C01); the draft holds one unresolved obligation per task, the open blocker
  `semantic-derivation-required` and `stages: []` (L-C02); three batches of 8, 8 and 3 items — 17
  `classify-obligation` and 2 `map-declared-command` — close it with `remaining` 11, 3, 0 and
  `state=completed` (L-C03); the completed draft holds one stage `run-156-reverse-composed` of kind
  `specstride`, 17 obligations `mapped`, the blocker `resolved`, the status still `draft` (L-C04).
  So the judgment the delegation answers is 19 calls for a 17-task feature; at the cap of 30,000 ms
  a call the exchange is bounded by the harness, not by the verb.
  kind: observation · confidence: high · contradicts: nothing · validation: CT-158-001 of the plan
- **`--next-batch` reads a written draft** (L-C08: "cannot read the draft at …", exit 2) and
  **ambiguity refuses** (L-C07: "feature is ambiguous; pass --feature for each in-scope feature",
  exit 2). Both are the reasons for F158-FR-003's guards and CQ-158-02's B.
  kind: observation · confidence: high · contradicts: Q3's "writes nothing" · validation: read
- **The hand-run exchange is what the delegation replaces, not what it re-implements.** The
  spec's loop is `delegateBatch` until `completed` with the write of `runTheCompletion` after each
  batch (F158-FR-006); the plan decides whether that write is exposed from `derive.ts` or copied.
  kind: decision · confidence: medium (the exposure is a plan matter) · contradicts: nothing ·
  validation: PT-158-011 to PT-158-013

## Risks and their mitigations

| Risk | Mitigation |
|---|---|
| No adapter implements `complete`; the port is a type | CQ-158-06 recommends the port over the `startPass` door with a fresh session; the refusal `harness-not-in-registry` is the honest state until it lands |
| A second `orchestrate` overwrites a promoted contract | The lock guard before any write, exit 24 (F158-FR-003) |
| A clobbered draft when the exchange stops mid-way | Each batch writes at derive's logical name; `--next-batch` continues from it (L-C08) |
| The root loop changes an exit the goldens pin | The goldens pin the `supervise` path and mention `owner` in 0 files (S2); the root reads `relaunch.owner`; the oracle runs before and after (CT-158-003) |
| R-24 unreachable from the root | The root reads the engine's terminal record instead of `() => null` (S4; F158-FR-015) |
| A relaunch storm | Table 2 is the only classifier; budget 2 by default, 5 at most; the deadline is fixed at the first launch (F123-FR-029/031) |
| A harness answers carelessly | An answer must be a choice id (`delegate.ts:188`); validation, the six checks and the critic follow; every answer carries the harness id (channel 1 of stage 1) |
| Cold start, imports, protocol | Lazy imports only; `npm run check:imports`; the budget suite; the protocol stays 1 (F158-FR-001, F158-FR-018) |
| The legacy-name rule fires on 226 legitimate files | The allow-list of F158-FR-020; a planted carrier is the positive test (CT-158-006) |
| The flash proposer cannot pass a slice | Plan matter: tasks of one file and one thing (L-R3h) |
| Roles leak from the outer loop's environment | Tests scrub `SPECSTRIDE_*` and `XDG_*` (L-R3g, L-R4g) |
