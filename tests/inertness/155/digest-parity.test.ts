/**
 * T076 of spec 155, US3 — under the `parity` profile the digest is
 * delivered as row 126 of the parity profile rules (F155-FR-025; spec.md
 * "Rows of the `parity` profile": the digest everywhere is a delivery, on
 * under `parity`, "none; row 126 exists"). Row 126 of
 * `packages/contracts/data/parity-profile.json` is "Lines of the failure
 * summary": `verification.summary.tailLines` 80 and
 * `verification.summary.tailErrLines` 40, the same under `parity` as by
 * default.
 *
 * On `tests/fixtures/155/tap/` (FX-155-TAP) under `parity`, with every
 * switch of spec 155 asked on and read off: every red-gate notice of the run
 * holds the digest — `### <plan id> — exit <n>` (the as-is plan id, row 21),
 * the argument line, the stdout tail of at most 80 lines under its heading
 * `(last 80 lines)`, the stderr tail of at most 40 — and the frame names the
 * plan and the evidence by their workspace paths (F153-FR-061). The run
 * stays byte-identical to its recorded baseline (T035 reads the same).
 * No model is called.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  DEFAULT_TAIL_ERR_LINES,
  DEFAULT_TAIL_LINES,
  MARKERS_HEADING,
  MAX_MARKERS,
} from "../../../packages/verification/src/summary/failure-summary.ts";
import { FIXTURES_155, fixture155 } from "./helpers.ts";

type ProfileRow = {
  number?: number;
  switch?: string;
  keys?: string[];
  default?: string;
  parity?: string;
  owner?: string;
};

test("T076 row 126 of the parity profile: 80 and 40, the same under parity as by default", () => {
  const profile = JSON.parse(
    readFileSync(
      join(FIXTURES_155, "../../../packages/contracts/data/parity-profile.json"),
      "utf8",
    ),
  ) as { switches: ProfileRow[] };
  const row = profile.switches.find((r) => r.number === 126);
  assert.ok(row !== undefined, "row 126 exists");
  assert.equal(row.switch, "Lines of the failure summary");
  assert.deepEqual(row.keys, [
    "verification.summary.tailLines",
    "verification.summary.tailErrLines",
  ]);
  assert.equal(row.default, "80; 40");
  assert.equal(row.parity, "80; 40", "the digest's caps do not move under parity");
  assert.equal(DEFAULT_TAIL_LINES, 80);
  assert.equal(DEFAULT_TAIL_ERR_LINES, 40);
  assert.equal(MAX_MARKERS, 40, "the marker cap is F153-FR-016's and does not move either");
});

test("T076 under parity every red-gate notice of FX-155-TAP carries the digest as row 126 rules", async () => {
  const f = fixture155("tap", { everySwitchOn: true, profile: "parity" });
  try {
    await f.run();
    const notices = f
      .records()
      .filter((record) => /\/feedback\/phase\d+\.\d+\.md$/u.test(record.path));
    assert.ok(notices.length >= 1, "the run wrote red-gate notices");
    const failures = f
      .events()
      .filter((event) => event.type === "verification.ended" && event.data.rc !== 0);
    assert.equal(notices.length, failures.length, "one notice per gate death");
    for (const notice of notices) {
      const text = notice.text;
      assert.ok(
        text.startsWith("# Phase 1 deterministic verification gate rejected\n"),
        `${notice.path}: the frame's heading`,
      );
      // The digest: the command by its plan id (row 21), its exit code.
      assert.match(text, /^### CMD-[0-9a-f]{20} — exit 1$/mu, `${notice.path}: the digest heading`);
      // The argument line names the declared command as the plan computed it.
      assert.match(
        text,
        /^`\S+ .*run test` {2}\(cwd: \S+\)$/mu,
        `${notice.path}: the argument line`,
      );
      // The tails, by row 126's numbers: at most 80 lines of stdout, at most 40 of stderr.
      const stdout = /stdout \(last (\d+) lines\):\n\n```\n([\s\S]*?)\n```/u.exec(text);
      assert.ok(stdout !== null, `${notice.path}: the stdout tail stands`);
      assert.equal(stdout[1], String(DEFAULT_TAIL_LINES), "the heading names row 126's number");
      assert.ok(
        (stdout[2] ?? "").split("\n").length <= DEFAULT_TAIL_LINES,
        "at most 80 lines of stdout",
      );
      const stderr = /stderr \(last (\d+) lines\):\n\n```\n([\s\S]*?)\n```/u.exec(text);
      if (stderr !== null) {
        assert.equal(stderr[1], String(DEFAULT_TAIL_ERR_LINES));
        assert.ok(
          (stderr[2] ?? "").split("\n").length <= DEFAULT_TAIL_ERR_LINES,
          "at most 40 lines of stderr",
        );
      }
      // The failing tests are in the digest: the TAP `not ok` lines of the tail.
      assert.match(
        text,
        /^not ok \d+ - src\/tap\/alpha\.test\.ts > alpha adds$/mu,
        `${notice.path}: the failing line`,
      );
      assert.ok(
        !text.includes(MARKERS_HEADING),
        "v1 markers: the `not ok` lines stand in the tail (phase 7 moves them)",
      );
      assert.ok(
        !text.includes("failure digest unavailable"),
        "no placeholder where a digest exists",
      );
      // F153-FR-061 — under parity the frame names the plan and the evidence by their workspace paths.
      assert.match(
        text,
        /- Canonical verification plan: `\S+\/features\/001-one\/runs\/[^/]+\/verification\/verification-plan\.json`/,
      );
      assert.match(text, /Re-writing \.specstride\/features\/001-one\/gates\/GATE1-EVIDENCE\.md/);
      assert.ok(
        text
          .replace(/\n+$/u, "")
          .endsWith("The phase cannot be approved solely from the proposer or critic claim."),
        "the frame closes",
      );
    }
  } finally {
    f.restore();
  }
});
