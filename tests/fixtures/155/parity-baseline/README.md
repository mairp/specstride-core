# Parity baseline of spec 155 (T033; F155-SC-002, F155-SC-017)

The recorded runs of `tests/fixtures/155/frozen/` and `tests/fixtures/155/tap/` **with the
feature absent**: recorded on `main` @ `2cf13d15` (`Merge pull request #46 from
mairp/feat/154-concurrency-and-parallelism`, the commit the branch `feat/155-true-rejections`
carries before any code of spec 155) on 2026-12-08, Node v22.23.2, with the stub engine and
every switch off. The engine code is the one of that commit: a separate git worktree of
`2cf13d15` whose `node_modules/@specstride/*` links point at the worktree's own packages; the
harness `tests/inertness/155/helpers.ts` and the two fixture directories were copied into it
unchanged (the commit holds neither, and neither holds code of the feature: the harness only
builds the working directory, writes the stub `claude` and calls `runFeature`).

| File | Run | Exit |
|---|---|---|
| `frozen.json` | `frozen/`, default profile: phase 1's gate fails 3 times, the reject limit halts the run (`max_rejects`); phase 2 never runs | 2 |
| `tap.json` | `tap/`, default profile: attempt 1's gate fails (the `not ok` lines of `fake-tap.mjs`), attempt 2 passes, one critic call approves, one commit | 0 |
| `frozen.parity.json` | `frozen/` under `SPECSTRIDE_PROFILE=parity` (the as-is layout `~/.local/state/specstride/`) | 2 |
| `tap.parity.json` | `tap/` under `SPECSTRIDE_PROFILE=parity` | 0 |

## Command

`tests/inertness/155/record-baseline.ts` is the recorder: for each run it calls `fixture155(name,
{ profile })` of the harness of the tree it is given, runs the engine once, and writes:

- `eventFiles[]`: every `events.jsonl` under the run's private `HOME`, as `{ path, lines }`, the
  raw lines in file order (one JSON array member per line of the file);
- `records[]`: every file under the feature's control directory (`features/001-one/` of the
  control root, or of the as-is state root under `parity`), as `{ path, text }`, the raw text;
- `exit`, `prompts` (the roles the stub answered, in call order) and `commits` (the subjects of
  the working tree's commits).

```bash
git worktree add --detach /root/wt-155-2cf13d15 2cf13d15
# node_modules: @specstride/* copied as relative links (they then point at the worktree),
# every other entry linked to the main checkout's; tests/inertness/155/helpers.ts and
# tests/fixtures/155/{frozen,tap} copied in unchanged
cd /root/wt-155-2cf13d15
node <repo>/tests/isolate.ts node <repo>/tests/inertness/155/record-baseline.ts /root/wt-155-2cf13d15 <out>
```

## Run-varying fields

The baseline was recorded twice on `2cf13d15` and the two recordings diffed. They differ only in
the fields `tests/inertness/155/normalise.ts` replaces, on both sides, with the one function
`normalise`: the instants (`at`, `createdAt`, … and any ISO-8601 instant; `capturedAt` as epoch
seconds in the `parity` layout), `durationMs` and `latencyMs`, the temporary root
`/tmp/specstride-inert-155-<suffix>` and the workspace id derived from it, the absolute path of
`npm-cli.js` by which the gate record names its failing command (`@npm-cli`: `/usr/lib/node_modules/…`
on the dev host, `/opt/hostedtoolcache/node/<version>/…` on GitHub's runner — a baseline recorded on
one host otherwise differs from a notice written on the other by that path alone), the run id (a UUID; the
as-is `<YYYYMMDD>-<HHMMSS>-<pid>` under `parity`), the content hashes keyed on those paths
(`CMD-<hash>`, `VO-<hash>`, `verification-<hash>`, 64- and 40-hex digests), the plan's source
bundle id (a ULID) and the per-call session ids and verdict nonces. After `normalise`, the two
recordings are identical in every event (52, 46, 60 and 48 lines) and every record.

The harness ignores the stub's own bookkeeping (`.stub/`, through the working tree's
`.gitignore`), so the gate's pass counter never reaches the critic's view of the change.

The run of the branch with every seam of spec 155 at its default and every switch off is compared
with these files by `packages/cli/test/engine/seams-155.test.ts` (T032) and
`tests/inertness/155/switches-off.test.ts` (T034); the `parity` runs with every switch of spec
155 asked on by `tests/inertness/155/parity.test.ts` (T035).
