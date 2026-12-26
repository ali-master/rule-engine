import { it, expect } from "vitest";
import { complexity } from "../src/studio/Complexity";
import { rule } from "./fixture";
it("penalizes deeper gates", () => {
  expect(complexity(rule).cost).toBe(3);
  expect(complexity({ conditions: { or: [rule.conditions] } }).cost).toBe(6);
});
