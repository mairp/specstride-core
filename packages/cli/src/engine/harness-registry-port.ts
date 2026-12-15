/**
 * Feature 158, phase 2, T014 — the harness registry port of the composed
 * verb (F158-FR-007; the port of `pipeline/src/contract/ports.ts`).
 *
 * Three pieces of wiring, none of them a rule of its own:
 *
 * - `termsGateOf` — the terms decision of one provider (F147-FR-004, -008)
 *   over the shipped terms table, at the audience the environment names
 *   (`personal` by default) and at the default tier of the provider, tier 2
 *   where the table names none;
 * - `buildHarnessRegistryPort` — the port whose `holds` resolves the id
 *   through the registry of EP-02 over the adapter's own entry
 *   (`dshRegistryEntry`), and whose `completion` runs the ONE call through
 *   the harness port of EP-02 (`createHarnessPort`) — the terms gate is
 *   asked before the call, the reply's first line trimmed is kept when it is
 *   one of the choices of the request (else the answer is empty), and every
 *   answer carries the harness id and the route `delegated-harness`;
 * - `dshOneShotCompletion` — the one-shot completion over the `dsh`
 *   executable itself: one fresh-session pass (the adapter's `dshStartPass`)
 *   whose reply is read after the pass has ended and cut at the byte cap of
 *   the request.
 *
 * Every import that crosses a package is RELATIVE (the import boundary of
 * the CLI composition).
 */
import {
  PORT_OPERATIONS,
  createHarnessPort,
  type PortOperation,
  type TermsDecision,
  type TermsGate,
} from "../../../harness/src/port/port.ts";
import { createRegistry } from "../../../harness/src/registry/registry.ts";
import { resolveReference } from "../../../harness/src/registry/resolve.ts";
import { dshRegistryEntry } from "../../../adapter-dsh/src/index.ts";
import { dshStartPass } from "../../../adapter-dsh/src/start-pass/index.ts";
import { defaultTier, gateEntry, makeEvaluate, shippedData } from "@specstride/policy/terms";
import type { CompletionAnswer, CompletionRequest, HarnessRegistryPort } from "../../../pipeline/src/contract/ports.ts";

/** The audience of the terms gate when the environment names none. */
const DEFAULT_AUDIENCE = "personal";

/** The audience of the run, as the environment names it (closed set of F147). */
function audienceOf(environment: NodeJS.ProcessEnv): "personal" | "distributed" {
  return environment.SPECSTRIDE_AUDIENCE === "distributed" ? "distributed" : DEFAULT_AUDIENCE;
}

/**
 * F147-FR-004, -008 — the terms decision of one provider at role resolution:
 * the shipped table evaluated at the default tier of the provider (tier 2
 * where the table names none — F147-FR-010 reads tiers, never guesses a
 * provider). Pure, and recorded nowhere: the composed verb only evaluates.
 */
export function termsGateOf(
  provider: string,
  audience: "personal" | "distributed",
): TermsGateDecision {
  return gateEntry(makeEvaluate(shippedData()), {
    provider,
    authTier: defaultTier(provider, audience) ?? 2,
    audience,
  });
}

/** A terms decision imported from `@specstride/policy/terms`. */
type TermsGateDecision = ReturnType<typeof gateEntry>;

/**
 * The gate the port asks before every call: the injected one (a `TermsGate`,
 * a boolean, or a `(provider, audience) => boolean` the tests inject), else
 * `termsGateOf` over the shipped table.
 */
function gateFor(
  termsGate: TermsGate | boolean | ((provider: string, audience: string) => boolean) | undefined,
  provider: string,
  audience: "personal" | "distributed",
): TermsGate {
  if (termsGate === undefined) {
    const decision = termsGateOf(provider, audience);
    return { decide: (): TermsDecision => ({ allowed: decision.decision === "allowed" }) };
  }
  if (typeof termsGate === "boolean") return { decide: (): TermsDecision => ({ allowed: termsGate }) };
  if (typeof termsGate === "function") {
    return { decide: (): TermsDecision => ({ allowed: termsGate(provider, audience) }) };
  }
  return termsGate;
}

/** The time limits of the port: the request's limit on `complete`, the default elsewhere. */
function timeLimitsOf(limitMs: number): Readonly<Record<PortOperation, number>> {
  return Object.fromEntries(
    PORT_OPERATIONS.map((operation) => [operation, limitMs]),
  ) as Readonly<Record<PortOperation, number>>;
}

/** The first line of a reply, trimmed. */
function firstLineOf(reply: string): string {
  return (reply.split("\n", 1)[0] ?? "").trim();
}

/** The input of the port builder. */
export type HarnessRegistryPortInput = {
  /** The named profile of the registry, as the run resolved it (absent: none). */
  readonly profile?: string | undefined;
  /** The one-shot pass of the `complete` level (the tests inject a stub). */
  readonly pass: (request: unknown) => Promise<unknown> | unknown;
  /** The terms gate in force; absent reads `termsGateOf`. */
  readonly termsGate?:
    | TermsGate
    | boolean
    | ((provider: string, audience: string) => boolean)
    | undefined;
};

/**
 * F158-FR-007 — the harness registry port of the composed verb. `holds`
 * resolves the id through the registry over the adapter's entry and nothing
 * else; `completion` runs one call through the harness port of EP-02 and
 * maps the reply onto the answer of the delegation.
 */
export function buildHarnessRegistryPort(
  input: HarnessRegistryPortInput,
): HarnessRegistryPort {
  const registry = createRegistry({
    ...(input.profile === undefined ? {} : { profile: input.profile }),
    sources: [() => [dshRegistryEntry()]],
  });
  return {
    holds: (harnessId: string): boolean => resolveReference(registry, harnessId).ok,
    completion: async (request: CompletionRequest): Promise<CompletionAnswer> => {
      const audience = audienceOf(process.env);
      const harnessId = "dsh";
      const gate = gateFor(input.termsGate, harnessId, audience);
      const port = createHarnessPort({
        // The `complete` level returns the record `{ reply }` the result set
        // of the port names; the injected pass answers with the text.
        adapter: {
          complete: async (r: unknown) => {
            const reply = await input.pass(r);
            return { reply: typeof reply === "string" ? reply : "" };
          },
        },
        timeLimits: timeLimitsOf(request.timeLimitMs),
        termsGate: gate,
      });
      const call = await port.complete(request);
      const value = call.ok ? call.value : undefined;
      const reply =
        typeof value === "object" &&
        value !== null &&
        typeof (value as { reply?: unknown }).reply === "string"
          ? (value as { reply: string }).reply
          : "";
      const firstLine = firstLineOf(reply);
      const choiceId = request.choiceIds.includes(firstLine) ? firstLine : "";
      return { itemId: request.itemId, choiceId, harnessId, route: "delegated-harness" };
    },
  };
}

/**
 * F158-FR-007 — the one-shot completion over the `dsh` executable itself:
 * ONE fresh-session pass (the write root is the working directory, the only
 * root the adapter names), the reply read after the pass has ended and cut
 * at the byte cap of the request, the first line trimmed kept when it is one
 * of the choices.
 */
export async function dshOneShotCompletion(
  request: CompletionRequest,
  model: string,
): Promise<CompletionAnswer> {
  const harnessId = "dsh";
  const started = await dshStartPass({
    promptReference: request.prompt,
    workingDirectory: process.cwd(),
    writeRoot: process.cwd(),
    session: { kind: "fresh" },
    model,
    modelTierOrEffort: "",
    containment: "C2",
    environmentAllowList: [],
    timeLimitMs: request.timeLimitMs,
    transport: "subprocess",
    // The consumer's environment travels: it names the search path the
    // executable is resolved on and every setting of the pass.
    env: process.env as Readonly<Record<string, string>>,
    path: process.env.PATH,
  });
  if (!started.ok) {
    return { itemId: request.itemId, choiceId: "", harnessId, route: "delegated-harness" };
  }
  const handle = started.handle;
  await handle.ended;
  const full = await handle.reply();
  const cut = Buffer.from(full, "utf8").subarray(0, request.outputCap).toString("utf8");
  const firstLine = firstLineOf(cut);
  const choiceId = request.choiceIds.includes(firstLine) ? firstLine : "";
  return { itemId: request.itemId, choiceId, harnessId, route: "delegated-harness" };
}
