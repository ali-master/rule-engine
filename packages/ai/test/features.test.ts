import { mine, anomalies } from "../src";
import { it, expect } from "vitest";
import { RuleEngine } from "@usex/rule-engine";

const samples = [1, 2, 3, 4].map((x) => ({ input: { x }, passed: x > 2 }));
it("learns an executable decision boundary and rejects constant data", async () => {
  const run = RuleEngine.getInstance().compile(mine(samples));
  for (const row of samples)
    expect((await run(row.input)).isPassed).toBe(row.passed);
  expect(() => mine(samples.slice(0, 2))).toThrow();
});
it("flags rare and unseen outcomes", () => {
  expect(
    anomalies(["a", "a", "b"], ["a", "b", "c"], 0.4).map((r) => r.index),
  ).toEqual([1, 2]);
  expect(() => anomalies([], [])).toThrow();
});
