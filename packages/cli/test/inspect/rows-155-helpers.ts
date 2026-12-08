/**
 * The helpers of the report tests of spec 155 (T054, T055, T056): a temporary copy of
 * `recorded-153-workspace/` opened as the control plane, and a call of `report` with an
 * environment set for the call only.
 */
import { cpSync, mkdirSync, mkdtempSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { controlPlaneOf } from "../../src/router/guards.ts";
import { reportHandler } from "../../src/inspect/report.ts";

const REPO = join(import.meta.dirname, "../../../..");
const FIXTURE = join(import.meta.dirname, "../fixtures/rejections/recorded-153-workspace");
export const SLUG = "153-loop-feedback-speed";
/** The environment alias of `loop.rejections.reportRows` (annex K §K.8, the derived name). */
export const SWITCH = "SPECSTRIDE_LOOP_REJECTIONS_REPORT_ROWS";

/** A temporary copy of the fixture, a workdir over this repository's tree, an empty HOME. */
export function workspace155(): { root: string; workdir: string; control: string; home: string } {
  const root = mkdtempSync(join(tmpdir(), "specstride-rows-155-"));
  const control = join(root, "control");
  const workdir = join(root, "workdir");
  const home = join(root, "home");
  cpSync(FIXTURE, control, { recursive: true });
  mkdirSync(workdir);
  mkdirSync(home);
  symlinkSync(join(REPO, "packages"), join(workdir, "packages"));
  symlinkSync(join(REPO, "tools"), join(workdir, "tools"));
  return { root, workdir, control, home };
}

/** Run `report` with the environment given for the call only, then restore it. */
export function report155(
  ws: { workdir: string; control: string; home: string },
  environment: Readonly<Record<string, string | undefined>>,
  extra: readonly string[] = [],
): { exit: number; out: string; err: string } {
  const saved = new Map<string, string | undefined>();
  const set = {
    HOME: ws.home,
    XDG_CONFIG_HOME: undefined,
    SPECSTRIDE_PROFILE: undefined,
    ...environment,
  };
  for (const [name, value] of Object.entries(set)) {
    saved.set(name, process.env[name]);
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  let out = "";
  let err = "";
  try {
    const exit = reportHandler({
      verb: "report",
      extras: ["--feature", SLUG, ...extra],
      workdir: ws.workdir,
      controlPlane: controlPlaneOf(ws.workdir, ws.control),
      io: { out: (text: string) => (out += text), err: (text: string) => (err += text) },
      mode: "default",
    });
    return { exit: exit as number, out, err };
  } finally {
    for (const [name, value] of saved) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
}
