import { it, expect } from "vitest";
import { rule } from "./fixture";
import { rings } from "../src/studio/Sunburst";
it("drills from gate to child", () => {
  expect(rings(rule, "$.conditions")[0].path).toContain("and[0]");
  expect(rings(rule)[1].depth).toBe(2);
});
