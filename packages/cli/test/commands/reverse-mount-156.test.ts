/**
 * Feature 156, T002 — the verb `reverse`, mounted (F156-FR-001 to F156-FR-008).
 *
 * Pinned over the REAL front door (`route`) on fixture sources, with the home
 * directory of the call redirected so that the control root the plan writes
 * is a scratch one:
 *
 *  - the router no longer refuses the verb; `--reverse` is the same entry;
 *  - `reverse plan <SRC>` writes the four files of F108-FR-014 at their
 *    logical places and prints ONE line in default output, by logical name,
 *    under the cap of F108-FR-034, and the plan JSON in compatibility output;
 *  - `reverse <SRC> --dry-run` prints one line and launches nothing;
 *  - a foreground launch prints its line FIRST and starts the engine with the
 *    entry of THIS build, the commit switch in its environment;
 *  - the refusals come before anything is written, with the fix of default
 *    output;
 *  - `reverse inventory`, `reverse guard` and `reverse lint` answer as their
 *    owner specified (feature 140, F108-FR-027).
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { route, type RouteIo } from "../../src/router/route.ts";
import {
  entryOfThisBuild,
  inProcessInventoryCall,
  parsePlanArguments,
  PLAN_USAGE,
  PlanUsageError,
  reverseCommand,
  sourceOf,
  type ProductEntry,
} from "../../src/commands/reverse.ts";
import { NOT_IN_THIS_BUILD } from "../../src/engine/handlers.ts";

type Streams = { out: string; err: string };

function ioOf(): { io: RouteIo; streams: Streams } {
  const streams: Streams = { out: "", err: "" };
  return {
    streams,
    io: {
      out: (text) => {
        streams.out += text;
      },
      err: (text) => {
        streams.err += text;
      },
    },
  };
}

/** The home of the call for the duration of one body. */
async function withHome<T>(body: (home: string) => Promise<T>): Promise<T> {
  const home = mkdtempSync(join(tmpdir(), "specstride-156-home-"));
  const before = process.env["HOME"];
  process.env["HOME"] = home;
  try {
    return await body(home);
  } finally {
    if (before === undefined) delete process.env["HOME"];
    else process.env["HOME"] = before;
    rmSync(home, { recursive: true, force: true });
  }
}

/** A source tree with two text files, in a git repository or on the file system. */
function source(git: boolean): string {
  const dir = mkdtempSync(join(tmpdir(), "specstride-156-source-"));
  mkdirSync(join(dir, "lib"));
  writeFileSync(join(dir, "README.md"), "# demo\n");
  writeFileSync(join(dir, "lib", "calc.py"), "def add(a, b):\n    return a + b\n");
  if (git) {
    for (const argv of [
      ["init", "-q"],
      ["config", "user.email", "t@t"],
      ["config", "user.name", "t"],
      ["add", "-A"],
      ["commit", "-qm", "init"],
    ]) {
      spawnSync("git", argv, { cwd: dir });
    }
  }
  return dir;
}

/** Call the REAL front door on one argument list. */
async function call(argv: readonly string[], mode: "default" | "compat" = "default") {
  const { io, streams } = ioOf();
  const code = await route(argv, { io, mode });
  return { code, ...streams };
}

/** The control root the engine of a workspace writes (`workspace-control-root.ts`). */
function controlRootOf(home: string): string {
  const workspaces = join(home, ".specstride", "workspaces");
  assert.ok(existsSync(workspaces), "the plan wrote under the control root");
  const id = readdirSync(workspaces);
  assert.equal(id.length, 1, "one workspace under the scratch home");
  return join(workspaces, id[0] as string);
}

/** The slug of a source: its base name, slugified. */
function slugOf(src: string): string {
  return (
    src
      .split("/")
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") ?? ""
  );
}

test("F156-FR-001 — the verb is mounted: the truthful refusal names no verb any more", () => {
  assert.equal(Object.keys(NOT_IN_THIS_BUILD).length, 0);
});

test("F156-FR-001 — `reverse --help` prints the wrapper's help and exits 0; `--reverse` is the same entry", async () => {
  const first = await call(["reverse", "--help"]);
  assert.equal(first.code, 0, first.err);
  assert.match(first.out, /^usage: specstride reverse <SRC>/);
  assert.equal(first.err, "");
  const second = await call(["--reverse", "--help"]);
  assert.equal(second.code, 0, second.err);
  assert.equal(second.out, first.out);
});

test("F156-FR-004 — the entry of this build is its own bin/specstride, absolute and executable", () => {
  const entry = entryOfThisBuild();
  assert.ok(entry.executable.endsWith("/bin/specstride"), entry.executable);
  assert.ok(entry.executable.startsWith("/"), "absolute");
  assert.deepEqual(entry.prefixArgs, []);
  assert.equal(spawnSync(entry.executable, ["--protocol"]).status, 0);
});

test("F108-FR-004 — a flag the run sets itself is refused before anything is written, with its fix", async () => {
  await withHome(async (home) => {
    const src = source(false);
    try {
      const refused = await call(["reverse", src, "--specs", "x"]);
      assert.equal(refused.code, 3);
      assert.match(refused.err, /--specs is set by the reverse run itself; it cannot be passed/);
      assert.match(
        refused.out,
        /^reverse: .*is set by the reverse run itself.* — fix: drop the flag/,
      );
      assert.ok(!existsSync(join(src, ".specstride")), "nothing was written into the source");
      assert.ok(
        !existsSync(join(home, ".specstride")),
        "nothing was written into the control root",
      );
    } finally {
      rmSync(src, { recursive: true, force: true });
    }
  });
});

test("F108-FR-004 — the missing source is a usage error (exit 2); a refused mode exits 3", async () => {
  const usage = await call(["reverse"]);
  assert.equal(usage.code, 2);
  assert.match(usage.err, /^usage: specstride reverse <SRC>/);
  assert.equal(usage.out, "");
  const mode = await call(["reverse", "/tmp", "--mode", "black-box"]);
  assert.equal(mode.code, 3);
  assert.match(mode.err, /Black-box reverse engineering requires an explicit permission/);
});

test("F108-FR-012 — `reverse plan <SRC>`: usage errors exit 2 with the usage line", async () => {
  const none = await call(["reverse", "plan"]);
  assert.equal(none.code, 2);
  assert.equal(
    none.err,
    `${PLAN_USAGE}\nspecstride reverse plan: error: the following arguments are required: src\n`,
  );
  const unknown = await call(["reverse", "plan", "/tmp", "--dry-run"]);
  assert.equal(unknown.code, 2);
  assert.match(unknown.err, /unrecognized arguments: --dry-run/);
});

test("F156-FR-002 — the argument reader of `reverse plan`", () => {
  assert.deepEqual(
    parsePlanArguments(["src", "--name", "a", "--out", "b", "--tasks", "open", "--comment", "c"]),
    {
      src: "src",
      name: "a",
      out: "b",
      tasks: "open",
      comment: "c",
    },
  );
  assert.throws(() => parsePlanArguments(["--name"]), PlanUsageError);
  assert.throws(() => parsePlanArguments(["a", "b"]), /unrecognized arguments: b/);
  assert.throws(() => parsePlanArguments(["a", "--nope"]), /unrecognized arguments: --nope/);
});

test("F156-FR-003 — a source is found for the roots without being judged", () => {
  assert.equal(sourceOf(["plan", "./plan"]), "./plan");
  assert.equal(sourceOf(["--comment", "lint", "lint"]), "lint");
  assert.equal(sourceOf(["guard", "src", "--baseline", "inv.json", "--out", "o"]), "src");
  assert.equal(sourceOf(["--lint", "dir", "--src", "src", "--upto", "1"]), "src");
  assert.equal(sourceOf(["--dry-run"]), undefined);
});

test("F108-FR-014, F108-FR-034 — `reverse plan` writes the four files and prints one line in default output", async () => {
  await withHome(async (home) => {
    const src = source(false);
    try {
      const planned = await call(["reverse", "plan", src, "--name", "demo"]);
      assert.equal(planned.code, 0, planned.err);
      assert.equal(planned.err, "");
      const lines = planned.out.split("\n").filter((line) => line !== "");
      assert.equal(lines.length, 1, planned.out);
      assert.equal(
        lines[0],
        "reverse: planned reverse-demo: 5 phase(s), tasks done; wrote reverse:demo:inventory, " +
          "reverse:demo:inventory-summary, reverse:demo:driver, reverse:demo:verification-commands",
      );
      assert.ok(Buffer.byteLength(planned.out, "utf8") <= 1_120, "under the cap");
      assert.ok(!planned.out.includes("/"), "no physical path in default output");
      const control = controlRootOf(home);
      for (const file of [
        join(control, "reverse", "demo", "inventory.json"),
        join(control, "reverse", "demo", "verification-commands.json"),
        join(src, ".specstride", "reverse", "demo", "INVENTORY.md"),
        join(src, ".specstride", "reverse", "demo", "DRIVER.md"),
      ]) {
        assert.ok(existsSync(file), `written: ${file}`);
      }
      assert.ok(!existsSync(join(src, "specs")), "the output directory is never created");
      const document = JSON.parse(
        readFileSync(join(control, "reverse", "demo", "verification-commands.json"), "utf8"),
      ) as { commands: { id: string; executable: string; cwd: string; args: string[] }[] };
      assert.equal(document.commands.length, 10, "lint-N and guard-N for each of the 5 phases");
      // F156-FR-004 — every command re-enters THIS build, never a name on the search path.
      for (const command of document.commands) {
        assert.equal(command.executable, entryOfThisBuild().executable);
        assert.equal(command.cwd, src);
      }
      assert.deepEqual(document.commands[0]?.args.slice(0, 2), ["reverse", "lint"]);
    } finally {
      rmSync(src, { recursive: true, force: true });
    }
  });
});

test("F108-FR-015 — `reverse plan` prints the plan JSON in compatibility output", async () => {
  await withHome(async () => {
    const src = source(false);
    try {
      const planned = await call(["reverse", "plan", src], "compat");
      assert.equal(planned.code, 0, planned.err);
      const plan = JSON.parse(planned.out) as Record<string, unknown>;
      for (const key of [
        "src",
        "slug",
        "feature",
        "out",
        "state_dir",
        "run_state",
        "inventory",
        "inventory_md",
        "driver",
        "verification_commands",
        "test_plan",
        "generate_tests",
        "analysis",
        "tasks_mode",
        "oversize",
        "phases",
        "summary",
      ]) {
        assert.ok(key in plan, `the plan names ${key}`);
      }
      const slug = slugOf(src);
      assert.equal(plan["src"], src);
      assert.equal(plan["slug"], slug);
      assert.equal(plan["feature"], `reverse-${slug}`);
      assert.equal((plan["phases"] as unknown[]).length, 5);
      assert.equal(plan["tasks_mode"], "done");
      // One JSON object, indented by one space, with a final line end.
      assert.equal(planned.out, `${JSON.stringify(plan, null, 1)}\n`);
    } finally {
      rmSync(src, { recursive: true, force: true });
    }
  });
});

test("F108-FR-010, F108-FR-011 — a comment may select the tasks mode; the flag wins", async () => {
  await withHome(async () => {
    const src = source(false);
    try {
      const byComment = await call(
        ["reverse", "plan", src, "--comment", "please, tasks open"],
        "compat",
      );
      assert.equal(byComment.code, 0, byComment.err);
      assert.equal((JSON.parse(byComment.out) as { tasks_mode: string }).tasks_mode, "open");
      const byFlag = await call(
        [
          "reverse",
          "plan",
          src,
          "--name",
          "flag-wins",
          "--comment",
          "tasks open",
          "--tasks",
          "done",
        ],
        "compat",
      );
      assert.equal(byFlag.code, 0, byFlag.err);
      assert.equal((JSON.parse(byFlag.out) as { tasks_mode: string }).tasks_mode, "done");
    } finally {
      rmSync(src, { recursive: true, force: true });
    }
  });
});

test("F108-FR-013 — a source that is not a directory is refused (exit 3) with its fix", async () => {
  await withHome(async () => {
    const refused = await call(["reverse", "plan", join(tmpdir(), "no-such-source-156")]);
    assert.equal(refused.code, 3);
    assert.match(refused.err, /^reverse: source is not a directory: /);
    assert.match(refused.out, / — fix: name an existing directory as the source\n$/);
  });
});

test("F108-FR-005, F108-FR-034 — `reverse <SRC> --dry-run` prints one line and launches nothing", async () => {
  await withHome(async () => {
    const src = source(false);
    try {
      const dry = await call(["reverse", src, "--dry-run"]);
      assert.equal(dry.code, 0, dry.err);
      const slug = slugOf(src);
      assert.equal(
        dry.out,
        `reverse: dry run of reverse-${slug}: 5 phase(s) of reverse:${slug}:driver; nothing launched\n`,
      );
      assert.equal(dry.err, "");
      const block = await call(["reverse", src, "--dry-run"], "compat");
      assert.equal(block.code, 0, block.err);
      assert.match(block.out, /^specstride reverse — dry run \(no LLM call, nothing launched\)\n/);
      assert.match(
        block.out,
        /\nphases:\n1\. Constitution and specification {2}\(lint --upto 1\)\n/,
      );
    } finally {
      rmSync(src, { recursive: true, force: true });
    }
  });
});

test("F156-FR-006 — a foreground launch prints its line first, then starts the engine with the entry of this build", async () => {
  await withHome(async () => {
    const src = source(false);
    const scratch = mkdtempSync(join(tmpdir(), "specstride-156-entry-"));
    const record = join(scratch, "record.json");
    // The entry the launch re-enters: a stand-in for the engine that records
    // its arguments, its working directory and its environment, and exits 7.
    const standIn = join(scratch, "specstride");
    writeFileSync(
      standIn,
      [
        "#!/usr/bin/env node",
        "require('node:fs').writeFileSync(",
        `  ${JSON.stringify(record)},`,
        "  JSON.stringify({ argv: process.argv.slice(2), cwd: process.cwd(), commits: process.env.SPECSTRIDE_GIT_COMMITS }),",
        ");",
        "process.exit(7);",
        "",
      ].join("\n"),
    );
    chmodSync(standIn, 0o755);
    try {
      const { io, streams } = ioOf();
      const entry: ProductEntry = { executable: standIn, prefixArgs: [] };
      const code = await reverseCommand([src], {
        io,
        workdir: src,
        entry,
        run: await inProcessInventoryCall(),
      });
      // The wrapper exits with the engine's code (F108-FR-009).
      assert.equal(code, 7);
      const slug = slugOf(src);
      assert.equal(
        streams.out,
        `reverse: launched reverse-${slug} in the foreground: 5 phase(s) of reverse:${slug}:driver\n`,
      );
      assert.equal(streams.err, "");
      const seen = JSON.parse(readFileSync(record, "utf8")) as {
        argv: string[];
        cwd: string;
        commits: string | undefined;
      };
      assert.equal(seen.cwd, src);
      assert.equal(
        seen.commits,
        "off",
        "F108-FR-008 — the commit switch, whatever the configuration says",
      );
      const at = (flag: string): string => {
        const index = seen.argv.indexOf(flag);
        assert.ok(index >= 0, `the engine start carries ${flag}`);
        return seen.argv[index + 1] as string;
      };
      assert.equal(at("--workdir"), src);
      assert.equal(at("--spec-format"), "native");
      assert.equal(at("--feature"), `reverse-${slug}`);
      assert.ok(existsSync(at("--specs")), "the driver spec was written before the launch");
      assert.ok(existsSync(at("--verification-commands")));
      assert.equal(at("--set"), "loop.gitCommits=off");
    } finally {
      rmSync(src, { recursive: true, force: true });
      rmSync(scratch, { recursive: true, force: true });
    }
  });
});

test("F140-FR-015 — `reverse inventory` builds the inventory and prints the absolute path", async () => {
  await withHome(async () => {
    const src = source(true);
    try {
      const out = join(tmpdir(), `inventory-${process.pid}.json`);
      const md = join(tmpdir(), `inventory-${process.pid}.md`);
      const taken = await call(["reverse", "inventory", src, "--out", out, "--md", md]);
      assert.equal(taken.code, 0, taken.err);
      assert.equal(taken.out, `${out}\n`);
      assert.ok(existsSync(out));
      assert.ok(existsSync(md));
      rmSync(out);
      rmSync(md);
      const usage = await call(["reverse", "inventory", src]);
      assert.equal(usage.code, 2);
      assert.match(usage.err, /^usage: specstride reverse inventory <src> --out PATH/);
      const invalid = await call(["reverse", "inventory", join(src, "nope"), "--out", out]);
      assert.equal(invalid.code, 3);
      assert.match(invalid.err, /^reverse-inventory: source is not a directory: /);
    } finally {
      rmSync(src, { recursive: true, force: true });
    }
  });
});

test("F108-FR-027, F108-FR-031 — `reverse guard` passes on an untouched source and fails on a changed one", async () => {
  await withHome(async (home) => {
    const src = source(true);
    try {
      await call(["reverse", "plan", src]);
      const slug = slugOf(src);
      const control = controlRootOf(home);
      const baseline = join(control, "reverse", slug, "inventory.json");
      const out = join(src, "specs", "001-as-is-demo");
      const ok = await call(["reverse", "guard", src, "--baseline", baseline, "--out", out]);
      assert.equal(ok.code, 0, ok.err);
      assert.equal(
        ok.out,
        `reverse: guard ok: the source is untouched outside reverse:${slug}:output and the workspace part\n`,
      );
      const okCompat = await call(
        ["reverse", "guard", src, "--baseline", baseline, "--out", out],
        "compat",
      );
      assert.equal(okCompat.code, 0, okCompat.err);
      assert.equal(
        okCompat.out,
        "guard: ok — source untouched outside the output and state dirs\n",
      );
      writeFileSync(join(src, "lib", "calc.py"), "def add(a, b):\n    return a - b\n");
      const failed = await call(["reverse", "guard", src, "--baseline", baseline, "--out", out]);
      assert.equal(failed.code, 3);
      assert.match(
        failed.out,
        /^reverse: changed: lib\/calc\.py — fix: restore the path to its baseline content/,
      );
      // The entry is the status line git printed, as the library reports it.
      assert.match(failed.out, /git status: {2}M lib\/calc\.py — fix: commit or revert the entry/);
      assert.ok(Buffer.byteLength(failed.out, "utf8") <= 2_240, "under the failure cap");
      const missing = await call(["reverse", "guard", src, "--out", out]);
      assert.equal(missing.code, 2);
      assert.match(missing.err, /--baseline is required/);
    } finally {
      rmSync(src, { recursive: true, force: true });
    }
  });
});

test("F140-FR-001, F140-FR-003 — `reverse lint` answers with its findings, and lint mode starts no run", async () => {
  await withHome(async () => {
    const src = source(false);
    try {
      const empty = join(src, "empty-feature");
      mkdirSync(empty);
      const linted = await call(["reverse", "lint", empty, "--upto", "1"]);
      assert.equal(linted.code, 3, linted.err);
      assert.equal(linted.err, "");
      assert.match(linted.out, /error\(s\), \d+ warning\(s\)\n$/);
      const usage = await call(["reverse", "lint"]);
      assert.equal(usage.code, 2);
      assert.match(usage.err, /^usage: specstride reverse lint <feature-dir>/);
      // Lint mode (`--lint`): the lint runs, no plan is made and nothing starts.
      const mode = await call(["reverse", "--lint", empty, "--upto", "1", "--json"]);
      assert.equal(mode.code, 3, mode.err);
      assert.equal(mode.err, "");
      const report = JSON.parse(mode.out) as { errors: unknown[]; warnings: unknown[] };
      assert.ok(report.errors.length > 0);
      assert.ok(!existsSync(join(src, ".specstride")), "lint mode planned nothing");
    } finally {
      rmSync(src, { recursive: true, force: true });
    }
  });
});
