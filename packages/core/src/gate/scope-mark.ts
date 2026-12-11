/**
 * T086 — the out-of-scope mark of one failing test (spec 155, US3;
 * F155-FR-033, -003; data-model.md D4): `scopeMarkOf(id, markerLine,
 * writeScopes)` over the pure table `SCOPE_MARK_TABLE`
 * (`packages/core/data/scope-mark-table.json`, point `digest.scope-mark`,
 * rows OS-1…OS-3).
 *
 *  - OS-3: no path is derivable from the id and its marker line →
 *    `scope-not-derivable` (the notice's text: "scope not derivable");
 *  - OS-2: the path lies inside a write scope → `none`;
 *  - OS-1: the path lies outside every write scope → `out-of-scope`.
 *
 * The write scopes are the phase's, read by the caller through the canonical
 * model (`SpecPhase.writeScope`, the `scope:` line of the tasks document) and
 * NEVER from the proposer's claim (F155-FR-033). The path is read from what
 * the runner printed — the TAP name (`not ok <n> - <file> > <name>`), pytest's
 * `FAILED <file>::<test> - <message>`, or the id itself — as written in the
 * marker line or the id, never resolved against the tree: the mark says where
 * the failing test lives, by its own name.
 *
 * The mark is a MARK, never a selection (F155-FR-034).
 *
 * Pure: no I/O, no clock, no randomness.
 */
import { evaluateTable, loadTable, type LoadedTable } from "@specstride/kernel";

import { SCOPE_MARK_TABLE } from "./tables-155.ts";

/** The decision point of the table. */
export const SCOPE_MARK_POINT = "digest.scope-mark" as const;

/** The closed choices of the table. */
export const SCOPE_MARK_CHOICES = Object.freeze([
  "out-of-scope",
  "none",
  "scope-not-derivable",
] as const);

/** One choice of the table. */
export type ScopeMarkChoice = (typeof SCOPE_MARK_CHOICES)[number];

/** One decision: the mark, the rule id that fired, and the path it was taken on. */
export type ScopeMark = {
  readonly mark: ScopeMarkChoice;
  readonly ruleId: string;
  /** The repository-relative test file the id names, or `null` (OS-3). */
  readonly path: string | null;
};

const LOADED: LoadedTable = loadTable(SCOPE_MARK_TABLE);

/** A file path as a runner prints it: directories, a name, a dot, an extension. */
const PATH_LIKE =
  /^(?:\.{1,2}\/)?[\w@][\w@.\-/[\]]*\/[\w@.\-/[\]]+$|^(?:\.{1,2}\/)?[\w@-][\w@.-]*\.[A-Za-z][A-Za-z0-9]*$/u;

/** The prefixes of a marker line, as the digest lists them (F105-FR-037, F155-FR-028). */
const MARKER_PREFIX = /^(?:FAILED |ERROR |E {3})/u;
const TAP_LINE = /^not ok \d+(?: - (.*?))?(?: # .*)?\s*$/u;

/** The name a TAP line carries, or `null` where the text is no TAP line. */
function tapNameOf(text: string): string | null {
  const tap = TAP_LINE.exec(text);
  return tap === null ? null : (tap[1] ?? "").trim();
}

/** Whether one token reads as a test file path. */
function isPathLike(token: string): boolean {
  return !token.includes("..") && token.length > 2 && PATH_LIKE.test(token);
}

/**
 * The repository-relative test file one text names, or `null`: the first
 * path-like piece of the text, split where a runner separates the file from
 * the test (`::` of pytest, ` > ` of the fixture's TAP, a space, a comma, a
 * ` - ` message).
 */
function pathIn(text: string): string | null {
  const candidates = text
    .replace(MARKER_PREFIX, "")
    .split(/::| > | - |\s|,|#/u)
    .map((piece) => piece.trim())
    .filter((piece) => piece !== "");
  return candidates.find(isPathLike) ?? null;
}

/**
 * The test file a failing id names, from the id and its marker line as the
 * runner printed them, or `null` where neither holds a path (OS-3).
 */
export function testPathOf(id: string, markerLine: string = ""): string | null {
  return pathIn(id) ?? pathIn(tapNameOf(markerLine) ?? markerLine);
}

/** `path` is `scope` or lies under it as a directory. */
export function insideAScope(path: string, scope: string): boolean {
  const clean = scope.replace(/^\.\//u, "").replace(/\/+$/u, "");
  return clean !== "" && (path === clean || path.startsWith(`${clean}/`));
}

/** Whether a path lies inside at least one of the write scopes. */
export function insideAWriteScope(path: string, writeScopes: readonly string[]): boolean {
  return writeScopes.some((scope) => insideAScope(path, scope));
}

/**
 * F155-FR-033 — the out-of-scope mark of one failing id, over
 * `SCOPE_MARK_TABLE`. `writeScopes` are the phase's, repository-relative.
 */
export function scopeMarkOf(
  id: string,
  markerLine: string,
  writeScopes: readonly string[],
): ScopeMark {
  const path = testPathOf(id, markerLine);
  const decision = evaluateTable(LOADED, SCOPE_MARK_POINT, {
    pathDerivable: path !== null,
    pathInsideAWriteScope: path !== null && insideAWriteScope(path, writeScopes),
  });
  return {
    mark: decision.choice as ScopeMarkChoice,
    ruleId: decision.ruleId,
    path,
  };
}
