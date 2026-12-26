import { it, expect } from "vitest";
import { review } from "../src/studio/Review";
import { rule } from "./fixture";
it("names the changed boundary", () => {
  const b = structuredClone(rule);
  b.conditions.and[0].value = 95;
  expect(review(rule, b).question).toContain("100 → 95");
});
