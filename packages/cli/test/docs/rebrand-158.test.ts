/**
 * T040 — CT-158-005 pins the two rows of the rebrand by their text
 * (F158-FR-019; CQ-158-07 A: the register row's id is not this feature's to
 * assign, so the row is pinned by its words, never by an id).
 *
 * The document read is `docs/ecosystem/consolidation.md`, the single copy of
 * the glossary and of the divergence register.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "../../../..");
const DOC = readFileSync(join(ROOT, "docs/ecosystem/consolidation.md"), "utf8");
const TABLE_ROWS = DOC.split("\n").filter((line) => line.startsWith("| "));

test("CT-158-005: the glossary row of the pipeline names the verb and the host skill", () => {
  const row12 = TABLE_ROWS.find((line) => line.startsWith("| 12 | **pipeline** |"));
  assert.ok(row12 !== undefined, "glossary row 12 is the row of the pipeline");
  assert.match(row12, /`specstride orchestrate`/, "the row names the verb");
  assert.match(row12, /mixture-of-loops/, "the row names what the verb replaces");
  assert.match(row12, /`specstride-run`/, "the row names the host skill");
});

test("CT-158-005: the row of the host skill names specstride-run, not the old skill as current", () => {
  const row46 = TABLE_ROWS.find((line) => line.startsWith("| 46 | **host skill** |"));
  assert.ok(row46 !== undefined, "glossary row 46 is the row of the host skill");
  assert.match(row46, /`specstride-run`/, "the row names the host skill");
  // The cells "Specstride today" carries no current spelling; the old skill
  // is not named as the current one anywhere in the row's Specstride columns.
  const cells = row46.split("|").map((c) => c.trim());
  const form = cells[4] ?? "";
  const today = cells[5] ?? "";
  // The shape `.test(` + a template literal is not used here: the title
  // scanner of the rejection report (`titlePatternsOf`) reads it as a
  // declared test title and blurs every named failing test of a recorded
  // notice into this file.
  const current = `${form} ${today}`;
  assert.ok(
    !current.includes("mixture-of-loops"),
    "the current Specstride form of the row is not the old skill",
  );
  assert.equal(today, "none", "the host skill is not a Specstride form today");
  assert.equal(form, "host skill", "the form to write is the host skill");
});

test("CT-158-005: the register holds one row for the verb, pinned by its text and not by an id", () => {
  const rows = TABLE_ROWS.filter((line) => line.includes("CQ-158-07"));
  const registerRow = rows.find((line) => /\bDV-nnn\b/.test(line));
  assert.ok(registerRow !== undefined, "the register row is pinned by its DV-nnn cell");
  assert.match(
    registerRow,
    /assigned by the owner after the reconciliation of DV-120/,
    "the id cell says who assigns it",
  );
  assert.match(registerRow, /`orchestrate`/, "the row names the verb");
  assert.match(registerRow, /no carrier is renamed/, "the row says no carrier is renamed");
});
