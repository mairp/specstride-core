# Research: True rejections

Learnings about the spec sources of 155: where something really lives and the traps met
while grounding and validating. No status reports. Rows are those of
`prompts/155-true-rejections/grounding-ledger.md` unless a spec is named.

## Learnings

- **The failure digest is split over three files.** `gate-feedback.ts:85-115` holds only the
  ingress port and `:145-155` `failureSummaryOf`; the caps (40 markers, 80 and 40 tail lines),
  the heading `Failing assertions / tests:` and the marker prefixes live in
  `packages/verification/src/summary/failure-summary.ts:41-63`; the placeholder lives in
  `packages/verification/src/gate/feedback.ts:23` (C1, C2, C3).
- **The eight digest-bearing notices carry no marker section at all.** For `node --test` the
  section is empty and omitted, so the digest the proposer saw is the stdout tail with the
  `not ok` lines inside it (M3, M6; spec 153 L-5). Any measure of "digest presence" must look
  for the tail, not the heading.
- **A "frozen" run depends on what is compared.** Phase 12's 69 identical bare notices are cut
  by the critic's notice at 12.51: the longest consecutive run is 50, phase 4's is 92 (M1). The
  K count is unaffected; the sentence "69 consecutive" is false.
- **R1's hard-phase spans are not reproduced by its script.** Re-derived spans are 32.9 / 33.1 /
  44.6 / 50.3 h (M2), against R1's 32.4 / 32.7 / 44.4 / 45.6; phase 23 differs by 4.7 h.
- **The run files of a shared workspace must be attributed before any count.**
  `fbc656c3ba51cb79` holds 154's events; one run dir (`run-74fe8b5c…`) is attributable to
  neither feature and is left out (M7). The reader's defect is the attribution, not F154-FR-016.
- **No usage record exists in either workspace.** `usage.reported` / `usage.unavailable` are
  defined in the catalogue; the two archived runs hold no token count and no cost;
  `critic.call` carries `latencyMs` only (M5). Only count multipliers are derivable.
- **A repeated-signature signal already exists, at the micro-unit level.**
  `packages/layer-micro/src/unit/signature.ts:31-61` (`failureSignature`, `signatureRepeated`,
  F115-FR-019) signs by failed command ids and exit codes, never by output. Nothing ends a phase
  on it. It is the precedent for the stop's key, and a trap for anyone who greps "frozen
  signature" and finds nothing (C8, C26).
- **The signature is defined by F101-FR-019, not -029.** -029 is the approval record (Q3, Q6).
  The synthesis, the first prompt and the README all cite the wrong id.
- **The quota-line wait is in the tree but unproven and unregistered.**
  `callTheCriticThroughQuota` (`run-feature.ts:7048-7055`, `maxWaits: 3`, `ruleId:
  "critic-quota-wait-154"` at `:7089`; `critic-quota.ts:1-17, 122-150`) never counted the line as
  a verdict in a live run, and no register row names it (C22, C23, T27). Its state under
  `parity` is therefore open (CQ-155-09), and its own header comment is the only place the
  "5-hour limit" incident is recorded.
- **The critic-quota file's header comment is the record of T5.** The MALFORMED capacity reply
  is documented there and in `set-aside/phase11/phase11.2.md`, not in any spec.
- **The second register drift is half reconciled.** `stop-reasons.json` lists 16 members (the
  16th `commit_gate`, exit 2), annex E §E.3 numbers 1 to 16 and F100-FR-148 reads "exactly the
  16"; spec 153 :880 still says 15: a stale note, not a live drift (C14, Q27). The DV-120
  against DV-122 drift stands (`consolidation.md:1048`).
- **The divergence register's last row and the drift sentence are at different lines.** The
  DV-120 row is `consolidation.md:1019`; the drift sentence "the owner reconciles before
  assigning ids" is `:1048`. A citation of one for the other reads as a wrong line.
- **Spec 100's requirements are spread over its annexes.** F100-FR-025 lives in
  `annexes/A-foundations.md:153`, F100-FR-138 and -140 in `annexes/E-engine.md:79, 88`, -148 and
  -149 at `E-engine.md:253, 257`; `spec.md:327` carries only the platform decision. A grep of
  `spec.md` alone reports them missing.
- **The error classes of validation are a closed set in spec 107's own table**, not only in
  `closed-sets.json`: `open-blocker` at `:528`, `verification-commands` at `:525`, the set of ten
  at `:502`. Finding ids are not found to be a closed set anywhere (CQ-155-07).
- **Blocked reasons of annex E §E.2 are at `E-engine.md:149-159`** and the phase outcomes at
  `closed-sets.json:3940-3951` (`approved, halted, blocked, stopped, crash`, unknown read as
  `halted`), as the spec cites; the 154 `not exercised` list is `verified.md:45-48`.
- **The Mixture of Loops skill states the blocker finding in two places.** The prerequisite
  rule (paths relative to the repository root; an absent non-delegable authority is an open
  `blocker` whose source is its own line) is `SKILL.md:156-161`; "while any `blocker` is open,
  `--promote` exits 20 … do not resolve a blocker to make the check pass" is `:192-197`.
- **Spec folder names carry a suffix.** `specs/153-loop-feedback-speed/`,
  `specs/117-critic-grounding-and-prompt/`, `specs/105-verification/`; the bare numbers do not
  exist. `specs/100-specstride/` is the exception.
- **`tasks.md` line numbers move with every amendment.** T159 and T161 are at `:559` and `:563`;
  T329 to T332 at `:975-977`; DV-123 to DV-131 are named in `amendments.md:74-95`, not in
  `tasks.md` (T11, T12).
- **A report run from an archived workspace answers `no-state`; from the repository root it
  answers with the final segment only** (35 of 336 attempts). Neither is a feature total; the
  lanes' stdout is quoted, never re-run (T16, C20).
- **The checklist's `[x]` is a reviewer's judgement of the text, not a build state.** The 154
  sibling checklist is marked `[x]` for the same reason; generation must leave items unchecked
  and the pass records what it resolved in Notes.
- **A `[NEEDS CLARIFICATION]` marker and a `CQ` row are not the same thing.** A question no
  source answers becomes a ruling row (here CQ-155-24 for the diagnostician cap's default);
  the marker is for a question the sources can settle, and the limit of three holds.
