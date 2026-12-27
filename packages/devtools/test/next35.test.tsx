import { it, expect } from "vitest";
import { run, rule } from "./fixture";
import { preview } from "../src/studio/Reorder";
it("benchmarks comparable cases and rejects provider reordering", async () => {
  expect((await preview(rule, [run])).cases).toBe(1);
  const r = structuredClone(rule);
  r.conditions.and[0].field = "@fact:x";
  await expect(preview(r, [run])).rejects.toThrow();
});
