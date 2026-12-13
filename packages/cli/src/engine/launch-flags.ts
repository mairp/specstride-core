/**
 * T005 of feature 156 — the settings a launch carries as FLAGS (F156-FR-009,
 * F156-FR-013, F156-FR-014, F156-FR-015).
 *
 * The engine reads its settings from the ENVIRONMENT and the configuration
 * files, never from its command line: `loopConfigurationOf` hands the merge
 * the environment and no argv. A reverse launch carries settings as flags
 * because F108-FR-008 asks it to: the commit switch `loop.gitCommits` set to
 * off "at the rank of a flag, whatever user, project or environment
 * configuration says".
 *
 * This module is the bridge, and it owns no setting: every flag of rank 2 is
 * exported, for the life of the run, into the environment of the launch under
 * the key's alias — the pairing the alias table of annex X §X.8 holds, read
 * through `@specstride/config` and never spelled here. The rank holds against
 * a configuration file because the alias layer stands above the files, and
 * against an inherited variable because the flag is written after it.
 *
 * THE ONE LIMIT, stated: a flag so exported reaches the engine at the rank of
 * the ENVIRONMENT. The layers of a snapshot and of a carried resume stand
 * above that rank in F110-FR-014; a launch that carries neither — a first
 * run — is held exactly as a flag is. This is the divergence DV-156-05 of the
 * specification, and the reason a key no variable aliases refuses the call
 * rather than being accepted and dropped.
 */
import { flagOffers, variablesOfKey } from "@specstride/config";
import { adapters } from "@specstride/spec-formats";
import type { model as specModel } from "@specstride/spec-formats";

/**
 * The flags a reverse launch passes on (F108-FR-003) that the engine already
 * reads from its environment, with the variable each names. `--test-plan` and
 * `--generate-tests` ride the same way: they are the as-is variables of the
 * verification plan for people (F156-FR-015).
 */
export const FLAGS_AND_THEIR_VARIABLES: readonly Readonly<{
  readonly flag: string;
  readonly variable: string;
}>[] = Object.freeze([
  Object.freeze({ flag: "--proposer", variable: "SPECSTRIDE_PROPOSER" }),
  Object.freeze({ flag: "--critic", variable: "SPECSTRIDE_CRITIC" }),
  Object.freeze({ flag: "--max-rejects", variable: "SPECSTRIDE_MAX_REJECTS" }),
  Object.freeze({ flag: "--max-iter", variable: "SPECSTRIDE_MAX_ITER" }),
  Object.freeze({ flag: "--test-plan", variable: "SPECSTRIDE_TEST_PLAN" }),
  Object.freeze({ flag: "--generate-tests", variable: "SPECSTRIDE_GENERATE_TESTS" }),
]);

/** The flag that names the grammar the phases are read with (F156-FR-011). */
export const SPEC_FORMAT_FLAG = "--spec-format" as const;

/** The flag that names the feature (F156-FR-010). */
export const FEATURE_FLAG = "--feature" as const;

/**
 * F156-FR-009 — the value a flag of the launch was given, as the router's own
 * readers read one (`verificationCommandsPathOfTheLaunch`): the first
 * spelling wins, `--flag VALUE` or `--flag=VALUE`, and an empty value reads
 * as none.
 */
export function valueOfTheLaunchFlag(argv: readonly string[], flag: string): string | undefined {
  for (let at = 0; at < argv.length; at += 1) {
    const arg = argv[at] as string;
    if (arg === flag) {
      const value = argv[at + 1];
      return value === undefined || value === "" ? undefined : value;
    }
    if (arg.startsWith(`${flag}=`)) {
      const value = arg.slice(flag.length + 1);
      return value === "" ? undefined : value;
    }
  }
  return undefined;
}

/** The grammar name a launch gave with `--spec-format`, where it gave one. */
export function specFormatOfTheLaunch(argv: readonly string[]): string | undefined {
  return valueOfTheLaunchFlag(argv, SPEC_FORMAT_FLAG);
}

/**
 * The grammar a format name answers to, as the registry resolves it (the
 * alias `openspec` included), or `undefined` where none does. The registry
 * throws on a name it does not know; here that is an answer and not an
 * error, so the front door can refuse the launch with its own message.
 */
export function grammarNamed(name: string): specModel.SpecGrammar | undefined {
  try {
    return adapters.grammarOf(name);
  } catch {
    return undefined;
  }
}

/** The feature a launch gave with `--feature`, where it gave one (F156-FR-010). */
export function featureOfTheLaunch(argv: readonly string[]): string | undefined {
  return valueOfTheLaunchFlag(argv, FEATURE_FLAG);
}

/**
 * F156-FR-013 — the refusals of the `--set` flags and of the short flags of
 * §K.10 a launch carries: the errors of their offers, in the order of the
 * command line, and one for every key no variable aliases (a flag that
 * cannot reach the engine is refused, never accepted and dropped). Empty
 * where the launch carries none or all of them stand.
 */
export function setFlagsRefusalsOfTheLaunch(argv: readonly string[]): readonly string[] {
  const { offers, errors } = flagOffers(argv);
  const messages = errors.map((error) => error.message);
  for (const offer of offers) {
    if (variablesOfKey(offer.key).length === 0) {
      messages.push(
        `${offer.place}: the key \`${offer.key}\` has no variable the engine reads, ` +
          "so the flag cannot reach it (annex X §X.8)",
      );
    }
  }
  return Object.freeze(messages);
}

/** The text a value is exported as: a string as it is, anything else as JSON writes it. */
function textOf(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

/**
 * F156-FR-013, F156-FR-014, F156-FR-015 — export the flags of a launch into
 * an environment, in the order of the command line (the last one wins), and
 * answer the function that puts every name back as it was. The caller runs
 * that function when the run ends, so a launch that runs in-process leaves
 * no setting behind.
 */
export function exportFlagsOfTheLaunch(
  argv: readonly string[],
  environment: NodeJS.ProcessEnv,
): () => void {
  const entries: readonly (readonly [string, string])[] = Object.freeze([
    ...FLAGS_AND_THEIR_VARIABLES.flatMap(({ flag, variable }) => {
      const value = valueOfTheLaunchFlag(argv, flag);
      return value === undefined ? [] : [[variable, value] as const];
    }),
    ...flagOffers(argv).offers.flatMap((offer) =>
      variablesOfKey(offer.key).map((variable) => [variable, textOf(offer.value)] as const),
    ),
  ]);
  const previous: Record<string, string | undefined> = {};
  for (const [name, value] of entries) {
    if (!(name in previous)) previous[name] = environment[name];
    environment[name] = value;
  }
  return () => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete environment[name];
      else environment[name] = value;
    }
  };
}

/** True where the launch named where the plan for people or the scaffolds go (F156-FR-015). */
export function namesThePlanForPeople(argv: readonly string[]): boolean {
  return (
    valueOfTheLaunchFlag(argv, "--test-plan") !== undefined ||
    valueOfTheLaunchFlag(argv, "--generate-tests") !== undefined
  );
}
