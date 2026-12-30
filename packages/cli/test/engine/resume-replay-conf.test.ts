import assert from "node:assert/strict";
import { test } from "node:test";
import { resumeReplayOf } from "../../src/engine/handlers.ts";

test("B-1502 — the replay carries the conf's feature binding, spec format, verification and commands", () => {
  const replay = resumeReplayOf(
    {
      WORKDIR: "/w",
      SPECS: "/w/specs/006-x/tasks.md",
      SPEC_FORMAT: "speckit-tasks",
      FEATURE: "006-x",
      VERIFICATION: "required",
      VERIFICATION_COMMANDS: "specs/006-x/specstride-verification-commands.json",
      TEST_PLAN: "/w/testautomation/006-x/TEST_PLAN.md",
      GENERATE_TESTS: "/w/testautomation/006-x/generated",
      PROPOSER_TIMEOUT: "3600",
    },
    {},
  );
  assert.deepEqual(replay.childArgvTail, [
    "--feature",
    "006-x",
    "--spec-format",
    "speckit-tasks",
    "--verification-commands",
    "specs/006-x/specstride-verification-commands.json",
    "--test-plan",
    "/w/testautomation/006-x/TEST_PLAN.md",
    "--generate-tests",
    "/w/testautomation/006-x/generated",
  ]);
  assert.deepEqual(replay.childEnv, {
    SPECSTRIDE_VERIFICATION: "required",
    SPECSTRIDE_PROPOSER_TIMEOUT_SEC: "3600",
  });
  assert.equal(replay.verification, "required");
});

test("B-1502 — a resume with a bare conf (no feature, no format) replays no feature flag and the recorded verification only", () => {
  const replay = resumeReplayOf({ WORKDIR: "/w" }, {});
  assert.deepEqual(replay.childArgvTail, ["--spec-format", "native"]);
  assert.deepEqual(replay.childEnv, { SPECSTRIDE_VERIFICATION: "off" });
  assert.equal(replay.feature, "");
  assert.equal(replay.verification, "off");
});

test("B-1502 — an explicit SPECSTRIDE_VERIFICATION in the resume's own environment wins over the conf", () => {
  const replay = resumeReplayOf({ VERIFICATION: "required" }, { SPECSTRIDE_VERIFICATION: "off" });
  assert.equal(replay.verification, "off");
  assert.deepEqual(replay.childEnv, { SPECSTRIDE_VERIFICATION: "off" });
});

test("B-1502 — quoted proposer timeout from the conf is stripped for the environment", () => {
  const replay = resumeReplayOf({ PROPOSER_TIMEOUT: "'7200'" }, {});
  assert.equal(replay.proposerTimeout, "7200");
  assert.deepEqual(replay.childEnv, {
    SPECSTRIDE_VERIFICATION: "off",
    SPECSTRIDE_PROPOSER_TIMEOUT_SEC: "7200",
  });
});
