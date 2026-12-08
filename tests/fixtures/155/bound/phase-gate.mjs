#!/usr/bin/env node
// The gate of FX-155-FROZEN, FX-155-DEPS and FX-155-BOUND (spec 155): a test
// double. It reads the phase the stub proposer last worked on (`.stub/phase`
// in the working directory, written by the stub of
// `tests/inertness/155/helpers.ts`) and, for a phase listed by
// `--fail-phases`, prints the SAME failing `not ok` line (`--line`) and exits
// 1 on every run; for any other phase it prints one passing line and exits 0.
import { existsSync, readFileSync } from "node:fs";

const argv = process.argv.slice(2);
const flag = (name) => {
  const at = argv.indexOf(name);
  return at < 0 ? undefined : argv[at + 1];
};
const failing = (flag("--fail-phases") ?? "")
  .split(",")
  .filter((part) => part !== "")
  .map(Number);
const line = flag("--line") ?? "not ok 1 - a frozen test";
const phase = existsSync(".stub/phase") ? Number(readFileSync(".stub/phase", "utf8").trim()) : 0;
console.log("TAP version 13");
if (failing.includes(phase)) {
  console.log(line);
  console.log("1..1");
  process.exit(1);
}
console.log(`ok 1 - phase ${String(phase)} holds`);
console.log("1..1");
process.exit(0);
