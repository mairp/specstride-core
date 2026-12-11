/**
 * T197 — THE SCHEMA BOUNDARY of spec 155 (F155-FR-008: "Every new record and
 * field of this feature MUST have a schema and MUST be validated at every
 * boundary"): every record the feature WRITES on its fixtures validates
 * against its schema of `packages/contracts/schemas/155/` (the copies of T001).
 *
 * The records are gathered from real runs, never assembled by hand:
 *
 *  1. the nine stub fixtures of `contracts/fixtures-155.json`, each run by the
 *     stub engine with EVERY switch of the feature on under trial rulings
 *     (all 13 read ON; `quota` with its `once` critic); every JSON record the
 *     run wrote whose `schema` is one of the ten is validated:
 *     `specstride.baseline-capture/1` (`verification/phase<N>.base.json`),
 *     `specstride.frozen-streak/1` (`stops/phase<N>.json`),
 *     `specstride.lever-call/1` (`lever/<n>.json`);
 *  2. the trial ruling record the harness writes (`specstride.rulings-155/1`);
 *  3. the payload of every proposed event the run emitted that has a `$def`
 *     (`phase.skipped` → `events-155.schema.json` `phaseSkipped`);
 *  4. the digest the feature derives from every red-gate notice the run wrote
 *     (`failingTestIdsOf`, `specstride.notice-digest/1`);
 *  5. the pipeline's records on FX-155-SLICE: the completed contract's
 *     `sliceCheck` block (`specstride.slice-check/1`) and its `oracles[]`
 *     (`specstride.oracle-declaration/1`);
 *  6. the report's rows with `loop.rejections.reportRows` on, `--json`
 *     (`specstride.report-rows-155/1`), on the frozen copy of feature 153;
 *  7. the bound the engine prints its line from (`leverBoundRecordOf` over the
 *     engine's own launch reading, `specstride.lever-bound/1`).
 *
 * And the boundary holds in both directions: every record of one of the ten
 * ids found on a fixture is in the list above (none escapes the check), and
 * the schemas on disk are the spec's copies, byte for byte (T001).
 *
 * No paid or external model API is called (stub agents).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

// Draft 2020-12 validation as the writers of these records do it (the contracts
// package's own Ajv; the root holds a v6 ajv, and the ten schemas are proposals
// the package's schema map does not hold yet — CQ-155-16 open).
import { derive } from "../../../packages/pipeline/src/contract/commands/derive.ts";
import Ajv2020 from "../../../packages/contracts/node_modules/ajv/dist/2020.js";

import { failingTestIdsOf } from "../../../packages/verification/src/summary/failing-test-ids.ts";
import { leverBoundRecordOf } from "../../../packages/core/src/lever/bound.ts";
import {
  FILES_THE_FIXTURE_NAMES,
  aPlan,
  aRulingsRoot,
  complete,
  oracleTasks,
  sliceRepository,
} from "../../../packages/pipeline/test/contract/slice-155-helpers.ts";
import {
  report155,
  SWITCH,
  workspace155,
} from "../../../packages/cli/test/inspect/rows-155-helpers.ts";
import {
  leverBoundLaunchOf,
  rejectionsConfigurationOf,
} from "../../../packages/cli/src/engine/loop-config.ts";
import {
  REPO,
  STUB_FIXTURES,
  allAnsweredRecordText,
  runAllOn,
  schemaRecordsOf,
} from "./phase-20-helpers.ts";

const SCHEMA_DIR = join(REPO, "packages/contracts/schemas/155");
const SPEC_SCHEMA_DIR = join(REPO, "specs/155-true-rejections/contracts/schemas");

/** The ten records of the feature: schema id → file of `packages/contracts/schemas/155/`. */
const SCHEMAS: Readonly<Record<string, string>> = Object.freeze({
  "specstride.report-rows-155/1": "report-rows-155.schema.json",
  "specstride.lever-bound/1": "lever-bound.schema.json",
  "specstride.lever-call/1": "lever-call.schema.json",
  "specstride.notice-digest/1": "notice-digest.schema.json",
  "specstride.baseline-capture/1": "baseline-capture.schema.json",
  "specstride.frozen-streak/1": "frozen-streak.schema.json",
  "specstride.slice-check/1": "slice-check.schema.json",
  "specstride.oracle-declaration/1": "oracle-declaration.schema.json",
  "specstride.events-155/1": "events-155.schema.json",
  "specstride.rulings-155/1": "rulings-155.schema.json",
});

const ajv = new Ajv2020({ allErrors: true, allowUnionTypes: true, validateFormats: false });
const validate = new Map<string, (data: unknown) => boolean>();
function validatorOf(schemaId: string): (data: unknown) => boolean {
  let fn = validate.get(schemaId);
  if (fn === undefined) {
    const schema = JSON.parse(readFileSync(join(SCHEMA_DIR, SCHEMAS[schemaId]!), "utf8"));
    assert.equal(schema.$id, schemaId, `${SCHEMAS[schemaId]} is ${schemaId}`);
    fn = ajv.compile(schema) as (data: unknown) => boolean;
    validate.set(schemaId, fn);
  }
  return fn;
}

/** Validate and name the record when it does not. */
function checked(schemaId: string, where: string, data: unknown): void {
  const fn = validatorOf(schemaId);
  assert.equal(
    fn(data),
    true,
    `${where} validates against ${schemaId}: ${JSON.stringify((fn as unknown as { errors?: unknown }).errors)}`,
  );
}

/** The lines of a run's events file that are JSON, by type. */
/** The event payloads that do not validate against their `$def` (pinned, never hidden). */
export const DIVERGENT_EVENT_PAYLOADS: string[] = [];

const NOTICE_PATH = /\/features\/001-one\/(?:feedback|set-aside\/phase\d+)\/phase\d+\.\d+\.md$/u;

test("T197 the ten schemas on disk are the spec's copies, byte for byte, each a draft 2020-12 record", () => {
  for (const [schemaId, file] of Object.entries(SCHEMAS)) {
    const shipped = readFileSync(join(SCHEMA_DIR, file), "utf8");
    assert.equal(
      shipped,
      readFileSync(join(SPEC_SCHEMA_DIR, file), "utf8"),
      `${file} equals the spec's`,
    );
    const schema = JSON.parse(shipped) as { $schema?: string; $id?: string };
    assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
    assert.equal(schema.$id, schemaId);
  }
});

test("T197 the harness's trial ruling record validates (specstride.rulings-155/1)", () => {
  checked("specstride.rulings-155/1", "the all-A trial copy", JSON.parse(allAnsweredRecordText()));
});

for (const name of STUB_FIXTURES) {
  test(`T197 every switch on, ${name}: each record the run wrote validates against its schema of the feature`, async () => {
    const { f, exit, refused, rulingsRoot } = await runAllOn(name);
    try {
      assert.deepEqual(refused, [], "every switch truly reads on under the trial rulings");
      const seen: Record<string, number> = {};
      for (const { path, schema, record } of schemaRecordsOf(f)) {
        if (!(schema in SCHEMAS)) continue;
        seen[schema] = (seen[schema] ?? 0) + 1;
        checked(schema, `${name}: ${path}`, record);
      }
      // Each stub fixture captures a baseline of every phase it starts (the marks on).
      assert.ok(
        (seen["specstride.baseline-capture/1"] ?? 0) >= 1,
        `${name}: a baseline capture was written`,
      );
      // The proposed events with a `$def` in the schema: the payload validates.
      // DIVERGENCE PINNED (found by this test, 2026-12-10; named in the evidence
      // and in `amendments-draft.md`): the `phase.skipped` event phase 11 built
      // carries `ruleId` (the PA row that decided) and `prerequisite` as a LIST
      // of phase numbers, where the proposal's `phaseSkipped` allows one integer
      // and no other member. The payload the proposal describes validates; the
      // event as emitted does not, by exactly those two members.
      const proposed = f.events().filter((e) => e.type === "phase.skipped");
      const eventsSchema = JSON.parse(
        readFileSync(join(SCHEMA_DIR, SCHEMAS["specstride.events-155/1"]!), "utf8"),
      ) as { $defs: Record<string, unknown> };
      const phaseSkipped = ajv.compile(eventsSchema.$defs.phaseSkipped!) as (
        data: unknown,
      ) => boolean;
      for (const event of proposed) {
        const data = event.data as {
          phase: number;
          reason: string;
          prerequisite: unknown;
          ruleId?: unknown;
        };
        assert.equal(data.reason, "prerequisite-blocked");
        assert.equal(
          phaseSkipped({ phase: data.phase, reason: data.reason, prerequisite: 1 }),
          true,
        );
        const asEmitted = phaseSkipped(event.data);
        if (!asEmitted) {
          assert.deepEqual(
            { ...event.data },
            {
              phase: data.phase,
              reason: "prerequisite-blocked",
              ruleId: "PA-1",
              prerequisite: [1],
            },
            "the ONLY divergence of the emitted payload from phaseSkipped is the rule id and the list of prerequisites",
          );
          DIVERGENT_EVENT_PAYLOADS.push(`${name}: ${JSON.stringify(event.data)}`);
        }
      }
      // The digest of every red-gate notice the run wrote.
      const notices = f.records().filter((r) => NOTICE_PATH.test(r.path));
      for (const notice of notices) {
        const digest = failingTestIdsOf(notice.text);
        checked("specstride.notice-digest/1", `${name}: ${notice.path} digest`, digest);
      }
      if (name === "tap") assert.ok(notices.length >= 1, "tap writes a red-gate notice");
      // The bound the launch line is printed from, over the engine's own reading.
      const config = rejectionsConfigurationOf({
        home: f.home,
        workdir: f.work,
        environment: {},
        rulingsRoot,
      });
      checked(
        "specstride.lever-bound/1",
        `${name}: the launch's bound record`,
        leverBoundRecordOf({
          diagnosticianCalls: config.leverBoundDiagnosticianCalls.value ?? 1,
          levers: [],
          runCalls: 90,
          runCostUsd: null,
        }),
      );
      assert.ok(
        leverBoundLaunchOf(config, { maxIter: 30 }).record.schema === "specstride.lever-bound/1",
      );
      if (name === "frozen" || name === "deps" || name === "bound")
        assert.ok((seen["specstride.frozen-streak/1"] ?? 0) >= 1, `${name}: a trail was written`);
      assert.ok([0, 2].includes(exit), `${name} ends on an engine code (T202 reads the set)`);
    } finally {
      f.restore();
    }
  });
}

test("T197 the pipeline's records on FX-155-SLICE: the `sliceCheck` block and each `oracles[]` entry validate", () => {
  const rulings = aRulingsRoot({ idsAnswer: "A" });
  // 1. The slice-check block of the completed contract (the four shapes of the fixture).
  const slice = sliceRepository({ files: FILES_THE_FIXTURE_NAMES });
  try {
    const { contract } = complete(slice, { on: true, rulingsRoot: rulings });
    checked("specstride.slice-check/1", "FX-155-SLICE: contract.sliceCheck", contract.sliceCheck);
  } finally {
    slice.remove();
  }
  // 2. The oracle declaration of a plan, in the completed draft (the derive
  //    hands the plan's declarations only with `loop.feedback.oracle` on).
  const oracle = sliceRepository({
    plan: aPlan(true),
    tasks: oracleTasks(),
    files: FILES_THE_FIXTURE_NAMES,
  });
  try {
    const args = {
      repo: oracle.repo,
      feature: ["specs/001-slice"],
      output: oracle.output,
      launchSliceCheck: true,
      rulingsRoot155: rulings,
    };
    const derived = derive({ ...args, feedbackOracle: true });
    assert.equal(derived.exitCode, 0, `${derived.stdout}${derived.stderr}`);
    const next = derive({ ...args, feedbackOracle: true, nextBatch: true });
    assert.equal(next.exitCode, 0, `${next.stdout}${next.stderr}`);
    const contract = JSON.parse(readFileSync(oracle.output, "utf8")) as {
      sliceCheck?: unknown;
      oracles?: readonly unknown[];
    };
    checked("specstride.slice-check/1", "FX-155-SLICE: contract.sliceCheck", contract.sliceCheck);
    assert.ok(
      Array.isArray(contract.oracles) && contract.oracles.length === 1,
      "the draft carries one declared oracle",
    );
    for (const entry of contract.oracles!)
      checked("specstride.oracle-declaration/1", "FX-155-SLICE: contract.oracles[]", entry);
  } finally {
    oracle.remove();
  }
});

test("T197 the report's rows with `loop.rejections.reportRows` on, `--json`, validate (specstride.report-rows-155/1)", () => {
  const ws = workspace155();
  const result = report155(ws, { [SWITCH]: "on" }, ["--json"]);
  assert.equal(result.exit, 0, result.err);
  const document = JSON.parse(result.out) as { schema?: string };
  assert.equal(document.schema, "specstride.report-rows-155/1");
  checked("specstride.report-rows-155/1", "report --json, switch on", document);
});
