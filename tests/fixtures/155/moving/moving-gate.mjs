#!/usr/bin/env node
// The gate of FX-155-MOVING (spec 155): a test double. Its failing set MOVES
// between attempt 1 and attempt 2 and then HOLDS: for the stub proposer's
// first pass (`.stub/pass`, written by the stub of
// `tests/inertness/155/helpers.ts`) it fails `a`; from the second pass on it
// fails `b`. Every run exits 1.
import { existsSync, readFileSync } from "node:fs";

const pass = existsSync(".stub/pass") ? Number(readFileSync(".stub/pass", "utf8").trim()) || 0 : 0;
console.log("TAP version 13");
console.log(pass <= 1 ? "not ok 1 - src/moving/a.test.ts > a" : "not ok 1 - src/moving/b.test.ts > b");
console.log("1..1");
process.exit(1);
