import { it, expect } from "vitest";
import { dataset, batch } from "../src/studio/Batch";
import { rule } from "./fixture";
it("handles typed CSV and JSON", async () => {
  expect(await batch(rule, 'total,name\n101,"A,B"\n80,C')).toMatchObject({
    matches: 1,
    fallbacks: 1,
  });
  expect(dataset('[{"x":true}]')[0].x).toBe(true);
  expect(() => dataset("[]")).toThrow();
});
