# Phase 21 — critic feedback (REJECTED)

The following must be addressed before re-writing GATE21-EVIDENCE.md:

The phase is not done, because the engine reads the package graph from the wrong path, so in a real repository scoping never takes effect.

- **T289 requires `packages/contracts/data/package-graph.json` under `workdir`.** `graphOfTheRun` in `run-feature.ts` reads `join(workdir, "package-graph.json")` instead.
- **The fixture follows the engine, not the task.** T280 says the graph copy lives at `packages/contracts/data/package-graph.json`. The fixture puts it at `four-workspaces/package-graph.json`, and the tests copy it to the workdir root.
- **Consequence in a real repo.** The real graph file would never be found, the graph would always read as absent, and every in-pass check would widen to the full set.
- **Consequence in T284.** It edits the root-level file rather than `packages/contracts/data/package-graph.json`, so it does not exercise the path the task names.
- **The passing tests do not catch this.** The fixture and the code agree on the same wrong location, so all green results and the claimed 99/99 runs are consistent with the defect.
- **Minor deviation.** The fixture command is `count-and-pass.ts`, not `.mjs`, which is harmless on its own.

The rest of the diff matches the tasks:
- The `selectInnerCommands` input and the in-pass-only filter are in `micro-layer.ts`, and the closing check still runs the whole set.
- The selection record is written with `atomicWrite` to the required path.
- `verificationParallelism` is read with ceiling 4 and `parity` folds to 1.
- The gate batches through `runTheCheckManifest` above parallelism 1 and is unchanged at 1.

T281, T282, T283, T285 and T286 are marked MET because their assertions hold. They pass only against the non-standard fixture path.

T280: UNMET graph copy not at packages/contracts/data/package-graph.json in the fixture
T281: MET
T282: MET
T283: MET
T284: UNMET edits a root-level package-graph.json, not packages/contracts/data/package-graph.json
T285: MET
T286: MET
T287: MET
T288: MET
T289: UNMET graph is read from workdir/package-graph.json, not packages/contracts/data/package-graph.json
T290: MET
T291: MET
T292: MET
T293: MET
T294: MET
T295: MET
T296: MET
T297: MET
T298: MET
T299: MET
VERDICT 1bea74fed0330b6d: REJECTED
