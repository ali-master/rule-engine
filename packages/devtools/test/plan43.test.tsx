import { it, expect } from "vitest";
import { failures } from "../src/studio/Causes";
import { run } from "./fixture";
it("excludes passing calls and actual values", () => {
  const rows = failures([
    run,
    { ...run, trace: { steps: [], result: { isPassed: true, value: 1 } } },
  ]);
  expect(rows).toHaveLength(1);
  expect(JSON.stringify(rows)).not.toContain("85");
});
