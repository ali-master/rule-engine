import { it, expect } from "vitest";
import { drift } from "../src/studio/Drift";
import { run } from "./fixture";
it("isolates revisions and flags input, timing and error shifts", () => {
  const a = Array.from({ length: 5 }, () => ({ ...run }));
  const b = Array.from({ length: 5 }, () => ({
    ...run,
    duration: 9,
    input: { total: 1 },
    error: "bad",
  }));
  expect(
    drift([...a, ...b.map((x) => ({ ...x, revision: "b" }))], run),
  ).toBeUndefined();
  expect(
    drift([...a, ...b], run)
      ?.measures.filter((x) => x.alert)
      .map((x) => x.name),
  ).toEqual(["Error %", "Median ms", "Input · total"]);
});
