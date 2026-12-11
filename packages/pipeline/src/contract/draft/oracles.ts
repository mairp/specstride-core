/**
 * T155/T156 (feature 155, US6, F155-FR-055) — the oracle a plan declares.
 *
 * An oracle is DECLARED DATA of the plan (data-model.md D11,
 * `specstride.oracle-declaration/1`): a task names a file whose expected
 * content stands in the plan itself. The engine computes ONE thing from it —
 * the hash of that expected content, through the canonical hasher of the
 * kernel (`hashContent`, F104-FR-027) — and invents no verification command
 * (XIV): an oracle is never a command, a gate or a check the engine runs.
 *
 * ## The declaration, in `plan.md`
 *
 * One HTML comment line that names the task and the repository-relative path
 * of the oracle, followed at the NEXT line by one fenced code block whose body
 * is the expected content of the file (the lines between the two fence lines,
 * each followed by a line end):
 *
 * ```md
 * <!-- specstride: oracle: T001 path: oracles/expected.json -->
 * ```json
 * {"answer": 42}
 * ```
 * ```
 *
 * `declaredAt` is the line of the comment (1-based) in the plan's path.
 * A comment with no fence under it declares nothing; a path that leaves the
 * repository (`..`, an absolute path) declares nothing. Nothing here reads a
 * file, a clock or the environment: a pure function of the plan's text.
 *
 * This module is shared by the completion of the draft (`complete.ts`, which
 * pins the declarations into the launch contract) and by the engine (which
 * watches each declared path at every pass start). Both therefore derive the
 * SAME pinned hash from the SAME plan, through the ONE hasher.
 */
import { hashContent } from "../kernel.ts";

/** The schema of a pinned oracle declaration (CQ-155-16: a proposal). */
export const DECLARED_ORACLE_DECLARATION_SCHEMA = "specstride.oracle-declaration/1" as const;

/** The kind of the source an oracle path enters `sources[]` with (T157). */
export const DECLARED_ORACLE_SOURCE_KIND = "oracle" as const;

/** The marker line of a declaration, as it stands in the plan. */
const DECLARATION =
  /^[ \t]*<!--[ \t]*specstride:[ \t]*oracle:[ \t]*(\S+)[ \t]+path:[ \t]*(\S+?)[ \t]*-->[ \t]*$/;
const FENCE_OPEN = /^[ \t]*```/;
const TASK_ID = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

/** What a plan declares: the expected content itself, with its source line. */
export type OracleDeclaration = {
  readonly taskId: string;
  /** The repository-relative path of the oracle file. */
  readonly path: string;
  /** The expected content of the file, as declared between the fences. */
  readonly expectedContent: string;
  /** Where the declaration stands: the plan's path and the comment's line. */
  readonly declaredAt: { readonly path: string; readonly line: number };
};

/** The record pinned into the launch contract's `oracles[]` (D11). */
export type OracleDeclarationRecord = {
  readonly schema: typeof DECLARED_ORACLE_DECLARATION_SCHEMA;
  readonly taskId: string;
  readonly path: string;
  /** The hash of the DECLARED expected content, through the canonical hasher. */
  readonly expectedSha256: string;
  readonly declaredAt: { readonly path: string; readonly line: number };
};

/** The expected content's hash of a declaration (the one thing computed). */
export function expectedSha256Of(declaration: OracleDeclaration): string {
  return hashContent(declaration.expectedContent);
}

/** The pinned record of one declaration: D11's four fields, nothing else. */
export function oracleDeclarationOf(declaration: OracleDeclaration): OracleDeclarationRecord {
  return {
    schema: DECLARED_ORACLE_DECLARATION_SCHEMA,
    taskId: declaration.taskId,
    path: declaration.path,
    expectedSha256: expectedSha256Of(declaration),
    declaredAt: { ...declaration.declaredAt },
  };
}

/** True for a repository-relative path that stays inside the repository. */
export function isARepositoryPath(path: string): boolean {
  return (
    path !== "" &&
    !path.startsWith("/") &&
    !/^[A-Za-z]:/.test(path) &&
    !path.split("/").includes("..")
  );
}

/**
 * The oracles a plan declares, in the order of their lines. A declaration
 * whose task id or path is malformed declares nothing (never a throw): an
 * undeclared oracle is no oracle (F155-FR-060).
 */
export function declaredOraclesOf(
  planText: string,
  planPath: string,
): readonly OracleDeclaration[] {
  const lines = planText.split("\n");
  const out: OracleDeclaration[] = [];
  for (const [index, line] of lines.entries()) {
    const match = DECLARATION.exec(line);
    if (match === null) continue;
    const [, taskId, path] = match as unknown as [string, string, string];
    if (!TASK_ID.test(taskId) || !isARepositoryPath(path)) continue;
    // The fence opens at the NEXT line; its body runs to the closing fence.
    if (index + 1 >= lines.length || !FENCE_OPEN.test(lines[index + 1] ?? "")) continue;
    const body: string[] = [];
    let end = index + 2;
    for (; end < lines.length; end++) {
      if (FENCE_OPEN.test(lines[end] ?? "")) break;
      body.push(lines[end] ?? "");
    }
    // A fence never closed declares nothing.
    if (end >= lines.length) continue;
    out.push({
      taskId,
      path,
      expectedContent: body.map((one) => `${one}\n`).join(""),
      declaredAt: { path: planPath, line: index + 1 },
    });
  }
  return out;
}
