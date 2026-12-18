/**
 * T025 of feature 159 — the task-named path set of a phase (F159-FR-009).
 *
 * At the phase entry the engine freezes ONE set of paths: every file path a
 * task's text of the committed task list names, read through
 * `pathsNamedByTheTextOfATask`, PLUS the evidence document, every verification
 * document and `spec.md`, `plan.md`, `tasks.md` of the feature. A task whose
 * text names no path names nothing. The evidence and those documents are
 * never out of scope (F159-FR-009).
 *
 * The helper is pure: it reads no file and no clock, so the unit test holds
 * the set over a fixture task list (PT-159-010) and the engine freezes the
 * same set into the phase's run records.
 */
import { pathsNamedByTheTextOfATask } from "../../../layer-parallel/src/scope.ts";

/** What the set is built from, all paths workdir-relative as the tasks name them. */
export interface TaskNamedPathSetInput {
  /** The tasks of the phase, as the committed task list holds them. */
  readonly tasks: readonly { readonly text: string }[];
  /** The evidence document of the phase (workdir-relative). */
  readonly evidencePath: string;
  /** The verification documents (the verification-commands document(s)). */
  readonly verificationDocPaths: readonly string[];
  /** `spec.md`, `plan.md` and `tasks.md` of the feature (workdir-relative). */
  readonly featureDocPaths: readonly string[];
}

/**
 * The frozen task-named path set: sorted, without repeats, empty names
 * dropped. A task that names no path contributes nothing; the documents are
 * members whatever the tasks say.
 */
export function taskNamedPathSetOf(input: TaskNamedPathSetInput): readonly string[] {
  const named = [
    ...input.tasks.flatMap((task) => pathsNamedByTheTextOfATask(task.text)),
    input.evidencePath,
    ...input.verificationDocPaths,
    ...input.featureDocPaths,
  ].filter((path) => path !== "");
  return Object.freeze([...new Set(named)].sort());
}
