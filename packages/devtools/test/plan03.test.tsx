import { it, expect } from "vitest";
import { reverse } from "../src/studio/Reverse";
import { run } from "./fixture";
it("starts from the outcome and preserves trace order", () => {
  expect(reverse(run).map((r) => r.path)).toEqual([
    "Outcome",
    "$.conditions.and[0]",
  ]);
});
