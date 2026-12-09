/**
 * T105 — THE STREAK SURVIVES A RESUME AND IS SET ASIDE ONLY BY A RESET
 * (spec 155, US4; F155-FR-043, -071; F153-FR-021).
 *
 * The streak is derived from the durable notices of the phase
 * (`features/<slug>/feedback/phase<N>.<k>.md`) on every read and never stored.
 * This drives the REAL layout on disk:
 *
 *  1. three equal gate deaths at ordinals 1, 2, 3 → the stop ends the phase
 *     at 3; read again, the verdict is the same (a resume and a relaunch
 *     read the same streak — nothing is held in memory);
 *  2. a resume that goes on to a fourth attempt counts 2…4: the ordinals
 *     continue from the ledger and never restart at 1;
 *  3. `--reset-counts` moves the notices aside by rename into
 *     `feedback/reset-<at>/` (the shape F153-FR-021 gave the verification
 *     records): the listing's top level names no notice, so no streak is
 *     read — only a reset sets a streak aside;
 *  4. after the reset a new run's notices stand beside the set-aside ones
 *     and are counted alone: the first new attempt is a streak of one, never
 *     a false streak of three over the old attempts 2 and 3; the set-aside
 *     ordinals are not renumbered into the new run.
 *
 * Core may not import the verification package (package graph), so the key
 * reader is a local one over the notice text with `keyOf`'s KY-1 form: the
 * ids of the marker lines with the exit codes.
 */
import assert from "node:assert/strict";
import test from "node:test";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { noticeKindOf } from "../src/report/rejection-classes.ts";
import {
  frozenSignatureOf,
  noticeOrdinalsOf,
  streakOf,
  type StreakRecord,
} from "../src/stop/frozen-signature.ts";

/** A red-gate notice with one failed command and one marker line (v2). */
function noticeOf(phase: number, ordinal: number, failingTest: string, exit = 1): string {
  return [
    `# Phase ${String(phase)} deterministic verification gate rejected`,
    "",
    "## What actually failed",
    "",
    `### CMD-026bd4e5301a0bbbfaf0 — exit ${String(exit)}`,
    "`npm test`  (cwd: /work)",
    "",
    "Failing assertions / tests:",
    `- \`not ok 1 - ${failingTest}\``,
    "",
    "## References",
    "",
  ].join("\n");
}

/** The key of a notice: its marker ids with its exit codes (KY-1's form). */
function keyOfText(text: string): { readonly key: string | null } {
  if (noticeKindOf(text) !== "gate-failed") return { key: null };
  const ids = [...text.matchAll(/^- `not ok \d+ - (.+?)`\s*$/gmu)].map((match) => match[1]!);
  const exitCodes = [...text.matchAll(/^### \S+ — exit (-?\d+)\s*$/gmu)].map((match) =>
    Number(match[1]),
  );
  return {
    key: `ids:${JSON.stringify({ ids: [...new Set(ids)].sort(), exitCodes })}`,
  };
}

/** The records a reader makes of a phase's notices on disk, up to `upTo`. */
function recordsOf(feedback: string, phase: number, upTo: number): readonly StreakRecord[] {
  return noticeOrdinalsOf(readdirSync(feedback), phase)
    .filter((ordinal) => ordinal <= upTo)
    .map((ordinal) => ({
      ordinal,
      kind: noticeKindOf(
        readFileSync(join(feedback, `phase${String(phase)}.${String(ordinal)}.md`), "utf8"),
      ),
      text: readFileSync(join(feedback, `phase${String(phase)}.${String(ordinal)}.md`), "utf8"),
    }));
}

const STUCK = "src/frozen/stuck.test.ts > never passes";
const keyOf = (record: StreakRecord): { readonly key: string | null } =>
  keyOfText(record.text ?? "");

/** The reset of the engine: every top-level notice moves by rename into `reset-<at>/`. */
function resetLikeTheEngine(feedback: string, at: string): void {
  const resetDirectory = join(feedback, `reset-${at}`);
  mkdirSync(resetDirectory, { recursive: true });
  for (const name of readdirSync(feedback)) {
    if (name.startsWith("reset-")) continue;
    renameSync(join(feedback, name), join(resetDirectory, name));
  }
}

/** A control plane's feedback directory of the feature `001-one`, and the root to remove. */
function feedbackOf(): { readonly feedback: string; readonly root: string } {
  const root = mkdtempSync(join(tmpdir(), "frozen-signature-reset-"));
  const feedback = join(root, "features", "001-one", "feedback");
  mkdirSync(feedback, { recursive: true });
  return { feedback, root };
}

test("T105 the streak is derived from the durable notices: read again, it is the same; a resumed run's ordinals continue", () => {
  const { feedback, root } = feedbackOf();
  try {
    for (const ordinal of [1, 2, 3]) {
      writeFileSync(join(feedback, `phase1.${String(ordinal)}.md`), noticeOf(1, ordinal, STUCK));
    }
    const first = frozenSignatureOf({
      switchOn: true,
      records: recordsOf(feedback, 1, 3),
      k: 3,
      keyOf,
    });
    assert.deepEqual(first, {
      choice: "end-phase",
      ruleId: "FS-2",
      key: `ids:${JSON.stringify({ ids: [STUCK], exitCodes: [1] })}`,
      k: 3,
      firstOrdinal: 1,
      lastOrdinal: 3,
    });
    // Nothing is stored: the same notices read again give the same verdict.
    assert.deepEqual(
      frozenSignatureOf({ switchOn: true, records: recordsOf(feedback, 1, 3), k: 3, keyOf }),
      first,
    );
    assert.deepEqual(
      readdirSync(feedback).filter((name) => !name.startsWith("reset-")),
      ["phase1.1.md", "phase1.2.md", "phase1.3.md"],
      "the read writes nothing",
    );

    // A resume that goes on to a fourth attempt: the ordinal continues from
    // the ledger (4, never 1 again) and the streak names the last three.
    writeFileSync(join(feedback, "phase1.4.md"), noticeOf(1, 4, STUCK));
    assert.deepEqual(streakOf(recordsOf(feedback, 1, 4), 3, keyOf), {
      length: 3,
      key: `ids:${JSON.stringify({ ids: [STUCK], exitCodes: [1] })}`,
      firstOrdinal: 2,
      lastOrdinal: 4,
    });
    assert.equal(
      frozenSignatureOf({ switchOn: true, records: recordsOf(feedback, 1, 4), k: 3, keyOf }).choice,
      "end-phase",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("T105 only a reset sets the streak aside: the notices `--reset-counts` moved are not read", () => {
  const { feedback, root } = feedbackOf();
  try {
    for (const ordinal of [1, 2, 3]) {
      writeFileSync(join(feedback, `phase1.${String(ordinal)}.md`), noticeOf(1, ordinal, STUCK));
    }
    assert.equal(
      frozenSignatureOf({ switchOn: true, records: recordsOf(feedback, 1, 3), k: 3, keyOf }).choice,
      "end-phase",
    );

    // F153-FR-021 — the reset moves every top-level notice aside by rename.
    resetLikeTheEngine(feedback, "2026-12-09T00-00-00-000Z");
    assert.deepEqual(readdirSync(join(feedback, "reset-2026-12-09T00-00-00-000Z")).sort(), [
      "phase1.1.md",
      "phase1.2.md",
      "phase1.3.md",
    ]);
    assert.deepEqual(noticeOrdinalsOf(readdirSync(feedback), 1), []);
    assert.deepEqual(
      frozenSignatureOf({ switchOn: true, records: recordsOf(feedback, 1, 3), k: 3, keyOf }),
      { choice: "continue", ruleId: "FS-1" },
    );

    // After the reset a new run writes its own notices beside the set-aside
    // ones. Its first attempt is a streak of ONE: the old attempts 2 and 3
    // are not read, so no false streak of three stands at the first attempt.
    writeFileSync(join(feedback, "phase1.1.md"), noticeOf(1, 1, STUCK));
    assert.deepEqual(noticeOrdinalsOf(readdirSync(feedback), 1), [1]);
    const afterOne = frozenSignatureOf({
      switchOn: true,
      records: recordsOf(feedback, 1, 1),
      k: 3,
      keyOf,
    });
    assert.deepEqual(afterOne, { choice: "continue", ruleId: "FS-3" });
    writeFileSync(join(feedback, "phase1.2.md"), noticeOf(1, 2, STUCK));
    assert.deepEqual(
      frozenSignatureOf({ switchOn: true, records: recordsOf(feedback, 1, 2), k: 3, keyOf }),
      {
        choice: "continue",
        ruleId: "FS-3",
      },
    );
    writeFileSync(join(feedback, "phase1.3.md"), noticeOf(1, 3, STUCK));
    assert.deepEqual(
      frozenSignatureOf({ switchOn: true, records: recordsOf(feedback, 1, 3), k: 3, keyOf }),
      {
        choice: "end-phase",
        ruleId: "FS-2",
        key: `ids:${JSON.stringify({ ids: [STUCK], exitCodes: [1] })}`,
        k: 3,
        firstOrdinal: 1,
        lastOrdinal: 3,
      },
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("T105 ordinals never restart: the reader takes them from the names and renumbers nothing", () => {
  const { feedback, root } = feedbackOf();
  try {
    // A listing that begins at 4 (the ledger of a long phase): the streak
    // names 4, 5, 6 as they stand.
    for (const ordinal of [4, 5, 6]) {
      writeFileSync(join(feedback, `phase1.${String(ordinal)}.md`), noticeOf(1, ordinal, STUCK));
    }
    assert.deepEqual(noticeOrdinalsOf(readdirSync(feedback), 1), [4, 5, 6]);
    const verdict = frozenSignatureOf({
      switchOn: true,
      records: recordsOf(feedback, 1, 6),
      k: 3,
      keyOf,
    });
    assert.equal(verdict.choice, "end-phase");
    assert.deepEqual(
      verdict.choice === "end-phase" ? [verdict.firstOrdinal, verdict.lastOrdinal] : [],
      [4, 6],
    );
    // A reader asked up to an ordinal the listing does not reach counts what
    // stands: nothing is invented to close a gap.
    assert.deepEqual(streakOf(recordsOf(feedback, 1, 9), 4, keyOf)?.length, 3);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
