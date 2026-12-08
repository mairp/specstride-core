// Quickstart step 2 (spec 155) — the bound, switch on through the user layer (config.yaml of a private HOME).
import { fixture155 } from "../tests/inertness/155/helpers.ts";
import { boundLinesOf, validatedContractOf } from "../packages/cli/test/engine/bound-155-helpers.ts";
import { launchCommand } from "../packages/cli/src/commands/launch.ts";
for (const [label, extra] of [["switch on (fixture's own 0 pin)", { "budget.lever.bound": true }],
                              ["switch on, pin at the default 1", { "budget.lever.bound": true, "budget.lever.bound.diagnosticianCalls": 1 }]]) {
  const f = fixture155("bound", { captureOutput: true, extraConfig: extra });
  try {
    await f.run();
    console.log(`## ${label}`);
    console.log("launch:"); for (const l of boundLinesOf(f.output())) console.log("  " + l);
    const lines = [];
    const contractFile = validatedContractOf(f.work, `${f.work}/specs/001-one/tasks.md`);
    const r = await launchCommand(["--mode", "dry-run"], { print: (l) => lines.push(l), workspaceRealPath: f.work, dryRunInput: { contractFile, root: f.work } });
    console.log(`dry-run (exit ${r.exit}):`); for (const l of boundLinesOf(lines.join("\n"))) console.log("  " + l);
  } finally { f.restore(); }
}
