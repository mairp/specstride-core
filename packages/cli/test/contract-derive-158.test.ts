/**
 * F158-FR-021 (T010) — the inventory record of a verification-commands
 * document names the phase map `phase_map`, the name the inventory schema
 * declares (`verification_documents.items.properties`); the derived draft
 * carries `phase_map` and no property `phases`, and the validator names no
 * `additional properties` error for it (the defect observed 2026-12-15: a
 * draft derived beside a document was refused with
 * `/inventory/verification_documents/0: must NOT have additional properties`).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { derive, type DeriveArgs } from "../../pipeline/src/contract/commands/derive.ts";
import { validateContract } from "../../pipeline/src/contract/commands/validate.ts";

/** A repository with one feature and, when asked, a document beside it. */
function aRepository(options: { readonly document?: Record<string, unknown> | undefined }): string {
  const root = mkdtempSync(join(tmpdir(), "cli-derive-158-"));
  const feature = join(root, "specs", "001-docs");
  mkdirSync(feature, { recursive: true });
  writeFileSync(join(root, "README.md"), "# docs\n", "utf8");
  writeFileSync(
    join(feature, "spec.md"),
    "# Feature Specification: Docs\n\n- **FR-001**: it documents.\n",
    "utf8",
  );
  writeFileSync(
    join(feature, "plan.md"),
    ["# Implementation Plan: Docs", "", "## Verification", "", "```bash", "true", "```", ""].join(
      "\n",
    ),
    "utf8",
  );
  writeFileSync(
    join(feature, "tasks.md"),
    ["# Tasks: Docs", "", "## Phase 1: One", "", "- [ ] T001 Make `src/doc.ts`", ""].join("\n"),
    "utf8",
  );
  if (options.document !== undefined) {
    writeFileSync(
      join(feature, "verification-commands.json"),
      `${JSON.stringify(options.document, null, 2)}\n`,
      "utf8",
    );
  }
  return root;
}

/** A derived draft at `<repo>/contract.json`, exit 0 asserted. */
function derivedDraft(repo: string): Record<string, unknown> {
  const args: DeriveArgs = {
    repo,
    feature: ["specs/001-docs"],
    output: join(repo, "contract.json"),
  };
  const result = derive(args);
  assert.equal(result.exitCode, 0, `${result.stdout}${result.stderr}`);
  return JSON.parse(readFileSync(join(repo, "contract.json"), "utf8")) as Record<string, unknown>;
}

/** The first record of the draft's `verification_documents`. */
function firstDocumentRecord(draft: Record<string, unknown>): Record<string, unknown> {
  const inventory = draft["inventory"] as Record<string, unknown>;
  const documents = inventory["verification_documents"] as Record<string, unknown>[];
  assert.equal(documents.length, 1);
  return documents[0] as Record<string, unknown>;
}

test("PT-158-043 F158-FR-021: the record of a document with a phase map carries phase_map and no phases", () => {
  const root = aRepository({
    document: {
      schema_version: "specstride.verification-commands/1",
      phases: { "1": ["true"] },
      commands: [{ id: "one", phase: 1, executable: "true" }],
    },
  });
  const record = firstDocumentRecord(derivedDraft(root));
  assert.deepEqual(record["phase_map"], { "1": ["true"] });
  assert.equal("phases" in record, false, "no property phases remains");
});

test("PT-158-043 F158-FR-021: the record of a document without a phase map carries phase_map null", () => {
  const root = aRepository({
    document: {
      schema_version: "specstride.verification-commands/1",
      commands: [{ id: "one", phase: 1, executable: "true" }],
    },
  });
  const record = firstDocumentRecord(derivedDraft(root));
  assert.equal(record["phase_map"], null);
  assert.equal("phases" in record, false, "no property phases remains");
});

test("PT-158-043 F158-FR-021: validating the draft derived beside a document names no additional properties", () => {
  const root = aRepository({
    document: {
      schema_version: "specstride.verification-commands/1",
      phases: { "1": ["true"] },
      commands: [{ id: "one", phase: 1, executable: "true" }],
    },
  });
  const draft = derivedDraft(root);
  const file = join(root, "contract.json");
  const result = validateContract({ file, allowDraft: true, noSourceCheck: true });
  const output = `${result.stdout}${result.stderr}`;
  assert.doesNotMatch(output, /additional properties/u);
  assert.equal(
    (draft["inventory"] as Record<string, unknown>)["verification_documents"] !== undefined,
    true,
  );
});
