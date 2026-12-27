import { it, expect } from "vitest";
import { run } from "./fixture";
import { health } from "../src/studio/Health";
it("excludes absent evidence and respects weights", () => {
  const s = { runs: [run], policies: [run], paused: false, active: 0 };
  expect(health(s, 3, [1, 0, 0, 0, 0]).score).toBe(0);
  expect(health(s, 6, [1, 0, 0, 0, 0]).score).toBe(100);
  expect(health(s, 6, [0, 0, 0, 0, 1]).score).toBeNull();
});
