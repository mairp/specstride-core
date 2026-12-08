#!/usr/bin/env node
// T023 — the fake `node --test` of FX-155-TAP (spec 155; F155-SC-003, -004;
// F148-FR-016). A test double: no model, no network, no file written.
//
//   node fake-tap.mjs                      the batch: TAP with the failing set, exit 1
//   node fake-tap.mjs --alone "<name>"     one test alone: the flaky one passes (exit 0),
//                                          every other failing test fails again (exit 1)
//   node fake-tap.mjs --pass-from-pass <n>
//                                          the batch fails while the stub proposer's pass
//                                          (`.stub/pass`, written by the stub of
//                                          `tests/inertness/155/helpers.ts`) is below <n>,
//                                          then passes (every line `ok`)
//
// The failing set is FIXED (the same lines, in the same order, on every
// failing run), and holds the four cases the fixture serves:
//   - the phase's own failures: two tests under the write scope `src/tap/`;
//   - OUTSIDE: one failing test whose path lies outside every write scope;
//   - BASE: one test that fails on the base tree as well (it fails whatever
//     the phase changes: it fails in the batch AND alone);
//   - FLAKY: one test that fails in the batch and passes alone (F148-FR-016).
import { existsSync, readFileSync } from "node:fs";

export const IN_SCOPE = [
  "src/tap/alpha.test.ts > alpha adds",
  "src/tap/beta.test.ts > beta rounds",
];
export const OUTSIDE = "vendor/other/outside.test.ts > outside fails";
export const BASE = "src/tap/base.test.ts > fails on the base tree";
export const FLAKY = "src/tap/flaky.test.ts > fails in a batch, passes alone";
export const PASSING = ["src/tap/gamma.test.ts > gamma holds", "src/tap/delta.test.ts > delta holds"];

const argv = process.argv.slice(2);
const flag = (name) => {
  const at = argv.indexOf(name);
  return at < 0 ? undefined : argv[at + 1];
};

const alone = flag("--alone");
if (alone !== undefined) {
  // One test run alone: the flaky one passes, every other failing one fails.
  console.log("TAP version 13");
  if (alone === FLAKY || PASSING.includes(alone)) {
    console.log(`ok 1 - ${alone}`);
    console.log("1..1");
    process.exit(0);
  }
  console.log(`not ok 1 - ${alone}`);
  console.log("1..1");
  process.exit(1);
}

const passFrom = flag("--pass-from-pass");
const pass = existsSync(".stub/pass") ? Number(readFileSync(".stub/pass", "utf8").trim()) || 0 : 0;
const passes = passFrom !== undefined && pass >= Number(passFrom);

// The batch, in a fixed order: the passing tests and the failing set.
const order = [PASSING[0], ...IN_SCOPE, OUTSIDE, PASSING[1], BASE, FLAKY];
console.log("TAP version 13");
let n = 0;
for (const name of order) {
  n += 1;
  const fails = !passes && !PASSING.includes(name);
  console.log(`${fails ? "not ok" : "ok"} ${n} - ${name}`);
}
console.log(`1..${n}`);
console.log(`# tests ${n}`);
console.log(`# pass ${passes ? n : PASSING.length}`);
console.log(`# fail ${passes ? 0 : n - PASSING.length}`);
process.exit(passes ? 0 : 1);
