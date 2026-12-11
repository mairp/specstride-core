// T033 — the recorder of `tests/fixtures/155/parity-baseline/`: run `frozen/` and `tap/` through the harness
// of the tree it is given (a worktree of main @ 2cf13d15, with
// tests/inertness/155/helpers.ts and tests/fixtures/155/{frozen,tap} copied
// in unchanged), every switch off, and write the raw event files and the
// records of each run as JSON.
// Usage (from the tree, under the isolator): node tests/isolate.ts node record-baseline.ts <tree> <outDir>
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [tree, out] = process.argv.slice(2) as [string, string];
const { fixture155 } = (await import(
  join(tree, "tests/inertness/155/helpers.ts")
)) as typeof import("./helpers.ts");
mkdirSync(out, { recursive: true });
for (const [name, profile] of [
  ["frozen", undefined],
  ["tap", undefined],
  ["frozen", "parity"],
  ["tap", "parity"],
] as const) {
  const f = fixture155(name, profile === undefined ? {} : { profile });
  try {
    const exit = await f.run();
    const control = f.control.slice(f.home.length + 1);
    writeFileSync(
      join(out, `${name}${profile === undefined ? "" : `.${profile}`}.json`),
      JSON.stringify(
        {
          note: `the recorded run of tests/fixtures/155/${name}/ with the feature absent${profile === undefined ? "" : ` under the ${profile} profile`}, every switch off; eventFiles holds the raw lines of each events.jsonl, records the raw text of each file under the feature's control directory`,
          profile: profile ?? "default",
          exit,
          control,
          eventFiles: f.eventFiles().map(({ path, text }) => ({
            path,
            lines: text.split("\n").filter((line) => line !== ""),
          })),
          records: f.records().map(({ path, text }) => ({ path, text })),
          prompts: f.prompts().map(({ role }) => role),
          commits: f.commits(),
        },
        null,
        1,
      ) + "\n",
    );
    console.log(name, profile ?? "default", "exit", exit);
  } finally {
    f.restore();
  }
}
