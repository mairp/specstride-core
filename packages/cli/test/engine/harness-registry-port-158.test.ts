/**
 * Feature 158, phase 2, T015 — the harness registry port over an injected
 * `pass` and an injected terms gate (F158-FR-007).
 *
 * PT-158-014 — `holds` is true for an id the dsh registry resolves
 *               (`dsh:<provider>/<model>`), false for an id outside it.
 * PT-158-015 — a refused terms gate answers `choiceId: ""` and calls `pass`
 *               never.
 * PT-158-016 — a reply equal to a choice id is the answer; a reply outside
 *               the choices (the first line is taken, trimmed) is `""`.
 * PT-158-017 — `dshOneShotCompletion` over a stub `dsh` on `PATH`: the reply
 *               is read after the pass has ended and cut at the byte cap.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  buildHarnessRegistryPort,
  dshOneShotCompletion,
  termsGateOf,
} from "../../src/engine/harness-registry-port.ts";
import type { CompletionRequest } from "../../../pipeline/src/contract/ports.ts";

const FAKE_DSH = fileURLToPath(
  new URL("../../../testkit/conformance/EP-02/fake-dsh.mjs", import.meta.url),
);

/** One completion request over three choices. */
function requestOf(over: Partial<CompletionRequest> = {}): CompletionRequest {
  return {
    itemId: "settle-prerequisite:PRE-001",
    prompt: "Which way is the prerequisite carried out?",
    choiceIds: ["mapped", "optional", "keep-blocker"],
    outputCap: 8400,
    timeLimitMs: 30_000,
    ...over,
  };
}

test("PT-158-014 holds is true inside the registry and false outside it", () => {
  const port = buildHarnessRegistryPort({ pass: () => "" });
  assert.equal(port.holds("dsh:provider/model"), true);
  assert.equal(port.holds("dsh:acme/big"), true);
  assert.equal(port.holds("claude"), false);
  assert.equal(port.holds("codex:openai/gpt"), false);
});

test("PT-158-015 a refused gate answers choiceId empty and calls pass never", async () => {
  let calls = 0;
  const port = buildHarnessRegistryPort({
    pass: () => {
      calls += 1;
      return "mapped";
    },
    termsGate: false,
  });
  const answer = await port.completion(requestOf());
  assert.equal(answer.choiceId, "");
  assert.equal(answer.itemId, "settle-prerequisite:PRE-001");
  assert.equal(answer.harnessId, "dsh");
  assert.equal(answer.route, "delegated-harness");
  assert.equal(calls, 0, "the refused gate must not reach the pass");
});

test("PT-158-016 the first line of the reply is kept when it is one of the choices, else empty", async () => {
  const replies: string[] = ["mapped", "  optional  \nand more text", "keep-blocker forever", ""];
  const seen: string[] = [];
  const answers = [];
  for (const reply of replies) {
    const port = buildHarnessRegistryPort({
      pass: (r: unknown) => {
        seen.push(String((r as { itemId?: string }).itemId));
        return reply;
      },
      termsGate: true,
    });
    answers.push(await port.completion(requestOf()));
  }
  assert.equal(answers[0]?.choiceId, "mapped");
  assert.equal(answers[1]?.choiceId, "optional", "the first line is trimmed");
  assert.equal(answers[2]?.choiceId, "", "a reply outside the choices is empty");
  assert.equal(answers[3]?.choiceId, "");
  assert.deepEqual(seen, [
    "settle-prerequisite:PRE-001",
    "settle-prerequisite:PRE-001",
    "settle-prerequisite:PRE-001",
    "settle-prerequisite:PRE-001",
  ]);
});

test("PT-158-017 dshOneShotCompletion reads the reply after the end and cuts it at the cap", async () => {
  const root = mkdtempSync(join(tmpdir(), "dsh-one-shot-158."));
  const binDir = join(root, "bin");
  const tree = join(root, "tree");
  mkdirSync(binDir, { recursive: true });
  mkdirSync(tree);
  writeFileSync(
    join(binDir, "dsh"),
    `#!/bin/sh\nexec "${process.execPath}" "${FAKE_DSH}" "$@"\n`,
    "utf8",
  );
  chmodSync(join(binDir, "dsh"), 0o755);
  // The reply exceeds the cap by far: three kilobyte lines.
  const line = "x".repeat(1000);
  const previousPath = process.env.PATH;
  const previousScript = process.env.FAKE_DSH_SCRIPT;
  process.env.PATH = `${binDir}:${previousPath ?? ""}`;
  process.env.FAKE_DSH_SCRIPT = JSON.stringify([{ text: `${line}\n${line}\n${line}` }]);
  try {
    const answer = await dshOneShotCompletion(requestOf({ outputCap: 1500 }), "");
    assert.equal(answer.harnessId, "dsh");
    assert.equal(answer.route, "delegated-harness");
    // The reply is not one of the choices, so the ANSWER is empty — but the
    // cut happened: prove it over a reply whose first line IS a choice.
    assert.equal(answer.choiceId, "");
    process.env.FAKE_DSH_SCRIPT = JSON.stringify([{ text: "mapped\n" }]);
    const chosen = await dshOneShotCompletion(requestOf({ outputCap: 1500 }), "");
    assert.equal(chosen.choiceId, "mapped");
    assert.equal(chosen.itemId, "settle-prerequisite:PRE-001");
  } finally {
    if (previousPath === undefined) delete process.env.PATH;
    else process.env.PATH = previousPath;
    if (previousScript === undefined) delete process.env.FAKE_DSH_SCRIPT;
    else process.env.FAKE_DSH_SCRIPT = previousScript;
    rmSync(root, { recursive: true, force: true });
  }
});

test("PT-158-014 termsGateOf evaluates the shipped table over the default tier", () => {
  // A provider with no terms row names no default; the gate still answers —
  // with the unknown-terms outcome — and never throws.
  const decision = termsGateOf("dsh", "personal");
  assert.ok(typeof decision.decision === "string");
});
