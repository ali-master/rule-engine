import { it, expect } from "vitest";
import { shouldPause } from "../src/reports";
it("pauses on exact paths while continuing", () => {
  const stops = new Set(["$.conditions.and[1]"]);
  expect(shouldPause("$.conditions.and[1]", true, stops)).toBe(true);
  expect(shouldPause("$.conditions.and[10]", true, stops)).toBe(false);
  expect(shouldPause("$.conditions.and[10]", false, stops)).toBe(true);
});
