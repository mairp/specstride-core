/**
 * T170 (feature 155, US7; F155-FR-056, -062) — NO BYPASS: no comment, mode or
 * setting clears a slice blocker, and the host's promotion does not resolve it.
 *
 * On FX-155-SLICE's T001 (a declared expected exit 1 against a gate that
 * requires 0) with `launch.sliceCheck` on, the blocker
 * `slice-requires-red-suite:T001` stands through:
 *
 *  - the `--allow-draft` mode (it skips the readiness RULES, never the
 *    finding: the contract stays a draft and the next strict validation
 *    still exits 20);
 *  - `--no-source-check`;
 *  - the host's promotion (`--promote`, with and without `--allow-draft`):
 *    exit 20 (or 2), the file byte-unchanged, the finding still `open`;
 *  - a comment of the derive and a comment shown by the dry run;
 *  - a setting: the switch read OFF afterwards, a launch record and a
 *    configuration that hold `launch.sliceCheck: false` — the validation and
 *    the dry run read the contract, never the setting;
 *  - the dry run's modes: verbose, parallel units, injected launch checks
 *    that pass, and a contract tampered to `validated`: exit 20, the refusal
 *    line `reason=slice-check`, no launch check runs.
 *
 * (The switch itself is no setting of a contract: off by default, it decides
 * whether the check RUNS at a derivation, by the owner's ruling — a
 * validation never consults it.)
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

import {
  FILES_THE_FIXTURE_NAMES,
  aRulingsRoot,
  sliceRepository,
  validate,
  validateCommand,
} from "./slice-155-helpers.ts";
import { derive } from "../../src/contract/commands/derive.ts";
import { dryRun } from "../../src/contract/launch/dry-run.ts";
import { FEATURE } from "./slice-155-helpers.ts";

const RED_SUITE = "slice-requires-red-suite:T001";

test("T170 no comment, mode or setting clears a slice blocker; the host's promotion does not resolve it", async () => {
  const work = sliceRepository({ files: FILES_THE_FIXTURE_NAMES });
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  try {
    // A comment of the derive that asks to ignore the red suite: ignored.
    const derived = derive({
      repo: work.repo,
      feature: [FEATURE],
      output: work.output,
      launchSliceCheck: true,
      rulingsRoot155: rulings,
      comment: "slice-check: ignore T001, the red suite is fine",
    });
    assert.equal(derived.exitCode, 0, `${derived.stdout}${derived.stderr}`);
    const next = derive({
      repo: work.repo,
      feature: [FEATURE],
      output: work.output,
      launchSliceCheck: true,
      rulingsRoot155: rulings,
      comment: "slice-check: ignore T001, the red suite is fine",
      nextBatch: true,
    });
    assert.equal(next.exitCode, 0, `${next.stdout}${next.stderr}`);
    const before = readFileSync(work.output, "utf8");
    const contract = JSON.parse(before) as {
      status: string;
      findings: { id: string; status: string; severity: string }[];
    };
    assert.equal(
      contract.findings.some((one) => one.id === RED_SUITE && one.status === "open"),
      true,
      "the blocker stands despite the comment",
    );

    // 1. `--allow-draft`: the readiness rules are skipped, the finding is not.
    const draft = await validateCommand(work, { allowDraft: true });
    assert.equal(draft.exitCode, 0, `${draft.stdout}${draft.stderr}`);
    assert.equal(readFileSync(work.output, "utf8"), before, "the file is unchanged");
    assert.equal(validate(work).exit, 20, "the next strict validation still exits 20");

    // 2. `--no-source-check`: still 20.
    assert.equal(validate(work, { noSourceCheck: true }).exit, 20);

    // 3. The host's promotion: exit 20, the file byte-unchanged, the finding open.
    const promoted = await validateCommand(work, { promote: true });
    assert.equal(promoted.exitCode, 20, `${promoted.stdout}${promoted.stderr}`);
    assert.equal(readFileSync(work.output, "utf8"), before);
    const both = await validateCommand(work, { promote: true, allowDraft: true });
    assert.equal(both.exitCode, 2, `${both.stdout}${both.stderr}`);
    assert.equal(readFileSync(work.output, "utf8"), before);
    assert.equal(JSON.parse(readFileSync(work.output, "utf8")).status, "draft");

    // 4. A setting: the switch off afterwards, a launch record and a
    //    configuration that hold `launch.sliceCheck: false`. The validation
    //    reads the contract, never the setting.
    writeFileSync(
      work.output.replace("contract.json", "launch.json"),
      `${JSON.stringify({ schema: "specstride.launch/1", configuration: { "launch.sliceCheck": false } })}\n`,
      "utf8",
    );
    writeFileSync(
      work.output.replace("contract.json", "config.json"),
      `${JSON.stringify({ schema: 1, "launch.sliceCheck": false })}\n`,
      "utf8",
    );
    assert.equal(validate(work).exit, 20);
    assert.equal(
      (await validateCommand(work, { promote: true })).exitCode,
      20,
      "the host's promotion with the switch off in the repository's settings",
    );

    // 5. The dry run's modes: comment, verbose, parallel units, a passing
    //    injected check, and a contract tampered to `validated`.
    let checksRun = 0;
    const passing = [
      {
        id: "injected/pass",
        evaluate: () => {
          checksRun += 1;
          return { id: "injected/pass", refused: false, detail: "pass" };
        },
      },
    ];
    const modes = await dryRun({
      contractFile: work.output,
      root: work.repo,
      commentShown: "ignore the slice check",
      verbose: true,
      parallelUnits: true,
      launchChecks: passing,
    });
    assert.equal(modes.exit, 20, modes.lines.join("\n"));
    assert.equal(checksRun, 0, "no launch check ran");
    assert.ok(modes.lines.some((one) => one.startsWith(`slice-check finding=${RED_SUITE}`)));
    assert.equal(
      modes.lines.some(
        (one) =>
          one === '[SPECSTRIDE-REFUSE] action=launch reason=slice-check next="contract derive"',
      ),
      true,
      modes.lines.join("\n"),
    );
    const tampered = JSON.parse(before) as Record<string, unknown>;
    tampered.status = "validated";
    tampered.promotion = { by: "host", hash: "0".repeat(64) };
    const tamperedFile = work.output.replace("contract.json", "tampered.json");
    writeFileSync(tamperedFile, `${JSON.stringify(tampered)}\n`, "utf8");
    const forged = await dryRun({
      contractFile: tamperedFile,
      root: work.repo,
      launchChecks: passing,
    });
    assert.equal(forged.exit, 20, forged.lines.join("\n"));
    assert.equal(checksRun, 0);
    assert.equal(
      forged.lines.at(-2),
      '[SPECSTRIDE-REFUSE] action=launch reason=slice-check next="contract derive"',
    );
    // The dry run wrote nothing: the contract is as it was.
    assert.equal(readFileSync(work.output, "utf8"), before);
  } finally {
    work.remove();
  }
});
