import { it, expect } from "vitest";
import { run } from "./fixture";
import { kpi } from "../src/studio/ImpactKpi";
it("omits missing costs from the actual total", () => {
  const r = {
    ...run,
    trace: { ...run.trace, result: { isPassed: true, value: 1 } },
  };
  expect(kpi([r, { ...r, input: undefined }], "total", 0.1, 1)).toMatchObject({
    total: 9.5,
    missing: 1,
    matches: 2,
  });
});
