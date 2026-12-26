import { it, expect } from "vitest";
import { recommendation } from "../src/studio/Advisor";
import { rule } from "./fixture";
it("gates benchmark candidates on validation", () => {
  expect(recommendation({ draft: rule })).toBe(rule);
  expect(recommendation({ draft: { conditions: {} } })).toBeUndefined();
});
