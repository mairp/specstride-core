/**
 * The wiring of `specstride state export | import | adopt` (F122-FR-033 to
 * F122-FR-035) through the composition root: the verb is routed, the mounted
 * handler reaches the runtime's implementations by relative path, and the
 * lines are the ones of `specs/122-detached-runtime/contracts/
 * cli-state-commands.md`. Every assertion reads the DISK.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  makeScratchWorld,
  plantFeatureState,
} from "../../../runtime/test/helpers/feature-state.ts";
import { stateHandler } from "../../../cli/src/engine/handlers.ts";
import type { RoutedCall } from "../../../src/router/route.ts";

const lines: string[] = [];

function callOf(extras: readonly string[], workdir: string, stateDir: string): RoutedCall {
  lines.length = 0;
  return {
    verb: "state",
    extras,
    workdir,
    controlPlane: { workdir, stateDir, label: stateDir },
    io: {
      out: (line) => void lines.push(line),
      err: (line) => void lines.push(line),
    },
  };
}

test("the handler exports a feature through the runtime and prints the state line", async () => {
  const world = makeScratchWorld("state-verb-export");
  const tree = world.tree("export");
  const planted = plantFeatureState({ plane: world.plane(tree) });
  const out = join(world.outside, "001.ssa");

  const call = callOf(
    ["export", "--feature", planted.slug, "--out", out, "--json"],
    tree,
    planted.place.controlRoot,
  );
  const exit = await stateHandler(call);

  assert.equal(exit, 0, `lines: ${lines.join("\n")}`);
  assert.ok(existsSync(out), "the archive exists");
  const bytes = readFileSync(out);
  assert.throws(() => JSON.parse(bytes.toString("utf8")), "the archive is not plain JSON");
  assert.ok(
    lines.some((l) => l.startsWith(`[SPECSTRIDE-STATE] action=export feature=${planted.slug}`)),
    lines.join("\n"),
  );
  rmSync(out, { force: true });
  rmSync(tree, { recursive: true, force: true });
});

test("the handler adopts the control plane of a moved tree", async () => {
  const world = makeScratchWorld("state-verb-adopt");
  const from = world.tree("from");
  const planted = plantFeatureState({ plane: world.plane(from) });
  const to = world.goneTree("moved");
  const target = world.plane(to);

  // `adopt` derives the OLD identity from the path text and REFUSES a working
  // tree that still exists at the old path (F122-FR-035): the tree has MOVED,
  // so the old directory is removed before the adopt. The PLACE is the new
  // tree's plane; `--from` names the old control plane.
  rmSync(from, { recursive: true, force: true });
  const call = callOf(["adopt", "--feature", planted.slug, "--from", from], to, target.controlRoot);
  const exit = await stateHandler(call);

  assert.equal(exit, 0, `lines: ${lines.join("\n")}`);
  assert.ok(
    lines.some((l) => l.startsWith("[SPECSTRIDE-STATE] action=adopt")),
    lines.join("\n"),
  );
});

test("a usage refusal prints [SPECSTRIDE-REFUSE] and exits 3", async () => {
  const tree = mkdtempSync(join(tmpdir(), "state-verb-usage-"));
  const call = callOf(["bogus", "--feature", "f"], tree, tree);
  const exit = await stateHandler(call);
  assert.equal(exit, 3);
  assert.ok(
    lines.some((l) => l.startsWith("[SPECSTRIDE-REFUSE]")),
    lines.join("\n"),
  );
  rmSync(tree, { recursive: true, force: true });
});

test("an adopt of a gone old path refuses exit 1 (no control plane)", async () => {
  const world = makeScratchWorld("state-verb-adopt-gone");
  const gone = world.goneTree("gone-old");
  const call = callOf(["adopt", "--feature", "f", "--from", gone], world.outside, world.outside);
  const exit = await stateHandler(call);
  assert.equal(exit, 1, `lines: ${lines.join("\n")}`);
  assert.ok(
    lines.some((l) => l.startsWith("[SPECSTRIDE-REFUSE]")),
    lines.join("\n"),
  );
});
