/**
 * Discovery prefers the project's own virtual environment over `python3` on
 * the search path, and keeps the interpreter's path unresolved.
 *
 * Found on a host where an agent harness put its own bundled python first on
 * PATH: the gate `python3 -m pytest <workdir>` then ran an interpreter with no
 * pytest and every attempt was rejected. A venv interpreter is a symbolic link;
 * resolving it would start the base interpreter outside the environment.
 */
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";

import { discoverProject } from "../src/sources/discovery.ts";
import { discoverProject as discoverLisa } from "../src/sources/lisa-discovery.ts";

const roots: string[] = [];
after(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

function fakeExecutable(path: string): void {
  writeFileSync(path, "#!/bin/sh\nexit 0\n");
  chmodSync(path, 0o755);
}

/** A pytest project and a search path holding a decoy python3. */
function fixture(withVenv: boolean): { workdir: string; searchPath: string; decoy: string } {
  const root = mkdtempSync(join(tmpdir(), "discovery-venv-"));
  roots.push(root);
  const workdir = join(root, "project");
  mkdirSync(workdir);
  writeFileSync(join(workdir, "pyproject.toml"), "[tool.pytest.ini_options]\n");
  const bin = join(root, "bin");
  mkdirSync(bin);
  const decoy = join(bin, "python3");
  fakeExecutable(decoy);
  if (withVenv) {
    const base = join(root, "base-python");
    fakeExecutable(base);
    mkdirSync(join(workdir, ".venv", "bin"), { recursive: true });
    symlinkSync(base, join(workdir, ".venv", "bin", "python"));
  }
  return { workdir, searchPath: bin, decoy };
}

describe("discovery: the project's own python", () => {
  it("runs pytest with .venv/bin/python, unresolved, and says so", () => {
    const { workdir, searchPath } = fixture(true);
    const found = discoverProject({ workdir, searchPath });
    const test = found.commands.find((command) => command.kind === "test");
    assert.ok(test, "a test command is discovered");
    assert.equal(test.executable, join(found.workdir, ".venv", "bin", "python"));
    assert.deepEqual([...test.args], ["-m", "pytest", found.workdir]);
    assert.ok(found.assumptions.some((line) => line.includes(".venv/bin/python")));
  });

  it("falls back to python3 on the search path without a venv", () => {
    const { workdir, searchPath, decoy } = fixture(false);
    const found = discoverProject({ workdir, searchPath });
    const test = found.commands.find((command) => command.kind === "test");
    assert.ok(test);
    assert.equal(test.executable, decoy);
    assert.ok(!found.assumptions.some((line) => line.includes("own interpreter")));
  });

  it("the lisa discovery makes the same choice", () => {
    const { workdir, searchPath } = fixture(true);
    const found = discoverLisa(workdir, { PATH: searchPath });
    const test = found.commands.find((command) => command.kind === "test");
    assert.ok(test);
    assert.ok(test.executable.endsWith(join(".venv", "bin", "python")));
  });
});
