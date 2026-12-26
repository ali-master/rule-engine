import { it, expect } from "vitest";
import { RuleEngine, Operators } from "../src";
it("tracks either operand and keeps sessions isolated", async () => {
  const engine = RuleEngine.getInstance();
  const rule = {
    conditions: {
      and: [
        { field: "x", operator: Operators.GreaterThan, value: "$.limit" },
        { field: "y", operator: Operators.Equals, value: 1 },
      ],
    },
  };
  const update = engine.incremental(rule);
  const input = { x: 3, limit: 2, y: 1 };
  expect((await update(input)).result.isPassed).toBe(true);
  expect(
    (await update({ ...input, y: 2 })).steps
      .filter((s) => s.reused)
      .map((s) => s.field),
  ).toEqual(["x"]);
  expect((await update({ ...input, limit: 4 })).result.isPassed).toBe(false);
  expect(
    (await engine.incremental(rule)(input)).steps.some((s) => s.reused),
  ).toBe(false);
});
