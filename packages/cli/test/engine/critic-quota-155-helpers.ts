/**
 * The harness of phase 18 of spec 155 (T178, T180, T181): the engine on
 * FX-155-QUOTA with a stub critic that answers a quota line, and a quota
 * wait whose clock is the test's (the wait "sleeps" at once and records what
 * it was asked to wait). No model is called.
 */
import { createHash } from "node:crypto";

import type { fixture155 } from "../../../../tests/inertness/155/helpers.ts";

/** A critic call the stub answered, with the session and the nonce its prompt carried. */
export type CriticCallSeen = {
  readonly session: string;
  readonly nonce: string;
  readonly prompt: string;
};

/** The nonce a critic prompt asks the verdict for (the first `VERDICT <nonce>:` line). */
export function nonceOfThePrompt(prompt: string): string {
  return /VERDICT ([0-9a-f]+):/.exec(prompt)?.[1] ?? "";
}

/** The critic calls of a run, in call order. */
export function criticCallsOf(f: ReturnType<typeof fixture155>): readonly CriticCallSeen[] {
  return f
    .prompts()
    .filter((one) => one.role === "critic")
    .map((one) => ({
      session: one.session,
      nonce: nonceOfThePrompt(one.prompt),
      prompt: one.prompt,
    }));
}

/** The places a prompt names its nonce, as one placeholder. */
export function withoutTheNonce(prompt: string): string {
  const nonce = nonceOfThePrompt(prompt);
  return nonce === "" ? prompt : prompt.split(nonce).join("<nonce>");
}

/** The hash the records hold in place of a nonce (`nonceHashOf` of the core). */
export function nonceHashOf(nonce: string): string {
  return createHash("sha256").update(nonce).digest("hex");
}

/** A clock of the quota wait that sleeps at once and records each wait. */
export function asleepAtOnce(): {
  readonly clock: { readonly now: () => number; readonly sleep: (ms: number) => Promise<void> };
  readonly slept: number[];
} {
  const slept: number[] = [];
  return {
    slept,
    clock: {
      now: () => Date.now(),
      sleep: async (ms) => {
        slept.push(ms);
      },
    },
  };
}

/** The events of a run of one type. */
export function eventsOf(
  f: ReturnType<typeof fixture155>,
  type: string,
): readonly { readonly type: string; readonly data: Record<string, unknown> }[] {
  return f.events().filter((event) => event.type === type);
}

/** The `specstride.lever-call/1` records of the run, parsed, in write order. */
export function leverRecordsOf(
  f: ReturnType<typeof fixture155>,
): readonly Record<string, unknown>[] {
  return f
    .records()
    .filter((record) => /\/features\/001-one\/lever\/\d+\.json$/.test(record.path))
    .map((record) => JSON.parse(record.text) as Record<string, unknown>);
}
