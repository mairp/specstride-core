# Phase 25 deterministic verification gate rejected

The fixed-argv verification gate failed (exit 10). The failing command
below is the ONLY thing that can clear this gate. Fix the CODE it points
at. Re-writing gate:<N>:evidence, regenerating proofs, or
restating that the work is done will NOT change this result.

## What actually failed

### CMD-0a46bd84956d3694c285 — exit 1

`/usr/lib/node_modules/npm/bin/npm-cli.js --prefix /root/specstride-core run test`  (cwd: /root/specstride-core)

stdout (last 80 lines):

```

> specstride-core@0.1.0 test
> node tests/isolate.ts node scripts/ci-test.mjs

packages/adapter-claude: 47 files, exit 0
packages/adapter-codex: 22 files, exit 0
packages/adapter-dsh: 15 files, exit 0
packages/adapter-prime: 2 files, exit 0
packages/check-runner: 3 files, exit 0
packages/cli: 89 files, exit 1
  not ok 45 - CT-152-3 a retry is a new attempt in every respect
  not ok 46 - CT-152-4 nothing of an approval survives a block
  not ok 47 - CT-152-9 the critic never sees the corrective block
  not ok 51 - T164 the retry does not wait on events
  not ok 120 - CT-153-28 no scan result and no corrective block in any critic prompt (T180)
  not ok 150 - T303 after the commit gate blocks attempt 1, attempt 2's first handoff names the feedback and holds no failing line
packages/config: 14 files, exit 0
packages/contracts: 65 files, exit 0
packages/core: 78 files, exit 1
  not ok 295 - no match text: a planted secret never reaches the block (F152-SC-004)
packages/doctor: 25 files, exit 0
packages/harness: 67 files, exit 0
packages/host-claude-code: 18 files, exit 0
packages/host-kit: 12 files, exit 0
packages/integrity: 33 files, exit 0
packages/kernel: 15 files, exit 0
packages/layer-micro: 72 files, exit 0
packages/layer-parallel: 2 files, exit 0
packages/observability: 34 files, exit 0
packages/oracle: 35 files, exit 0
packages/pipeline: 13 files, exit 0
packages/policy: 48 files, exit 0
packages/reverse: 6 files, exit 0
packages/runtime: 25 files, exit 0
packages/spec-formats: 14 files, exit 0
packages/testkit: 36 files, exit 0
packages/tree-store: 3 files, exit 0
packages/verification: 6 files, exit 0
tools/import-boundary: 10 files, exit 0
```


## References

- Canonical verification plan: `run:run-2265d9f5-104f-4ac5-82a9-36e6ca32ded7:verification:plan`
- Verification evidence: `attempt:25:1:3:verification`

The phase cannot be approved solely from the proposer or critic claim.
