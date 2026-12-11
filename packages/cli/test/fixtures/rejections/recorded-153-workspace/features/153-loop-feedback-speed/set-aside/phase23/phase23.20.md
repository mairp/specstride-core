# Phase 23 deterministic verification gate rejected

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
packages/cli: 88 files, exit 1
  not ok 176 - CT-153-61: FX-15/release-verification-fails — under `--profile parity` nothing reads `different` outside the register rows
  not ok 178 - CT-153-61: FX-14/mode-required-fail — under `--profile parity` nothing reads `different` outside the register rows
  not ok 180 - CT-153-61: FX-02/reject-approve — under `--profile parity` nothing reads `different` outside the register rows
  not ok 182 - CT-153-61: FX-02/reject-twice-approve — under `--profile parity` nothing reads `different` outside the register rows
  not ok 184 - CT-153-61: FX-17/iteration-limit — under `--profile parity` nothing reads `different` outside the register rows
  not ok 186 - CT-153-61: FX-13/resume-after-reject-limit — under `--profile parity` nothing reads `different` outside the register rows
packages/config: 14 files, exit 0
packages/contracts: 65 files, exit 0
packages/core: 72 files, exit 0
packages/doctor: 25 files, exit 0
packages/harness: 67 files, exit 0
packages/host-claude-code: 18 files, exit 0
packages/host-kit: 12 files, exit 0
packages/integrity: 33 files, exit 0
packages/kernel: 15 files, exit 0
packages/layer-micro: 72 files, exit 0
packages/layer-parallel: 2 files, exit 0
packages/observability: 34 files, exit 0
packages/oracle: 35 files, exit 1
  not ok 206 - CT-141-104: the product offers nothing for the oracle alone in this repository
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

- Canonical verification plan: `run:run-10447578-a363-4aa5-8abc-fccf449c77a7:verification:plan`
- Verification evidence: `attempt:23:1:20:verification`

The phase cannot be approved solely from the proposer or critic claim.
