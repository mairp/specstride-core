/**
 * F159-FR-024 — the adapter's header note SAYS the heading form: the colon
 * is the form the template emits, the em dash is the tolerated one, and the
 * template and the plan prompt are left as they are. The note is documentation
 * of the rule `EXPLICIT_PHASE_HEADING` already carries (its separator run
 * accepts both), so the test reads the module's own text and pins the
 * sentence — the note cannot silently drift away from the regex beside it.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { EXPLICIT_PHASE_HEADING } from "../src/adapters/speckit-tasks.ts";

const SOURCE = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../src/adapters/speckit-tasks.ts"),
  "utf8",
);

test("the header note says the colon form is the form and the em dash is tolerated", () => {
  // The sentences wrap across the comment's continuation lines, so each
  // line's leading ` *` is removed before the runs of whitespace collapse.
  const note = SOURCE.split("\n")
    .map((line) => line.replace(/^\s*\*\s?/, ""))
    .join(" ")
    .replace(/\s+/g, " ");
  assert.match(note, /## Phase N: title/);
  assert.match(note, /## Phase N — title/);
  assert.match(note, /is the form the template emits/);
  assert.match(note, /is tolerated by `EXPLICIT_PHASE_HEADING`/);
});

test("the heading rule itself holds both forms", () => {
  assert.ok(EXPLICIT_PHASE_HEADING.test("## Phase 1: Create the ledger"));
  assert.ok(EXPLICIT_PHASE_HEADING.test("## Phase 1 — Create the ledger"));
  assert.equal(EXPLICIT_PHASE_HEADING.exec("## Phase 1 — Create the ledger")?.[1], "1");
  assert.equal(
    EXPLICIT_PHASE_HEADING.exec("## Phase 1 — Create the ledger")?.[2],
    "Create the ledger",
  );
  assert.equal(
    EXPLICIT_PHASE_HEADING.exec("## Phase 2: Create the ledger")?.[2],
    "Create the ledger",
  );
});
