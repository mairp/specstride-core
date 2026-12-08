/**
 * A digest reader of the shape of the verification package's `failingTestIdsOf` and
 * `namedFailingTestsOf`, for the core tests of spec 155 (T048, T050). `@specstride/core`
 * may not import the verification package (package graph), so the report's functions
 * take the reader as an argument. The cli hands in the real one, and its tests
 * (`packages/cli/test/inspect/report-rows-155.test.ts`) read the recorded notices with it.
 */
import type { NoticeDigestReader } from "../../src/report/notice-rows.ts";

/** A reader of the shape of the verification package's two functions. */
export const STUB_READER: NoticeDigestReader = {
  failingTestIdsOf(notice: string) {
    const commands: { exitCode: number; flaky: readonly [number, number] | null }[] = [];
    const ids: string[] = [];
    for (const line of notice.split("\n")) {
      const heading = /^### (\S+) — exit (\S+)$/.exec(line);
      if (heading !== null) commands.push({ exitCode: Number(heading[2]), flaky: null });
      const flaky = /^flaky: \[(\d+), (\d+)\]$/.exec(line);
      if (flaky !== null && commands.length > 0)
        commands[commands.length - 1]!.flaky = [Number(flaky[1]), Number(flaky[2])];
      const marker = /^- `FAILED (\S+)`$/.exec(line);
      if (marker !== null) ids.push(marker[1]!);
    }
    return {
      digestPresent: commands.length > 0,
      failingTestIds: [...new Set(ids)].sort(),
      commands,
    };
  },
  namedFailingTestsOf(notice: string) {
    const digest = STUB_READER.failingTestIdsOf(notice);
    if (!digest.digestPresent) return { source: "none", ids: [] };
    if (digest.failingTestIds.length > 0)
      return { source: "marker-section", ids: digest.failingTestIds };
    const ids = notice
      .split("\n")
      .map((line) => /^\s*not ok \d+ - (.*)$/.exec(line)?.[1])
      .filter((id): id is string => id !== undefined);
    return { source: ids.length > 0 ? "stdout-tail" : "none", ids: [...new Set(ids)].sort() };
  },
};
