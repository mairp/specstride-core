/**
 * T018 — the narrowing readers of spec 155 (F155-FR-010, -022, -036, -049)
 * in `packages/cli/src/engine/loop-config.ts`, read through the REAL
 * configuration of feature 110 (`rejectionsConfigurationOf`): K of the
 * frozen-signature stop (`loop.stop.frozenSignature.k`, default 3), the
 * diagnostician cap (`loop.diagnostician.cap.calls`, whose default is the
 * `value` of CQ-155-24's ruling — no literal) and the lever bound
 * (`budget.lever.bound.diagnosticianCalls`, default 1, the serial loop's
 * count). The value in force is the default layer's (or the ruling's) or the
 * consumer's pin, LOWERED by a project file and never raised: a project file
 * that raises each is ignored with a warning, one that lowers it is used.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  DIAGNOSTICIAN_CAP_CALLS_KEY,
  FROZEN_SIGNATURE_K_DEFAULT,
  FROZEN_SIGNATURE_K_KEY,
  LEVER_BOUND_DIAGNOSTICIAN_CALLS_DEFAULT,
  LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY,
  rejectionsConfigurationOf,
  type RejectionsConfiguration155,
} from "../../src/engine/loop-config.ts";

const RULINGS = join(import.meta.dirname, "../../../contracts/data/rulings-155.json");
const ENV: NodeJS.ProcessEnv = { PATH: process.env.PATH ?? "" };

type Setup = {
  readonly project?: Readonly<Record<string, number>>;
  readonly pins?: Readonly<Record<string, number>>;
  /** CQ-155-24 in a ruling copy under a trial root: a number answers A with that `value`, `null`
   * opens the row; absent, the shipped record (answered A, 3, since 2026-12-10) is read. */
  readonly capRuling?: number | null;
};

/** Read the configuration of a throwaway workspace whose project file holds `project`. */
function read(setup: Setup): RejectionsConfiguration155 {
  const root = mkdtempSync(join(tmpdir(), "specstride-narrowing-155-"));
  try {
    const home = join(root, "home");
    const dir = join(root, "work");
    mkdirSync(home);
    mkdirSync(dir);
    if (setup.project !== undefined) {
      const lines = Object.entries(setup.project).map(([key, value]) => `"${key}": ${value}\n`);
      writeFileSync(join(dir, "specstride.yaml"), `schema: 1\n${lines.join("")}`);
    }
    let rulingsRoot: string | undefined;
    if (setup.capRuling !== undefined) {
      rulingsRoot = join(root, "rulings");
      mkdirSync(rulingsRoot);
      const record = JSON.parse(readFileSync(RULINGS, "utf8")) as {
        rows: Record<string, unknown>;
      };
      record.rows["CQ-155-24"] =
        setup.capRuling === null
          ? { answer: null, ruledOn: null, value: null }
          : { answer: "A", ruledOn: "2026-12-08", value: setup.capRuling };
      writeFileSync(join(rulingsRoot, "rulings-155.json"), JSON.stringify(record));
    }
    return rejectionsConfigurationOf({
      home,
      workdir: dir,
      environment: ENV,
      pins: setup.pins,
      rulingsRoot,
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/** The warnings that name a key. */
const warningsOf = (config: RejectionsConfiguration155, key: string): string[] =>
  config.warnings.filter((line) => line.includes(`\`${key}\``));

/* ----------------------------- K ----------------------------------- */

test("T018 K: the default layer's K is 3, with no warning (F155-FR-036)", () => {
  const config = read({});
  assert.equal(FROZEN_SIGNATURE_K_DEFAULT, 3);
  assert.deepEqual(config.frozenSignatureK, {
    key: FROZEN_SIGNATURE_K_KEY,
    value: 3,
    from: "default",
    ceiling: 3,
  });
  assert.deepEqual(config.warnings, []);
});

test("T018 K: a project file that raises K is ignored with a warning (F155-FR-010)", () => {
  const config = read({ project: { [FROZEN_SIGNATURE_K_KEY]: 5 } });
  assert.equal(config.frozenSignatureK.value, 3);
  assert.equal(config.frozenSignatureK.from, "default");
  const warnings = warningsOf(config, FROZEN_SIGNATURE_K_KEY);
  assert.equal(warnings.length, 1, config.warnings.join("\n"));
  assert.match(warnings[0] as string, /never raises/);
});

test("T018 K: a project file that lowers K is used", () => {
  const config = read({ project: { [FROZEN_SIGNATURE_K_KEY]: 2 } });
  assert.equal(config.frozenSignatureK.value, 2);
  assert.equal(config.frozenSignatureK.from, "project-configuration");
  assert.deepEqual(warningsOf(config, FROZEN_SIGNATURE_K_KEY), []);
});

test("T018 K: the consumer's pin raises the ceiling; a project file lowers it and never raises it", () => {
  const lowered = read({
    pins: { [FROZEN_SIGNATURE_K_KEY]: 6 },
    project: { [FROZEN_SIGNATURE_K_KEY]: 4 },
  });
  assert.equal(lowered.frozenSignatureK.ceiling, 6);
  assert.equal(lowered.frozenSignatureK.value, 4);
  assert.deepEqual(warningsOf(lowered, FROZEN_SIGNATURE_K_KEY), []);
  const raised = read({
    pins: { [FROZEN_SIGNATURE_K_KEY]: 6 },
    project: { [FROZEN_SIGNATURE_K_KEY]: 7 },
  });
  assert.equal(raised.frozenSignatureK.value, 6);
  assert.equal(raised.frozenSignatureK.from, "consumer");
  assert.equal(warningsOf(raised, FROZEN_SIGNATURE_K_KEY).length, 1);
});

/* ------------------------ the diagnostician cap -------------------- */

test("T018 cap: no literal — with CQ-155-24 open there is no cap in force, and a project value has nothing to lower", () => {
  const open = read({ capRuling: null });
  assert.deepEqual(open.diagnosticianCap, {
    key: DIAGNOSTICIAN_CAP_CALLS_KEY,
    value: null,
    from: "none",
    ceiling: null,
  });
  const projectOnly = read({ capRuling: null, project: { [DIAGNOSTICIAN_CAP_CALLS_KEY]: 2 } });
  assert.equal(projectOnly.diagnosticianCap.value, null);
  assert.equal(warningsOf(projectOnly, DIAGNOSTICIAN_CAP_CALLS_KEY).length, 1);
});

test("T018 cap: the default is the `value` of CQ-155-24's ruling", () => {
  for (const value of [3, 1]) {
    const config = read({ capRuling: value });
    assert.equal(config.diagnosticianCap.value, value);
    assert.equal(config.diagnosticianCap.from, "ruling");
  }
});

test("T018 cap: a project file that raises the cap is ignored with a warning (F155-FR-010, -049)", () => {
  const config = read({ capRuling: 3, project: { [DIAGNOSTICIAN_CAP_CALLS_KEY]: 5 } });
  assert.equal(config.diagnosticianCap.value, 3);
  assert.equal(config.diagnosticianCap.from, "ruling");
  const warnings = warningsOf(config, DIAGNOSTICIAN_CAP_CALLS_KEY);
  assert.equal(warnings.length, 1, config.warnings.join("\n"));
  assert.match(warnings[0] as string, /never raises/);
});

test("T018 cap: a project file that lowers the cap is used", () => {
  const config = read({ capRuling: 3, project: { [DIAGNOSTICIAN_CAP_CALLS_KEY]: 1 } });
  assert.equal(config.diagnosticianCap.value, 1);
  assert.equal(config.diagnosticianCap.from, "project-configuration");
  assert.deepEqual(warningsOf(config, DIAGNOSTICIAN_CAP_CALLS_KEY), []);
});

/* --------------------------- the lever bound ----------------------- */

test("T018 bound: the default layer's bound is the serial loop's count, 1 (F155-FR-021)", () => {
  const config = read({});
  assert.equal(LEVER_BOUND_DIAGNOSTICIAN_CALLS_DEFAULT, 1);
  assert.deepEqual(config.leverBoundDiagnosticianCalls, {
    key: LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY,
    value: 1,
    from: "default",
    ceiling: 1,
  });
});

test("T018 bound: a project file that raises the bound is ignored with a warning (F155-FR-022)", () => {
  const config = read({ project: { [LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY]: 2 } });
  assert.equal(config.leverBoundDiagnosticianCalls.value, 1);
  const warnings = warningsOf(config, LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY);
  assert.equal(warnings.length, 1, config.warnings.join("\n"));
  assert.match(warnings[0] as string, /never raises/);
});

test("T018 bound: a project file that lowers the bound is used", () => {
  const config = read({ project: { [LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY]: 0 } });
  assert.equal(config.leverBoundDiagnosticianCalls.value, 0);
  assert.equal(config.leverBoundDiagnosticianCalls.from, "project-configuration");
  assert.deepEqual(warningsOf(config, LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY), []);
});

test("T018 bound: a consumer pin raises it; a project file then lowers it and never raises it (F155-FR-022)", () => {
  const lowered = read({
    pins: { [LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY]: 3 },
    project: { [LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY]: 2 },
  });
  assert.equal(lowered.leverBoundDiagnosticianCalls.ceiling, 3);
  assert.equal(lowered.leverBoundDiagnosticianCalls.value, 2);
  const raised = read({
    pins: { [LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY]: 3 },
    project: { [LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY]: 4 },
  });
  assert.equal(raised.leverBoundDiagnosticianCalls.value, 3);
  assert.equal(raised.leverBoundDiagnosticianCalls.from, "consumer");
  assert.equal(warningsOf(raised, LEVER_BOUND_DIAGNOSTICIAN_CALLS_KEY).length, 1);
});
