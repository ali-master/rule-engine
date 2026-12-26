import { RuleEngine, prioritize, Operators } from "@root";
import { it, expect } from "vitest";
const engine = RuleEngine.getInstance();
const route = (value: number) => ({
  and: [{ field: "x", operator: Operators.GreaterThan, value }],
  result: { value },
});
const rule = { conditions: [route(1), route(2), route(3)] };
it("sorts priorities stably without mutating routes", async () => {
  const sorted = prioritize(rule, [1, 5, 5]);
  expect((await engine.evaluate(sorted, { x: 4 })).value).toBe(2);
  expect(rule.conditions[0]?.result.value).toBe(1);
  expect(() => prioritize(rule, [1])).toThrow();
});
