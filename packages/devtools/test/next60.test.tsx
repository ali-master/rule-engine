import { it, expect } from "vitest";
import { lesson } from "../src/studio/Guide";
it("runs a real threshold exercise", async () => {
  expect((await lesson(75)).result.isPassed).toBe(false);
  expect((await lesson(100)).result.isPassed).toBe(true);
});
