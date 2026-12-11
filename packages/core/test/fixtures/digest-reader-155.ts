/**
 * A digest reader of the shape of the verification package's `failingTestIdsOf` and
 * `namedFailingTestsOf`, for the core tests of spec 155 (T048, T050). `@specstride/core`
 * may not import the verification package (package graph), so the report's functions
 * take the reader as an argument. The cli hands in the real one, and its tests
 * (`packages/cli/test/inspect/report-rows-155.test.ts`) read the recorded notices with it.
 */
import type { NoticeDigestReader } from "../../src/report/notice-rows.ts";
import type { DigestReaderForReduction } from "../../src/recovery/diagnostician-input.ts";

/** A reader of the shape of the verification package's two functions. */
export const STUB_READER: NoticeDigestReader & DigestReaderForReduction = {
  failingTestIdsOf(notice: string) {
    const commands: {
      commandId: string;
      exitCode: number;
      markerLines: string[];
      flaky: readonly [number, number] | null;
    }[] = [];
    const ids: string[] = [];
    // Phase 9 (T095): the stub also reads each command's id and its marker
    // lines as listed (without the list syntax), for the diagnostician's
    // reduced input. Additive: the rows of phase 4 read the exit code and the
    // flaky pair only.
    let listed = false;
    for (const line of notice.split("\n")) {
      const heading = /^### (\S+) — exit (\S+)$/.exec(line);
      if (heading !== null) {
        commands.push({
          commandId: heading[1]!,
          exitCode: heading[2] === "None" ? -1 : Number(heading[2]),
          markerLines: [],
          flaky: null,
        });
        listed = false;
      }
      if (line === "Failing assertions / tests:") listed = true;
      else if (listed && /^- `/.test(line)) {
        const inner = /^- `(.*)`$/.exec(line)?.[1] ?? "";
        if (/^… \d+ more$/.test(inner)) listed = false;
        else commands[commands.length - 1]?.markerLines.push(inner);
      } else if (listed && line.trim() !== "") listed = false;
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
  // Phase 9 (T095): the id one marker line names, as `idOfMarkerLine` reads
  // it (`FAILED <id>`, `ERROR <id>`, `not ok <n> - <name>`; `E   ` none).
  idOfMarkerLine(line: string): string | null {
    const text = line.trim();
    for (const prefix of ["FAILED ", "ERROR "]) {
      if (!text.startsWith(prefix)) continue;
      const rest = text.slice(prefix.length);
      const cut = rest.indexOf(" - ");
      const id = (cut < 0 ? rest : rest.slice(0, cut)).trim();
      return id === "" ? null : id;
    }
    const tap = /^not ok \d+(?: - (.*?))?(?: # .*)?\s*$/.exec(text);
    if (tap !== null) return (tap[1] ?? "").trim() || null;
    return null;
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
