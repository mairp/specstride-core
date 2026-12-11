/**
 * The helpers of the bound tests of spec 155 (phase 5; T065 to T068): a
 * promoted launch contract the real dry run of `packages/pipeline/src/contract/
 * launch/dry-run.ts` accepts (strict, with the source check), the bound lines
 * of an output, and the lever records a run wrote.
 *
 * The contract is the smallest record the strict validation accepts: one
 * `tasks` source (hashed over the fixture's `tasks.md`), one stage of the kind
 * `specstride`, the bootstrap finding resolved, an empty inventory. It is
 * promoted through the one writer of `validated` (`promotedRecord`), so its
 * stamp is the one the dry run checks. It is written under a temporary
 * directory and nothing of the fixture is touched.
 */
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { promotedRecord } from "../../../pipeline/src/contract/promote/promote.ts";

/** A line of the bound, as the launch and the dry run print it. */
export const BOUND_LINE = /^bound: per attempt /;

/** The lines of an output that are the bound's. */
export function boundLinesOf(output: string): readonly string[] {
  return output.split("\n").filter((line) => BOUND_LINE.test(line));
}

/** Write a promoted launch contract for `root` under a temporary directory; its path. */
export function validatedContractOf(root: string, tasksFile: string): string {
  const text = readFileSync(tasksFile, "utf8");
  const contract = {
    schema: "specstride.launch-contract/1",
    id: "pipeline:bound-155:contract",
    status: "validated",
    generated_by: { tool: "contract-derive", version: "test" },
    repository: { root: ".", head: "02354db" },
    authorized_roots: [root],
    sources: [
      {
        path: tasksFile,
        kind: "tasks",
        sha256: createHash("sha256").update(text).digest("hex"),
        semantic_sha256: createHash("sha256")
          .update(text.replace(/\[[ x]\]/g, "[ ]"))
          .digest("hex"),
        lines: text.split("\n").length,
      },
    ],
    inventory: { prerequisites: [], tasks: [], shell_candidates: [], verification_documents: [] },
    coverage: [],
    findings: [
      {
        id: "semantic-derivation-required",
        severity: "blocker",
        status: "resolved",
        message: "resolved by the test",
        source: { anchor: "artifact-set", line: 1, path: "." },
        resolution: "resolved by the test",
      },
    ],
    stages: [
      {
        id: "s1",
        kind: "specstride",
        depends_on: [],
        cwd: root,
        action: ["true"],
        preconditions: [],
        postconditions: [{ check: "env_set", target: "PATH", timing: "stage" }],
        recovery: { max_attempts: 1 },
        evidence: [],
      },
    ],
  };
  const dir = mkdtempSync(join(tmpdir(), "specstride-bound-contract-155-"));
  const file = join(dir, "contract.json");
  writeFileSync(file, JSON.stringify(promotedRecord(contract)));
  return file;
}

/** One record `specstride.lever-call/1` a run wrote. */
export type LeverCallRecord = {
  readonly schema: string;
  readonly role: string;
  readonly phase: number;
  readonly attempt: number;
  readonly outcome: string;
  readonly countsAgainst: { readonly cap: number | null; readonly bound: number | null };
  readonly ruleId: string;
};

/** The lever records among a fixture's records, in write order. */
export function leverRecordsOf(
  records: readonly { readonly path: string; readonly text: string }[],
): readonly LeverCallRecord[] {
  return records
    .filter((record) => /\/features\/001-one\/lever\/\d+\.json$/.test(record.path))
    .sort((a, b) => (a.path < b.path ? -1 : 1))
    .map((record) => JSON.parse(record.text) as LeverCallRecord);
}

/** The text of the user configuration file of a fixture's private `HOME`. */
export function userConfigPathOf(home: string): string {
  return join(home, ".config", "specstride", "config.yaml");
}

/** Set one dotted key of that file (the fixture writes one quoted key per line). */
export function setUserConfigKey(home: string, key: string, value: unknown): void {
  const file = userConfigPathOf(home);
  const line = `"${key}": ${JSON.stringify(value)}`;
  const lines = readFileSync(file, "utf8")
    .split("\n")
    .filter((text) => text !== "" && !text.startsWith(`"${key}":`));
  writeFileSync(file, `${lines.join("\n")}\n${line}\n`);
}
