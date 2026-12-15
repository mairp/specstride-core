/**
 * Feature 158, phase 2, T013 — the registry entry of the adapter.
 *
 * PT-158-014 (registry scope) — the entry `dshRegistryEntry()` builds resolves
 * the reference `dsh:provider/model` through the registry: the OPTIONAL
 * qualifier of the served roles accepts the `provider/model` form, so the
 * registry the composed verb consults holds the adapter's harness.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { createRegistry, resolveReference } from "@specstride/harness";
import { dshRegistryEntry } from "../src/index.ts";

test("PT-158-014 the adapter entry resolves dsh:provider/model", () => {
  const registry = createRegistry({ sources: [() => [dshRegistryEntry()]] });
  const resolved = resolveReference(registry, "dsh:provider/model");
  assert.equal(resolved.ok, true, JSON.stringify(resolved));
});

test("PT-158-014 the entry declares origin adapter, stream text, no overlay", () => {
  const entry = dshRegistryEntry();
  assert.equal(entry.id, "dsh");
  assert.equal(entry.origin, "adapter");
  assert.equal(entry.roles.proposer?.served, true);
  assert.equal(entry.roles.critic?.served, true);
  assert.equal(entry.roles.proposer?.form, "optional");
  assert.equal(entry.roles.proposer?.label, "provider/model");
  assert.equal(entry.stream, "text");
  assert.equal(entry.overlay, null);
});
