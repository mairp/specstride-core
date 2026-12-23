/**
 * The overlay's process exit hook is one live listener per live overlay: a
 * hand removal takes it off again, so a long run (one engine call per pass,
 * attempts unbounded) does not pile up one dead `exit` listener per call
 * until Node warns `MaxListenersExceededWarning` on the runner process.
 * Seen on feature 014: 11 exit listeners after ~11 engine calls.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { buildOverlay } from "../src/overlay/index.ts";

test("a hand removal takes the overlay's exit hook off the process", () => {
  const before = process.listenerCount("exit");
  const overlay = buildOverlay({
    realHome: null,
    reference: { provider: "zai", model: "glm-5.3-flash" },
  });
  assert.equal(process.listenerCount("exit"), before + 1);
  overlay.remove();
  assert.equal(process.listenerCount("exit"), before);
  // Idempotent: a second removal adds nothing and takes nothing off.
  overlay.remove();
  assert.equal(process.listenerCount("exit"), before);
});
