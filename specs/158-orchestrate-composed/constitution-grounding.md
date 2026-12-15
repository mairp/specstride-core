# Constitution grounding: 158-orchestrate-composed

**Stage**: 1 of 4 (`prompts/158-orchestrate-composed/1-constitution.md`). A check only: no
constitution is amended. **Date**: 2026-12-14.
**Feature input**: `prompts/158-orchestrate-composed/README.md` (the owner's eight rulings),
`research-synthesis.md` and `grounding-ledger.md` (rows L-T, L-C, L-R, Q). Read in the worktree
`/root/specstride-core-158`, branch `feat/158-orchestrate-composed`, from `main` @ `779ed50e`.

The feature, as ruled (README rulings 2–4, 6): `specstride orchestrate <FEATURE>` carries a Spec Kit
feature whose `spec.md`, `plan.md` and `tasks.md` exist to a supervised run's `[DIGEST]`: derive,
judge by delegation to the harness `derive.judgment.harness` names, validate, promote, render,
launch through the six checks and the handshake, supervise under the runtime root's relaunch loop,
which this feature wires. It adds no rule. Not carried: infra health, the `supervise` sub-verbs,
`batch`, a Bash launcher, coexistence with the Python runtime (L-R2e).

## Constitution checked

- **Checked against**: `/root/specstride-dsh/.specify/memory/constitution.md`, **v3.0.3**,
  ratified 2026-07-27, last amended 2026-11-08 (`:522`; L-T10). Principles I–XX at `:124-479`,
  Additional Constraints `:480-495`, Development Workflow `:496-506`, Governance `:507-522`.
  The worktree holds no `docs/ecosystem/constitution.md` (L-T10); it holds
  `docs/ecosystem/constitution-amendment.md`, whose gates at `:456-459` are the ones applied.
- **Gates**: "A feature plan's Constitution Check is evaluated against every principle." "A
  deviation from a non-negotiable principle is recorded in the plan's Complexity Tracking table
  with its justification, or the plan is rejected. Principles II, III and XVIII cannot be
  justified away" (`constitution-amendment.md:456-459`; the constitution `:513-516`).
- **Precedents of shape**: 154 (`specs/154-concurrency-and-parallelism/constitution-grounding.md`),
  155 and 152, all checked against the same v3.0.3 (154 `:14-15`).
- **NON-NEGOTIABLE** principles: I, II, III, VI, VII, VIII, IX, XII, XVIII (headings `:128` to
  `:451`). 154's structural reading is adopted: a deviation from a plain principle (IV, V, X, XI,
  XIII–XVII, XIX, XX) is designed out or raised, as for a non-negotiable one.

Three facts this check rests on, each read in the tree:

- **`orchestrate` is a composition, not a rule.** Every stage it runs is a library function that a
  requirement already binds: `derive` (F107-FR-009/010/011), `validate` (F107-FR-025),
  `promote` (L-T02), `render` (`contract/commands/render.ts:60-200`, L-R2a), the six checks
  (F123-FR-021, `contract/launch-checks/checks.ts:46-100`), the handshake (F122-FR-001,
  F123-FR-024), the root loop (F123-FR-029/033, `runRootSupervisionLoop`,
  `pipeline/src/relaunch/root-relaunch.ts:216-356`). The verb mounts them (LR-1,
  `docs/ecosystem/architecture.md:90`; F100-FR-003; `packages/cli/src/commands/supervise.ts:4-8`).
- **Delegation is already specified and built.** `delegate.ts` owns it (F107-FR-011; user story 5)
  and is imported by no file (L-T04). The feature wires it into `contractDeriveHandler`
  (`packages/cli/src/engine/handlers.ts:480, 576`; L-T06).
- **The root loop is already built and unwired.** `runRootSupervisionLoop` is imported by its
  own file only; `pipeline-main.ts:241` pins `relaunchOwner: "root"`, `:251` runs the stage loop,
  `:275` exits with no relaunch, and `:267` reads `readTerminal: () => null` ("no run is
  classified as retryable", `:247-249`). L-T05.

**Where the source contradicted the synthesis** (the source wins):

| # | The synthesis says | The source says | Effect |
|---|---|---|---|
| S1 | Q3: `orchestrate --dry-run` "write[s] no launch record" and the README's "a dry run … writes nothing" (non-negotiable 4) | `contract derive` always writes the draft to the state root through the atomic write (`contract/commands/derive.ts:7-8, 897`; `handlers.ts:576` resolves `physicalPathOfLogicalName(root, contractStateName(pipelineId))`); L-C02, L-C08 confirm the draft exists on disk before `--next-batch`. `launch --dry-run` writes nothing (`contract/launch/dry-run.ts`: no write call) | "Writes nothing" cannot hold for the derive stage. The constraint is narrowed to: no promotion, no render, no launcher, no launch record, no handshake, no comment record (t5, CQ-158-02) |
| S2 | Q7: FX-35/36 "may pin exit 22" for a failed stage | Read: FX-35 `stage-fails`, `precondition-fails`, `setup-without-implement`, `stage-timeout` pin `expectedExit` 22; FX-36 `relaunch-classified-transient` pins 0 and 24 `relaunch-*` refusals pin 22. No golden mentions `relaunch.owner` or `owner` (0 files); the oracle runs under `parity` (F141-FR-004), where `relaunch.owner` is `supervise` (annex X §X.7 row 14) | The goldens pin the `supervise` owner's path. Wiring the root loop changes no golden as long as the root reads `relaunch.owner` and does not relaunch under `parity`. Q7 is answered by the source and dropped |
| S3 | §2: the harness name comes from "user configuration, the key …, the environment or a flag" (L-T04), and §8 lists the environment at rank 4 above user configuration at rank 6 (L-T15) | `harnessNameFrom` tests user configuration **first**, then the environment (`SPECSTRIDE_HARNESS`), then the flag (`delegate.ts:93-107`) — the order F107-FR-011 states, not the order of the general config ranks | No contradiction of 107; a contradiction of reading the ranks into 107. The spec of 158 restates 107's order and names the variable `SPECSTRIDE_HARNESS` (t7) |
| S4 | §3 (G3): the root "pins `relaunchOwner: "root"`" and the gap is "reading `relaunch.owner` and calling the loop" | Also in the same file: `readTerminal: () => null` and `childExit: null` in the digest (`pipeline-main.ts:267, 280`), so table 2's signals `retryable`, `childExitListed` and `reasonAllowed` (rows R-14 to R-16) can never fire `relaunch` from the root today except by `cause: crash` (R-23) | The wiring is larger than "call the loop": the root must read the engine's terminal record (F123-FR-042) for R-24 `classified-transient` to be reachable. A constraint on stage 2 (t3, #7) |
| S5 | §3: "`delegate.ts` … 235 lines"; "Caps: 8,400 bytes and 30,000 ms per call" | Confirmed (`delegate.ts:50, 53`; `wc` 235). No contradiction; recorded as verified | — |

## Principle-by-principle check

Verdicts: **applies** (a MUST for spec 158) · **unchanged** (the feature touches nothing the
principle binds; said with the anchor) · **tension** (see "Tensions", closed by design or raised).
NN = NON-NEGOTIABLE. "Ruling n" is a row of the README's table of rulings.

| Principle | What it requires of spec 158 (constitution fragment, line) | What 158 does | Verdict | Anchors |
|---|---|---|---|---|
| I. Durable state on disk, no watcher in the control path (NN) | "No inotify watcher, message queue or service that a run depends on may carry control flow" (`:130-131`). "A process that only reads state … may poll files. It must never be required for a run to proceed" (`:144-146`). "State that the runtime relies on to decide something is kept outside the working tree" (`:142`) | The verb composes commands that already write atomically; its foreground supervision polls the run-state file through `wait`'s reader and installs no watcher. The caller's death ends a reader the run does not depend on | applies (t11) | F100-FR-003; F100-FR-053; `pipeline/src/relaunch/root-relaunch.ts:246, 268` (atomic `writeRunState`); root `:138-146` |
| II. Adversarial, non-self-approving gate (NN) | "The phase gate with the independent critic is the **only** source of a verdict. An inner check, a micro-loop result, a routing decision or a host model's judgment never approves anything" (`:162-164`). "No model output may change workflow state directly. Models propose; the engine disposes" (`:174`) | The delegated harness answers judgment items (classification choices), not verdicts; its answer is one of the item's choices (F107-FR-010) and is refused otherwise (`delegate.ts:188`). The critic's gate is untouched | applies; tension closed by design (t2) | II `:157-174`; F107-FR-010; F107-FR-011; `delegate.ts:140-220` |
| III. Grounded, read-only, injection-proof verification (NN) | "Text that originates outside the runtime is data, never instruction … A comment can narrow or steer a run; it cannot bypass a launch check, the terms gate or a budget" (`:194-196`). "Project configuration may narrow a run but never widen it" (`:197`) | The verb passes the consumer's comment to derive and to the launch record; it reads the harness name never from the comment nor from project configuration (`delegate.ts:81-107`; catalogue row `layers: "F E U"`, no P, `catalogue-data.ts:2710-2716`). The six checks and the terms gate run as today | applies | III `:181-199`; F107-FR-011; F123-FR-021; F147-FR-006 |
| IV. Single source of truth for spec grammar | "Every consumer reads the canonical model: engine, critic, contract derivation, CLI, doctor and UI" (`:208-209`) | The verb parses nothing; derive reads the three Spec Kit files through the adapter (L-C01: `--spec-format speckit-tasks`, sources 4) | unchanged | IV `:204-209`; L-C01; L-T01 `sources` |
| V. Best-effort observability that never breaks the loop | "A bad line, a full disk, a dead collector or a missing component must never stall or fail a run" (`:217-219`) | The verb's printout (the lines derive, launch and `wait` already print, then the replayed digest) is an observer of the run; the run is the detached root, which does not depend on the verb | unchanged | V `:215-221`; F122-FR-001; Q4 |
| VI. Typed core, replaceable edges, installable with npm (NN) | "Data is validated against a schema at every process, file, network and provider boundary" (`:232-233`). "A new one must not require a change to the core" (`:235-236`) | No new dependency, package or edge; a new module `commands/orchestrate.ts` reaching `@specstride/pipeline` and `@specstride/runtime` by relative path; a row in `verbs.ts` and `cli-protocol.json`; the usage text stays at or under 2,240 bytes | applies (t9) | VI `:227-247`; F119-FR-004; L-T07; L-T09; `handlers.ts:52-55` |
| VII. One open harness registry (NN) | "Shared control flow never tests a harness name" (`:265-266`). "No requirement, check or control path may assume a closed list of harnesses" (`:260`) | The delegation resolves the harness through `harnessPort.holds` and refuses `harness-not-in-registry` otherwise; the verb never names a harness in its code or tests | applies; tension closed by design (t7) | VII `:253-266`; F100-FR-023; `delegate.ts:12-13, 169-183` |
| VIII. Unattended, hermetic proposer passes (NN) | "Never wait for a human" (`:277`). "The operator's configuration is never mutated" (`:280`) | The verb changes no pass. Roles still come from the launch contract's pin, a flag, the run snapshot, the environment or user configuration; the detached environment allow-list carries `SPECSTRIDE_PROPOSER` and `SPECSTRIDE_CRITIC` | unchanged (t13) | VIII `:271-292`; L-T14; L-T15; L-T16 |
| IX. The critic has no tools and a known budget (NN) | "No tools, by any route" (`:299`). "The critic never runs on a model whose context window is not known up front" (`:308-309`) | The verb does not touch the critic path. The delegated judgment call is a `completion` call to a harness the consumer names, with a byte cap and a time limit; it is not a critic call and approves nothing | unchanged (t6) | IX `:297-318`; `delegate.ts:8-11, 50, 53`; t2 |
| X. Recorded harness versions | "Each pass records the harness version it ran" (`:328-329`) | Every answer of a delegation records the harness **id** and the route in `inventory.judgment` (`delegate.ts:202-210`); passes are unchanged. Whether a `completion` call must also record a harness **version** is not stated by 107: raised (t13, CQ-158-05) | applies; one open point | X `:326-333`; `delegate.ts:17-20`; F123-FR-043 |
| XI. Truthful stream telemetry | "Unknown values are `null`, never invented" (`:344`) | The digest the verb replays is the root's own line (`pipeline-main.ts:276-283`); the verb adds no key and imputes no value | unchanged | XI `:335-348`; F123-FR-043 |
| XII. Verifiable here, lawful everywhere (NN) | "No test and no CI job calls a paid or external model API" (`:357-358`). "The terms gate" (`:364-367`) | Tests of the verb run with a stub harness on `PATH` and the environment scrubbed (L-R4g). The verb adds no key and no path around the terms gate; it evaluates where `launch` evaluates it today | applies (t10) | XII `:353-372`; F147-FR-006; L-R4g |
| XIII. Facts and judgment are separated | "The model never writes a status: only validation promotes a launch contract" (`:382-383`). "A routing or classification decision is made by a pure table and recorded with its rule id" (`:386-387`) | The draft is deterministic before the first call; the harness answers items one call each; every answer carries `route: delegated-harness` and the harness id; completion is a pure function; the root's relaunch decisions come from table 2 with a rule id | applies; tension closed by design (t1) | XIII `:379-387`; F107-FR-010/011/041; row 260; F123-FR-029/043; `delegate.ts:202-235` |
| XIV. Declared verification is preserved, never invented | "Verification commands come only from an existing verification declaration or from commands literally declared in the plan or tasks" (`:394-395`) | The verb declares nothing; the exchange maps declared commands by the `map-declared-command` item (L-C03) and the contract carries `configuration.verification` (L-C02) | unchanged | XIV `:392-397`; L-C02; L-C03 |
| XV. Invocation is consent; dry-run withholds it | "`dry-run` … derives and validates, reports what would be launched, and stops" (`:406-407`). "No comment, mode or setting bypasses a launch check, the terms gate or a budget" (`:408-409`) | `orchestrate` without `--dry-run` is the consent to launch. `orchestrate --dry-run` derives, judges, validates and prints; it does not promote, render, launch or write a launch record. The derive stage writes the draft (S1) | applies; tension (t5, CQ-158-02) | XV `:401-412`; F107-FR-033; F154-FR-010; `launch.ts:17-24, 375-380` |
| XVI. The supervisor only reads, and relaunches only classified transients | "A relaunch happens only for a stop that the run's own records classify as transient, within the declared budget; it is done by the runtime root, or by the supervise command where the consumer configured that" (`:417-419`). "A pause for quota is not a stop and spends no budget" (`:421`) | The verb supervises by reading; relaunches are the root's, classified by table 2 (R-01 to R-24) under a budget of 2 by default and 5 at most, with hold and release through the inbox | applies; tension (t3, CQ-158-03) | XVI `:414-425`; F123-FR-027/029/032/033; `root-relaunch.ts:216-356`; `budget.ts:23-26`; `relaunch-root.table.json` rows R-01…R-24 |
| XVII. Missing prerequisites are skips, never passes | "A missing prerequisite is reported as a skip with its reason, never as a pass" (`:429-431`) | A missing harness, a feature without its three files, a dirty tree: each is a refusal with its reason, exit 2 or 20; none is a pass. Tests follow the three levels of 156 with names starting with the requirement id | applies | XVII `:427-434`; L-R4g; L-C07; L-T02 |
| XVIII. Parity before capability (NN) | "Under `parity` … compat-identical" (`:453-456`; annex G `:76, :83`). "An intended difference is a row in the divergence register with the owner's ruling" (`:459-460`) | Under `parity`: `relaunch.owner` is `supervise` (row 14, DV-074) so the root does not relaunch; `derive.judgment.harness` is `unset` (row 47, DV-096) so the delegation refuses; the verb prints nothing on any stream the oracle compares | applies; tension (t4, CQ-158-04) | XVIII `:451-466`; `constitution-amendment.md:458`; F141-FR-004; annex X §X.7 rows 14, 47; G `:83` |
| XIX. Context is budgeted | "Command output is terse by default; verbose output is opt-in" (`:474`) | The verb's default output is what its stages already print; the caps of a delegation call are 8,400 bytes and 30,000 ms; the batch cap is 8 items (L-C03) | applies (t8) | XIX `:470-478`; `delegate.ts:50, 53`; F119-FR-030; F119-FR-004 |
| XX. Deterministic parallelism | "Work runs in parallel only after deterministic checks of dependency and of write scopes" (`:441`) | One pipeline, one feature, one stage of kind `specstride` (L-C04); nothing runs in parallel and no model decides independence | unchanged (t12) | XX `:436-447`; F154-FR-002/003; L-C04 |
| Additional Constraints | "Single run per workspace" (`:490`). "Exit codes: a per-process table … Micro-loops and parallel units add no exit code and no stop reason" (`:488`). "Config precedence: Contract pin > flag > run snapshot > env > project … > user config > learned > default" (`:491`). "The CLI is fully functional without any host plugin" (VI `:247`) | The verb adds a command row and no exit code, stop reason or run state; the usage row goes in both tables; it works without a host plugin (it is the host's replacement) | applies | `:488-494`; F100-FR-031; F154-FR-002; F100-FR-170; L-T07; L-T09 |
| Development Workflow | "Every code path degrades instead of failing" (`:498`). "Tests are required for every feature" (`:499`) | A refused delegation, a failed validation or a refused launch ends `orchestrate` with that stage's code and nothing launched; a dead caller does not end the run. Tests at three levels | applies | `:496-506`; L-R4g; delegate.ts:55-64 |
| Governance | "Amendments are made by the owner" (`:518`). "PATCH for wording and citations" (`:520`) | No amendment proposed; the ruling requests go to the owner | applies | `:507-522`; `constitution-amendment.md:456-463` |

Count: 20 principles and 3 sections checked. **Applies**: I, II, III, VI, VII, X, XII, XIII, XV, XVI,
XVII, XVIII, XIX (13). **Unchanged**: IV, V, VIII, IX, XI, XIV, XX (7). **Deviation**: none.
**Tension closed by design**: t1, t2, t6, t7, t8, t9, t10, t11, t12, t13. **Tension with a ruling
request**: t3 (CQ-158-03), t4 (CQ-158-04), t5 (CQ-158-02); plus CQ-158-01 (the legacy-name rule)
and CQ-158-05 (a version on a delegation answer).

## Tensions

Each: the principle, the requirements that bind it, what the feature does, the verdict, the
constraint on stage 2.

**t1 — XIII, facts and judgment are separated, under delegation.**
- *Binds:* F107-FR-010 (facts by the CLI; an answer is one of the item's choices), F107-FR-011
  (the delegation through `completion`), F107-FR-041 (completion a pure function; only the CLI
  writes a stage, a coverage entry or a finding), row 260 (`host-model` | `delegated-harness`),
  F123-FR-043 (the digest key `delegated`).
- *The feature:* mounts `delegateBatch` behind `contractDeriveHandler`. The harness returns a
  `choiceId`; `recordAnswer` writes it with the route and the harness id; an answer outside the
  item's choices is refused `harness-failed` and nothing is recorded (`delegate.ts:188-210`).
  The harness never writes a status: `status` stays `draft` until validation promotes (L-C04).
- *Verdict:* no tension. The judgment's author changes from the host model to a harness; the
  separation of fact from judgment does not, because the fact half is produced before the first
  call and the judgment half is a choice among closed choices with provenance.
- *Constraint (MUST):* the verb must not add a judgment item type, a choice or a provenance
  field; the record `delegatedKeyOf` reads is the only source of the digest key `delegated`.

**t2 — II, an adversarial, non-self-approving gate.**
- *Binds:* II `:162-166` (the critic is the only source of a verdict; it never runs in the
  proposer's session), `:174` (models propose; the engine disposes).
- *Question:* may the harness that answers the derivation be the proposer's own harness?
- *Answer:* yes, and II is untouched, for three reasons read in the source. (a) A derivation
  answer is not an approval: it is a classification of an obligation into `mapped`, `optional` or
  `out-of-scope` (L-C03), recorded as a proposal in a `draft` that only validation promotes
  (F107-FR-041; L-C04). (b) The verdict's source is unchanged: the critic still starts a fresh
  session per call under the runtime, bound to its nonce, after the full verification gate; the
  verb never calls the critic path. (c) The same-harness setup produces a warning and never blocks
  (II `:169-170`); the proposer's harness being the judge's harness is the same kind of
  preference, and the consumer names the judge (user configuration, F107-FR-011), so a consumer
  who wants a different one sets a different one.
- *Residual:* a harness that answers carelessly widens or narrows the scope of the run (the red
  team's channel 1). The controls are validation's rule `findings.no-open-blocker`, the six
  launch checks and the critic; none is weakened.
- *Constraint (MUST):* `orchestrate` must call no critic-class function and must not let an answer
  promote, validate or launch anything. (SHOULD) The spec states that `derive.judgment.harness`
  and `roles.proposer.harness` may name the same harness, with the warning path of II `:169-170`
  unchanged.

**t3 — XVI, the supervisor only reads and relaunches only classified transients.**
- *Binds:* F123-FR-027 (`relaunch.owner` ordinary configuration, default `root`), F123-FR-029
  (table 2 the only classifier of the root), F123-FR-032 (hold and release), F123-FR-033 (what a
  relaunch does), F123-FR-042 (the `blocked` and `retryable` signals come from the terminal
  record), F107-FR-024/025 (the budget and its ceilings), F122-FR-010 (the lock), F154-FR-002 (no
  new exit code).
- *The feature:* reads `relaunch.owner` through `resolveRelaunchOwner` (`pipeline/src/relaunch/
  owner.ts:29-65`) instead of pinning `"root"` at `pipeline-main.ts:241`, and calls
  `runRootSupervisionLoop` around the stage loop. Classification is table 2's: R-01 to R-21 refuse,
  R-22 holds, R-23 `classified-crash` and R-24 `classified-transient` relaunch; the budget is
  default 2, ceiling 5 (`budget.ts:23-26`); a hold parks in `relaunching` without spending the
  budget (`root-relaunch.ts:257-268`); a relaunch ends every owned process, waits the backoff,
  mints a new identity and starts a fresh session (F123-FR-033).
- *What the source adds (S4):* the root today hands the stage loop `readTerminal: () => null`
  (`pipeline-main.ts:267`), so `retryable` is never true and R-24 is unreachable from the root;
  only R-23 (`cause: crash`) could relaunch. The wiring must feed the loop the engine's terminal
  record (F123-FR-042) for `classified-transient` to mean what 123 says.
- *A gap only the owner can close:* F123-FR-032 says the host writes the hold "through `supervise
  hold` and `supervise release`"; ruling 4 does not carry the `supervise` sub-verbs, and their
  stubs reach no route (L-R2e). Under `orchestrate` a held relaunch waits until the deadline with no
  command to lift it. → CQ-158-03.
- *Verdict:* tension on the hold path only; closed elsewhere by design.
- *Constraints:* (MUST) the root reads `relaunch.owner` and never pins it; (MUST) the loop is
  entered only for `root`, and under `parity` the root takes the `supervise` path (row 14), so no
  golden changes; (MUST) the terminal record is read for R-14 to R-16 and R-24; (MUST) no exit
  code, stop reason or run state is added (F154-FR-002, F100-FR-031); (MUST) counts survive a
  relaunch (XVI `:422`); (SHOULD) the oracle runs before and after the wiring as a task of its
  own (L-R2f).

**t4 — XVIII, parity before capability (non-negotiable).**
- *Binds:* XVIII `:453-456, :459-460`; `constitution-amendment.md:458`; F141-FR-004 (the oracle
  runs under `parity`); annex X §X.7 rows 14 (`relaunch.owner`: `root` → `supervise`, DV-074)
  and 47 (`derive.judgment.harness`: `unset` → `unset`, DV-096); annex G `:76, :83` (compat
  output byte for byte; a line with no as-is equivalent is never printed under `parity`).
- *What the goldens pin (read, S2):* FX-35 pins 22 for `stage-fails`, `precondition-fails`,
  `setup-without-implement`, `stage-timeout`; FX-36 pins 0 for
  `relaunch-classified-transient` and `relaunch-completed`, 22 for the 24 `relaunch-*` refusals.
  No file of FX-35 or FX-36 mentions `owner`. These are the `supervise` owner's decisions (table
  1 of §R.6), which the wiring does not touch.
- *The feature under `parity`:* the root reads `supervise` and does not enter the loop, so a
  failed stage still ends at 22 as FX-35 pins; `derive.judgment.harness` is `unset` so the
  delegation refuses; `orchestrate` prints no product line (derive prints nothing under `parity`,
  `derive.ts:655, 911`; launch's dry-run likewise, `handlers.ts:634`).
- *An open point:* under `parity` the verb has no named harness and no host exchange to fall
  back to, so it refuses with exit 2 (t7, Q6). A refusal is "compat-identical" only if the
  reference had the verb, which it did not (mol was outside the product). Is a new verb that
  refuses under `parity` acceptable, or must `orchestrate` be refused as unknown under `parity`?
  → CQ-158-04.
- *Verdict:* closed by design for the output; one ruling request on the refusal's shape.
- *Constraints:* (MUST) no line on any compared stream under `parity`; (MUST) `relaunch.owner`
  is read and its parity value honoured; (MUST) a register row with the owner's ruling for any
  intended difference (the root's relaunch under the default profile is DV-074's, not a new row;
  a new line under the default profile is a new row); (MUST) the oracle passes before release.

**t5 — XV, invocation is consent; a dry run withholds it.**
- *Binds:* XV `:405-409`; F107-FR-033 (`launch` never derives; the contract commands run before
  it); F154-FR-010 (the dry-run plan prints the same bytes, takes no slot, writes no record, starts
  no worker); `launch.ts:17-24` (dry-run: "no handshake call, no launch record, no comment
  record").
- *The feature:* `orchestrate` without `--dry-run` is consent. With `--dry-run` it derives, judges
  and validates, prints the plan and the refusals, and stops before promote.
- *The source's limit (S1):* `contract derive` writes the draft to the state root, atomically
  (`derive.ts:7-8, 897`; `handlers.ts:576`). So "writes nothing" (README non-negotiable 4, said
  of `launch`) cannot be promised of `orchestrate --dry-run` literally. What it can promise: no
  promotion, no launcher, no launch record, no handshake, no comment record, no slot, no worker.
  The draft it leaves is the one `contract derive` leaves today and `--next-batch` requires
  (L-C08). → CQ-158-02 on the wording.
- *Verdict:* tension on the wording, not on the behaviour; closed by the narrowed constraint.
- *Constraints:* (MUST) `--dry-run` stops after validate; (MUST) promote, render and launch are
  never called; (MUST) the plan printed is the same bytes `launch --dry-run` prints for the same
  inputs (F154-FR-010); (MUST) an explicit `--dry-run` beats an invitation in the comment, and a
  refusal in the comment beats the verb (XV `:408-409`); (SHOULD) the dry run writes the draft to
  the same logical name derive uses, so no second draft exists.

**t6 — IX, the critic has no tools and a known budget.** Unchanged. The verb calls no
critic-class function; the critic still starts a fresh session under the runtime with its nonce,
after the full gate (II `:162-166`), tool-less by the adapter's proof or read-only in its
sandbox (IX `:299-318`). The delegation's `completion` call is a different level of the port
(`delegate.ts:8-11`), capped at 8,400 bytes and 30,000 ms, and approves nothing (t2). No
constraint beyond: (MUST) `orchestrate` must not pass the judgment through a critic-class call.

**t7 — VII, one open harness registry (non-negotiable).**
- *Binds:* VII `:257-266`; F100-FR-023; F107-FR-011; `delegate.ts:12-16, 169-183`.
- *The feature:* resolves the harness with `harnessPort.holds`, discovered harnesses included;
  refuses `harness-not-in-registry`, `no-named-harness` and `harness-failed` with the key named
  and exit 2 (`delegate.ts:55-64`). The name comes from user configuration, then the environment
  variable `SPECSTRIDE_HARNESS`, then `--harness`, and never from project configuration (the
  catalogue row has no layer P) or the comment (`delegate.ts:81-107`; S3).
- *Verdict:* no tension. The verb adds no harness name to any list, help text or test.
- *Constraints:* (MUST) no harness name in the verb's code, tests or usage; (MUST) a harness
  outside the registry is refused, never added; (MUST) no fallback to the host exchange when no
  harness is named (ruling 3; Q6 answered by the source: `delegate.ts:21-23` already specifies the
  refusal); (MUST) the resolution order is 107's (S3), restated in the spec.

**t8 — XIX, context is budgeted.**
- *Binds:* XIX `:472-475`; F119-FR-004 (usage at or under 2,240 bytes); F119-FR-030 (one
  product line for a success); `delegate.ts:50, 53`; the batch cap of 8 items (L-C03).
- *The feature:* the delegation's caps are 8,400 bytes and 30,000 ms per call, already in the
  library; the verb passes `outputCap` and `timeLimitMs` through and lowers none. While it
  supervises, it prints what `wait` and `status` already print, then the replayed digest; no new
  label (Q4, which the source answers: a new label is a new line of annex G §G.3 and a register
  row, F100-FR-176).
- *Verdict:* no tension.
- *Constraints:* (MUST) the usage row keeps the text at or under 2,240 bytes; (MUST) default
  output adds no line beyond those the stages print; (SHOULD) the verb's own lines are one per
  stage transition in default output and none under `parity`.

**t9 — VI, a typed core, replaceable edges, installable with npm (non-negotiable).**
- *Binds:* VI `:232-247`; LR-1 (`docs/ecosystem/architecture.md:90`); F100-FR-003;
  `handlers.ts:52-55` (relative paths only); L-R3f (the import boundary).
- *The feature:* lands in `@specstride/cli` (the verb module, one row, one `if`, one lazy
  handler), `@specstride/pipeline` (the root's reading of `relaunch.owner` and the loop call)
  and `@specstride/contracts` (the command row). No `package.json`, no new edge, no native
  module, no Bash.
- *Verdict:* no tension.
- *Constraints:* (MUST) no new dependency or package; (MUST) the CLI holds no rule; (MUST) lazy
  imports only, nothing static in `route.ts` or `verbs.ts`, cold start at or under 150 ms p90
  (F119-FR-015); (MUST) `npm run check:imports` is a gate (L-R2f).

**t10 — XII, verifiable here, lawful everywhere (non-negotiable).**
- *Binds:* XII `:357-358, :364-367`; F147-FR-006 ("A comment, flag, mode, project key or setting
  of a launch contract MUST NOT bypass the terms gate. The catalogue MUST hold no key that
  switches it off").
- *The feature:* the verb adds no flag, mode or key that reaches the terms gate; `--dry-run` and
  `--harness` are not settings of the gate. It is verified with a stub harness and scrubbed
  environment (L-R4g).
- *Verdict:* no tension.
- *Constraints:* (MUST) the terms gate is evaluated where `launch` evaluates it, before the
  handshake; (MUST) no flag of `orchestrate` is read by the gate; (MUST) tests call no external model.

**t11 — I, durable state on disk, no watcher in the control path (non-negotiable).**
- *Binds:* I `:130-131, :138-146`; F100-FR-003 (only files between the CLI and the root; one
  start of the root at launch); F100-FR-053 (every state file has one writer).
- *The feature:* launches the root once; its foreground supervision polls the run-state file
  through the reader `wait` uses; it writes no state the root writes and installs no watcher. A
  caller that dies leaves the root running (F122-FR-001) and the reader gone, which no run
  depends on (I `:144-146`). The relaunch loop writes the run state atomically at each decision
  (`root-relaunch.ts:246, 268, 329`).
- *Verdict:* no tension.
- *Constraints:* (MUST) no watcher, socket or service in the verb's control path; (MUST) the
  verb writes no file under a logical name the root or the engine owns (annex B §B.5); (MUST)
  polling has a cadence and a bound (the supervision record's cadence, §R.9) and is stoppable by
  the caller; (MUST) the verb's exit does not stop the root.

**t12 — XX, deterministic parallelism.** Unchanged. One pipeline, one feature, one stage of kind
`specstride` (L-C04; F107-FR-041). The verb decides nothing about independence; no pure table
for parallelism is needed because nothing runs side by side (XX `:441`; F154-FR-003). No
constraint beyond: (MUST) `orchestrate` takes one `--feature` (L-C07; Q5 answered by the source:
"pass `--feature` for each in-scope feature", exit 2 on ambiguity; many features is `batch`,
ruling 8).

**t13 — X, recorded harness versions, and VIII, unattended, hermetic proposer passes.**
- *X binds:* X `:328-329` (each **pass** records the harness version). A delegation call is not
  a pass; 107 requires the harness **id** and the route on every answer (`delegate.ts:17-20`),
  and says nothing of a version. The verb changes no pass. Whether a `completion` call must
  carry a version record like a pass is the owner's → CQ-158-05.
- *VIII binds:* VIII `:271-292`. Roles come from the contract's pin, a flag, the run snapshot,
  the environment (`SPECSTRIDE_PROPOSER`, `SPECSTRIDE_CRITIC`; L-T16) or user configuration
  (L-T15); the verb edits no tracked `specstride.yaml` (L-T14) and mutates no configuration.
  A missing credential fails fast before the first pass; the delegation's own failure is named
  and fails fast before launch (`delegate.ts:188-200`).
- *Verdict:* VIII unchanged; X applies with one open point.
- *Constraints:* (MUST) the verb names no model id (XII `:370`); (MUST) roles are bound through
  the environment or user configuration, never by a committed edit; (MUST) a failed delegation
  ends before any launch.

## Profiles

| | Default profile | `SPECSTRIDE_PROFILE=parity` | Must not change |
|---|---|---|---|
| `relaunch.owner` | `root` (default): the root runs `runRootSupervisionLoop`; a classified transient relaunches under the budget of 2 (ceiling 5) | `supervise` (row 14, DV-074): the root does not enter the loop; a failed stage ends at the pipeline code, as FX-35 pins | The catalogue row and its parity value (`catalogue-data.ts:2086-2093`); the root's exit codes |
| `derive.judgment.harness` | Set by the consumer in user configuration, the environment or `--harness`; the delegation runs | `unset` (row 47, DV-096): the delegation refuses `no-named-harness`, exit 2, the key named, nothing recorded | The refusal's reason set (`delegate.ts:57`) and exit 2 |
| The verb's output | The lines derive, launch and `wait` already print, then the replayed `[DIGEST]` (F123-FR-043) | Nothing on any compared stream (G `:76, :83`; derive `:655`; launch's dry-run `handlers.ts:634`) | No new label without a §G.3 row; no line with no as-is equivalent under `parity` (F100-FR-176) |
| The verb's presence | A row in `verbs.ts`, `cli-protocol.json` and the usage; protocol stays 1 (F100-FR-170) | Open: answer under `parity`, or refuse as unknown (CQ-158-04) | The usage budget (F119-FR-004); the protocol integer |
| The six checks and the handshake | Run in §R.5's order, stop at the first failure (F123-FR-021); one handshake outcome (F123-FR-024) | Identical: no profile touches them | The order, the refusal reasons, the outcome set |
| The terms gate | Evaluated as today (F147-FR-006) | Identical | No key switches it off |

## The red team's channels

| # | The attack or the failure | The control that stops it | Residual risk |
|---|---|---|---|
| 1 | A delegated harness answers carelessly or adversarially: maps everything, or maps nothing | An answer must be one of the item's choices, or `harness-failed`, nothing recorded (F107-FR-010; `delegate.ts:188-200`). Validation's rules, `findings.no-open-blocker` and the six checks run after the exchange; the critic judges the work, not the map (II; `contract/validate/rules.ts`, L-R2a). Every answer carries the harness id (row 260) so the digest shows `delegated` (F123-FR-043) | A plausible wrong mapping that validation accepts. Medium. The spec records it and names the digest key as what the consumer reads |
| 2 | A comment tries to widen scope or skip a check: "skip the gate", "use harness X", "run anyway" | The comment is data (III `:194-196`); it cannot bypass a launch check, the terms gate or a budget (XV `:408-409`; F147-FR-006); it never names the harness (F107-FR-011; `delegate.ts:14-16`); an explicit mode beats prose, a refusal beats an invitation (XV `:408-409`) | Low. Narrowing by comment is allowed by design |
| 3 | A launch without the six checks | The verb calls `launchCommand`, which evaluates the six in order and stops at the first (F123-FR-021; `launch.ts:212`; `checks.ts:46-100`); the handshake is never called on a refusal (F123-FR-024; `launch.ts:369-370`). A test per requirement proves `orchestrate` cannot reach the handshake with a failing check | Low, if the verb composes `launchCommand` and does not re-implement it |
| 4 | A relaunch storm | Table 2 is the only classifier (F123-FR-029); the budget defaults to 2 and is capped at 5 (`budget.ts:23-26`; F107-FR-024); a wall-clock deadline ends the loop at 22 (R-21; `root-relaunch.ts:332-341`); the backoff is declared (F123-FR-033); a quota pause spends no budget (XVI `:421`); every decision is recorded with its rule id | Low. The deadline and the count are both enforced in the loop |
| 5 | The caller dies while the verb supervises | The root is a session leader that outlives its starter (F122-FR-001); the reader is not coordination (I `:144-146`); the lock is held by the root, released on its exit (`pipeline-main.ts:286-289`); state is on disk, so `status`, `wait` and `resume` work without the verb | The consumer sees no digest in the dead terminal; the digest is in the root's log and replayed by `wait` |
| 6 | A roles variable injected by the environment | `SPECSTRIDE_PROPOSER` and `SPECSTRIDE_CRITIC` are aliases at rank 4 (L-T15; L-T16); the contract's pin outranks the environment (rank 1). The verb passes through what `launch` already allows on its `ENVIRONMENT_ALLOW_LIST` (`launch.ts:99, 110`) and adds no variable. Tests scrub `SPECSTRIDE_*` and `XDG_*` (L-R4g). Likewise `SPECSTRIDE_HARNESS` for the judge is rank 4 below the contract pin and below user configuration for 107 (S3) | Medium: an environment variable can name a harness for this run; that is the designed behaviour of rank 4, recorded on the answer |
| 7 | The verb used on a tree that is not clean | Derive records `repository.dirty` and the sources' hashes (L-T01); `contractChanged` refuses by R-17; `stale-sources` pins 23 (FX-35, S2); the promotion binds the record to its hash (L-T02). The launch checks refuse. A contract is bound to one clean commit (L-R3d) | Low. The verb refuses before any launch; the refusal names the stage |
| 8 | The judge's harness is the proposer's harness | Not an approval (t2); the critic's gate is the only verdict (II `:162`); same-model setup warns and never blocks (II `:169-170`) | Low; see channel 1 |

## Constraints carried into stage 2

1. The CLI holds no rule; the verb composes the library functions and reaches them by relative path. MUST. LR-1; F100-FR-003; `handlers.ts:52-55`.
2. Lazy imports only; nothing static in `router/route.ts` or `router/verbs.ts`; cold start at or under 150 ms p90. MUST. F119-FR-015; L-R2f.
3. The verb row goes in `verbs.ts` and `cli-protocol.json` in one task; the protocol stays at 1; the usage stays at or under 2,240 bytes. MUST. F100-FR-170; F119-FR-004; L-T07.
4. No new exit code, stop reason or run state; a refusal of the verb is exit 2, a failed stage the pipeline code, the launch the handshake's. MUST. F100-FR-031; F154-FR-002; F123-FR-024; `delegate.ts:47`.
5. The judgment goes through `delegateBatch` and nothing else: one `completion` call per item, caps 8,400 bytes and 30,000 ms, resolution order user configuration, environment, flag. MUST. F107-FR-011; `delegate.ts:93-107, 140-220`; S3.
6. No harness name in the verb's code, tests or help; a harness outside the registry is refused; no fallback to the host exchange. MUST. VII; F100-FR-023; ruling 3; `delegate.ts:21-23, 172-183`.
7. The root reads `relaunch.owner` through `resolveRelaunchOwner` and enters `runRootSupervisionLoop` only for `root`; it feeds the loop the engine's terminal record so R-14 to R-16 and R-24 can decide. MUST. F123-FR-027/029/042; `pipeline-main.ts:241, 267`; `owner.ts:29-65`; S4.
8. The relaunch budget is the contract's, within the user ceilings: default 2, at most 5; a quota pause spends none; counts survive. MUST. F107-FR-024/025; XVI `:421-422`; `budget.ts:23-26`.
9. Hold and release reach the root's inbox as F123-FR-032 specifies; what `orchestrate` offers for them follows CQ-158-03. MUST (the inbox) / open (the verb). F123-FR-032; `hold.ts:10, 123-129`.
10. `orchestrate --dry-run` stops after validate: no promote, no render, no launcher, no launch record, no handshake, no comment record, no slot, no worker; the draft is the one derive writes. MUST. XV; F107-FR-033; F154-FR-010; S1.
11. The dry-run plan is the same bytes `launch --dry-run` prints for the same inputs. MUST. F154-FR-010.
12. Under `parity`: no line on any compared stream; `relaunch.owner` honoured at `supervise`; the delegation unnamed. MUST. XVIII; G `:76, :83`; rows 14, 47.
13. Every intended difference under the default profile has a register row with the owner's ruling; none is discovered as a test failure. MUST. XVIII `:459-460`.
14. The oracle runs before and after the root wiring; FX-35 and FX-36 are the reference. SHOULD (a task, with its `Checkpoint`). F141-FR-004; S2.
15. The verb writes no state file; it reads the root's records under their logical names; it installs no watcher; its exit does not stop the root. MUST. I; F100-FR-003; F100-FR-053.
16. One `--feature` per invocation; an ambiguous tree refuses as derive refuses. MUST. L-C07; ruling 8.
17. The six checks run in §R.5's order through `launchCommand`; the verb never re-implements one; the terms gate runs where it runs today. MUST. F123-FR-021/022; F147-FR-006.
18. The verb calls no critic-class function; an answer never promotes, validates or launches. MUST. II; F107-FR-041.
19. No new dependency, package or edge; no model id in code, tests or gates; roles bound through the environment or user configuration. MUST. VI; XII `:370`; VIII; L-T14.
20. Tests at three levels with a stub harness and a scrubbed environment; names start with the requirement id; a test proves `orchestrate` cannot reach the handshake with a failing check. MUST. XII; L-R4g.
21. The verb's default output is the stages' own lines plus the replayed digest; no new label unless §G.3 is amended. MUST (no new line) / SHOULD (terse). XIX; F119-FR-030; F123-FR-043.
22. The legacy-name rule names the old brand with an allow-list of the as-is carriers, renaming none; its scope follows CQ-158-01. SHOULD (the rule) / open (the scope). F100-FR-026; F110-FR-020; L-R4i, L-R4j.
23. Every stage refusal ends `orchestrate` with that stage's code and nothing launched after it; a failed delegation ends before launch. MUST. Development Workflow `:498`; `delegate.ts:55-64`.

## Ruling requests raised

Work proceeds on the recommended answer. The synthesis's Q1 to Q8: raised as CQ-158-01 (Q1),
CQ-158-02 (Q3), CQ-158-03 (new, from F123-FR-032), CQ-158-04 (new, from row 47 under `parity`),
CQ-158-05 (new, from X). Dropped, answered by the source: **Q2** (batch's lock scope: a second
feature, ruling 8; not 158's to decide now), **Q5** (one feature: L-C07, derive refuses an
ambiguous tree), **Q6** (no fallback: `delegate.ts:21-23` specifies the refusal; ruling 3),
**Q7** (the goldens pin the `supervise` path and never mention `owner`: S2), **Q8** (which harness
for this repository's runs: the catalogue says the key is `unset` and user-level; a user sets it
in user configuration; nothing for the owner to rule).

| # | Question | A | B | C | Recommended | Anchors | Status |
|---|---|---|---|---|---|---|---|
| CQ-158-01 | How does the legacy-name rule treat the files that legitimately carry the old brand (`[MOL-*]` carriers, `retro.ts`, `ARTIFACT_DIRNAME`, the `MOL_VIA` alias row, the tracked `.mixture-of-loops/`)? | Name the old brand in the rule with an explicit allow-list of those carriers; rename none in 158 | Rename the carriers behind the parity projection's vocabulary, keeping `[MOL-*]` only as the projection's source | Defer the rule to the PR that renames the host skills | **A**: the precedent is "drop" with no alias (F100-FR-026), as-is names survive only in the normalization contract and in memory, and the projection's source vocabulary must stay (L-R4j); a rename would touch goldens | F100-FR-026; F110-FR-020; `line-keys.ts:141`; `retro.ts:56`; L-R4h, L-R4i; ruling 6 | open |
| CQ-158-02 | What may `orchestrate --dry-run` write, given that derive always writes the draft? | Promise "writes nothing" by running the exchange in memory and never calling the file-writing derive | Promise "writes only the draft, at derive's logical name"; no promote, render, launcher, launch record, handshake or comment record | Refuse `--dry-run` when a harness is named (the exchange needs the written draft) | **B**: it keeps derive's contract (F107-FR-005a, the atomic write) and `--next-batch`'s (L-C08), and withholds everything XV names; A would re-implement derive in the CLI against LR-1 | XV `:406-407`; F107-FR-033; F154-FR-010; `derive.ts:7-8, 897`; `handlers.ts:576`; S1 | open |
| CQ-158-03 | With the `supervise` sub-verbs not carried, how does a consumer hold and release a root relaunch under `orchestrate`? | `orchestrate` offers `--hold`/`--release` (or `orchestrate hold` / `orchestrate release`) that write the inbox request of F123-FR-032; amend F123-FR-032's "through `supervise hold` and `supervise release`" to admit the second writer | Carry `supervise hold` and `supervise release` (two of the six stubs) into 158, as 123 wrote them | Neither: a held relaunch waits to the deadline under `orchestrate`; the hold is writable only by hand or by a host skill | **B**: F123-FR-032 already names the writer and its inbox request; two verbs are a small widening of ruling 4 and keep "the CLI holds no rule"; A needs a spec amendment and a second writer of one logical name (F100-FR-051) | F123-FR-032; `hold.ts:10, 123-129`; `root-relaunch.ts:257-299`; L-R2e; ruling 4 | open |
| CQ-158-04 | Under `parity` the verb has no named harness (row 47) and no host exchange: what does `specstride orchestrate` do there? | Refuse with the key named, exit 2, nothing printed on a compared stream (the delegation's own refusal) | Refuse as `unknown subcommand`, exit 1, as if the verb did not exist | Derive without judgment (the draft with its open blocker) and stop, exit 20 | **A**: the verb exists and its refusal is the library's (`delegate.ts:21-23`); it prints on a stream the oracle compares only if the fixture invokes it, which no golden does (S2); B makes the verb table depend on the profile, which no row of §X.7 describes; C leaves a draft nothing can complete | XVIII `:453-456`; row 47 (DV-096); G `:83`; `delegate.ts:158-167`; F119-FR-003 | open |
| CQ-158-05 | Must a delegation's `completion` call record the harness version, as a pass does under X? | Yes: `recordAnswer` carries the harness version from the registry, like a pass; amend F107-FR-011's record | No: X binds passes; a delegation is not a pass; the harness id and the route are the record 107 specifies | Yes, but only when the adapter is tested (has a pin); `null` otherwise, as XI says of unknowns | **C**: it honours X where a version exists, invents none where it does not (XI `:344`), and needs only a nullable field on the answer's provenance; B is the status quo and acceptable if the owner prefers no change | X `:328-329`; XI `:344`; `delegate.ts:17-20, 202-210`; F123-FR-043 | open |

## Constitution amendments proposed

None. Every tension closes by design (t1, t2, t6 to t13), by a narrowed constraint (t5), or by a
ruling request on a spec, not on the constitution (t3: F123-FR-032; t4: row 47's reading; t13:
F107-FR-011's record). Principles II, III and XVIII are not deviated from (`constitution-amendment.md:
458`).
