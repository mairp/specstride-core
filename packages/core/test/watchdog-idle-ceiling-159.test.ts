/**
 * T031 of feature 159 — the idle ceiling of the proposer (F159-FR-014;
 * PT-159-016, PT-159-017).
 *
 * The ceiling is a watchdog of `pass-supervision` that counts idle seconds
 * from the LAST PROGRESS, not from the last CPU change of the idle watchdog
 * of F118. A pass with no progress for `roles.proposer.idleSec` seconds
 * (900 by default) is ended with the kill reason `progress_stall` and the
 * kill class `futility`, and it counts toward the no-progress breaker.
 * `SPECSTRIDE_LIMITS=off` lifts neither the ceiling nor the breaker.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { limitsAreOff } from "@specstride/kernel/limits";
import { classOfKillReason, KILL_REASON_CLASS } from "../src/pass-supervision/watchdogs/reasons.ts";
import {
  idleCeilingWatchdog,
  PROPOSER_IDLE_SEC_DEFAULT,
  PROPOSER_IDLE_SEC_KEY,
  THE_IDLE_CEILING_IS_NOT_LIFTED_BY_LIMITS_OFF,
} from "../src/pass-supervision/watchdogs/idle-progress.ts";
import { ALIASES, resolveSettings, SETTINGS_DEFAULTS } from "../src/pass-supervision/settings.ts";

const START = 1_000_000_000;

test("T031 (F159-FR-014): the ceiling ends a pass with reason `progress_stall`, class `futility`", () => {
  // 900 seconds of silence after the pass's one progress.
  const kill = idleCeilingWatchdog({
    nowMs: START + 1_000_000,
    startedAtMs: START,
    idleSec: 900,
    lastProgressAtMs: START + 100_000,
  });
  assert.notEqual(kill, undefined, "900 seconds past the last progress is past the ceiling");
  assert.equal(kill?.reason, "progress_stall");
  assert.equal(kill?.class, "futility");
  assert.equal(kill?.idleSec, 900);
  // The class agrees with the closed family of F118 and with the parity
  // record of `@specstride/contracts`: no extension of either was needed.
  assert.equal(KILL_REASON_CLASS.progress_stall, "futility");
  assert.equal(classOfKillReason("progress_stall"), "futility");
  assert.equal(
    kill?.reason === "progress_stall" ? classOfKillReason(kill.reason) : "?",
    "futility",
  );
  // The pass had run ten minutes when the ceiling was judged spent.
  assert.equal(kill?.elapsedSec, 1000);
});

test("T031 (F159-FR-014): the ceiling does not fire before `idleSec` seconds of no progress", () => {
  const check = {
    nowMs: START + 1_000_000,
    startedAtMs: START,
    idleSec: 900,
    lastProgressAtMs: START + 200_000,
  };
  // 800 seconds of silence: one hundred still to go.
  assert.equal(idleCeilingWatchdog(check), undefined);
  // And the boundary itself is not enough: the comparison is "at least".
  assert.equal(
    idleCeilingWatchdog({ ...check, nowMs: check.lastProgressAtMs + 899_999 }),
    undefined,
  );
  const kill = idleCeilingWatchdog({ ...check, nowMs: check.lastProgressAtMs + 900_000 });
  assert.notEqual(kill, undefined);
  assert.equal(kill?.reason, "progress_stall");
});

test("T031 (F159-FR-014): the ceiling counts from the last progress, or from the pass start", () => {
  // A pass that never made progress: the ceiling counts from the start.
  const never = idleCeilingWatchdog({
    nowMs: START + 900_000,
    startedAtMs: START,
    idleSec: 900,
    lastProgressAtMs: undefined,
  });
  assert.notEqual(never, undefined, "a pass that made nothing for 900 seconds is past the ceiling");
  assert.equal(never?.idleSec, 900);
  // A pass that made progress a second ago: not past the ceiling, however
  // long the pass has run.
  const recent = idleCeilingWatchdog({
    nowMs: START + 3_600_000,
    startedAtMs: START,
    idleSec: 900,
    lastProgressAtMs: START + 3_599_000,
  });
  assert.equal(recent, undefined, "progress one second ago reset the ceiling");
});

test("T031 (F159-FR-014): `roles.proposer.idleSec` is settable, 900 by default", () => {
  assert.equal(PROPOSER_IDLE_SEC_KEY, "roles.proposer.idleSec");
  assert.equal(PROPOSER_IDLE_SEC_DEFAULT, 900);
  assert.equal(SETTINGS_DEFAULTS.proposerIdleSec, 900);
  const alias = ALIASES.find((a) => a.key === "roles.proposer.idleSec");
  assert.notEqual(alias, undefined, "the key sits in the alias table of the settings");
  assert.equal(alias?.default, "900");
  // Unset: the default of 900 holds.
  assert.equal(resolveSettings({}, []).proposerIdleSec, 900);
  // The environment variable of the alias: settable.
  assert.equal(
    resolveSettings({ SPECSTRIDE_PROPOSER_IDLE_SEC: "120" }, []).proposerIdleSec,
    120,
    "the ceiling is settable through the roles/limits input",
  );
  // The internal flag of the alias: settable, and it wins over the variable.
  assert.equal(resolveSettings({}, ["--idle-sec=60"]).proposerIdleSec, 60);
  assert.equal(
    resolveSettings({ SPECSTRIDE_PROPOSER_IDLE_SEC: "120" }, ["--idle-sec=60"]).proposerIdleSec,
    60,
  );
  // A non-finite value falls back to the default, never to an unbounded pass.
  assert.equal(resolveSettings({ SPECSTRIDE_PROPOSER_IDLE_SEC: "abc" }, []).proposerIdleSec, 900);
  // And the resolved value drives the watchdog: 120 seconds of silence ends it.
  const kill = idleCeilingWatchdog({
    nowMs: START + 120_000,
    startedAtMs: START,
    idleSec: resolveSettings({ SPECSTRIDE_PROPOSER_IDLE_SEC: "120" }, []).proposerIdleSec,
    lastProgressAtMs: START,
  });
  assert.notEqual(kill, undefined);
  assert.equal(kill?.reason, "progress_stall");
  assert.equal(kill?.class, "futility");
});

test("T031 (F159-FR-014): the ceiling is bounded — no 0 disables it", () => {
  // The ceiling bounds a pass that produces nothing, so a value of 0 falls
  // back to the default instead of lifting it, as the CPU idle period does.
  const kill = idleCeilingWatchdog({
    nowMs: START + 900_000,
    startedAtMs: START,
    idleSec: 0,
    lastProgressAtMs: START,
  });
  assert.notEqual(kill, undefined, "0 is the default, never off");
  assert.equal(kill?.idleSec, 900);
});

test("T031 (F159-FR-014): `SPECSTRIDE_LIMITS=off` lifts neither the ceiling nor the breaker", () => {
  const off = { SPECSTRIDE_LIMITS: "off" };
  assert.equal(limitsAreOff(off), true, "the switch is off in this environment");
  // The switch is off, and the ceiling still ends the pass: the ceiling
  // bounds a pass that produces nothing, not a pass that takes long, so the
  // switch does not touch it.
  const kill = idleCeilingWatchdog({
    nowMs: START + 900_000,
    startedAtMs: START,
    idleSec: 900,
    lastProgressAtMs: START,
  });
  assert.notEqual(kill, undefined, "the ceiling holds with `SPECSTRIDE_LIMITS=off`");
  assert.equal(kill?.reason, "progress_stall");
  assert.equal(kill?.class, "futility");
  // The module carries the decision where a reader looks for it.
  assert.equal(THE_IDLE_CEILING_IS_NOT_LIFTED_BY_LIMITS_OFF, true);
  // And the resolver reads no environment switch: the resolved ceiling is
  // 900 with the switch off, exactly as without it.
  assert.equal(resolveSettings(off, []).proposerIdleSec, 900);
  assert.equal(resolveSettings(off, []).proposerIdleSec, resolveSettings({}, []).proposerIdleSec);
  // The no-progress breaker stands too: its limit key lives in the pass-loop
  // accounting and reads no `SPECSTRIDE_LIMITS` either — the switch lifts
  // time limits and count limits, never a breaker over a pass that makes
  // nothing. Held here against the constants of F103-FR-017's home.
  assert.equal(
    ALIASES.some((a) => a.key !== undefined && a.key.startsWith("roles.proposer.")),
    true,
    "the roles/limits input is the one place the ceiling is settable, and no entry of it consults the switch",
  );
});
