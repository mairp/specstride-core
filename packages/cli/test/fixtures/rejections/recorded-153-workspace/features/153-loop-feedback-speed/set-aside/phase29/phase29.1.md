# Phase 29 deterministic verification gate rejected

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
packages/cli: 93 files, exit 0
packages/config: 14 files, exit 0
packages/contracts: 65 files, exit 0
packages/core: 81 files, exit 0
packages/doctor: 25 files, exit 0
packages/harness: 67 files, exit 0
packages/host-claude-code: 18 files, exit 0
packages/host-kit: 12 files, exit 0
packages/integrity: 33 files, exit 0
packages/kernel: 15 files, exit 0
packages/layer-micro: 72 files, exit 0
packages/layer-parallel: 2 files, exit 0
packages/observability: 34 files, exit 1
  not ok 61 - T002: the package ships the catalogue, byte-identical with the contract source
  not ok 62 - T002: the catalogue parses: five columns, 124 rows, every type once
  not ok 64 - T002 check 2: every type of the catalogue is written in spec.md
  not ok 71 - T074 check 2 extended: every type is written in the CATALOGUE of spec.md
  not ok 73 - T074 check 3 extended: the two copies of the marks say the same thing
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
- Verification evidence: `attempt:29:1:1:verification`

The phase cannot be approved solely from the proposer or critic claim.
