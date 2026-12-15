/**
 * Feature 158, phase 2, T012 — the learning-binding rules port the composed
 * verb hands to `derive` and `validateContract` (F158-FR-008; the port of
 * `pipeline/src/contract/ports.ts`).
 *
 * The module BUILDS the port; the rules live in `@specstride/learning`
 * (`binding.ts`) and the state layout in `@specstride/pipeline` (`layout.ts`):
 * this wiring owns none of them. Every import is RELATIVE (the import
 * boundary of the CLI composition), and the port carries no state beyond the
 * resolved decisions file of the feature's slug.
 */
import {
  deriveLearningBlock,
  learningDecisionsLogicalName,
  validateLearningBinding,
} from "../../../learning/src/binding.ts";
import { physicalPathOfLogicalName } from "../../../pipeline/src/contract/layout.ts";
import type {
  LearningBindingRulesPort,
  LearningBindingVerdict,
  LearningBlock,
  LearningDeriveInput,
} from "../../../pipeline/src/contract/ports.ts";
import type { LearningMode } from "../../../learning/src/mode.ts";

/** The input of the port builder: the repository root, the feature slug and the mode in force. */
export type LearningPortInput = {
  /** The repository root the state layout resolves the decisions file under. */
  readonly root: string;
  /** The slug the logical name of the decision log carries. */
  readonly slug: string;
  /** The learning mode in force on the call (the block records it verbatim). */
  readonly learningMode: string;
};

/**
 * F158-FR-008 — the learning-binding rules port of one feature: `derive`
 * reads the block of the decision log at the feature's state path (`null`
 * where the log is absent or carries no run id), and `validate` maps the
 * rules' verdict — the structural findings with the class `learning` (exit
 * 20) and the two prefix refusals (exit 23) — onto the port's verdict.
 */
export function buildLearningPort(input: LearningPortInput): LearningBindingRulesPort {
  const decisionsFile = physicalPathOfLogicalName(
    input.root,
    learningDecisionsLogicalName(input.slug),
  );
  return {
    derive(entry: LearningDeriveInput): LearningBlock | null {
      return deriveLearningBlock({
        mode: input.learningMode as LearningMode,
        decisionsFile,
        slug: entry.slug,
      }) as LearningBlock | null;
    },
    validate(contract: {
      readonly configuration?: LearningBlock | undefined;
    }): LearningBindingVerdict {
      const verdict = validateLearningBinding({
        contract,
        decisionsFile,
        slug: input.slug,
      });
      return {
        structural: verdict.structural,
        refusals: verdict.refusals,
        ok: verdict.ok,
        exit: verdict.exit,
      };
    },
  };
}
