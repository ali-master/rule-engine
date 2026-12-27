import { it, expect } from "vitest";
import { run } from "./fixture";
import { lru } from "../src/studio/CacheLab";
it("classifies capacity misses", () => {
  const rows = [run, { ...run, input: { total: 0 } }, run];
  expect(lru(rows, 1).evicted).toBe(1);
  expect(lru(rows, 2).hits).toBe(1);
});
