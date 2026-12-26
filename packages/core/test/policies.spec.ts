import { RuleEngine, prioritize, Operators, decide, chainRules } from "@root";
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
it("selects first, best, all or payloads with consistent fallback", async () => {
  expect(await decide(rule, { x: 4 })).toMatchObject({ value: 1 });
  expect(await decide(rule, { x: 4 }, "collect")).toEqual([1, 2, 3]);
  expect(await decide(rule, { x: 3 }, "all")).toHaveLength(2);
  expect(await decide(rule, { x: 4 }, (item) => item.value)).toMatchObject({
    value: 3,
  });
  expect(
    await decide(
      { ...rule, default: { value: 42 } },
      { x: 0 },
      (item) => item.value,
    ),
  ).toMatchObject({ isPassed: false, value: 42 });
});
it("passes matched or fallback results downstream without mutating input", async () => {
  const input = { x: 2 };
  const next = {
    conditions: {
      and: [
        { field: "$.previous.value", operator: Operators.Equals, value: 1 },
      ],
    },
  };
  expect(await chainRules([rule, next], input)).toMatchObject([
    { value: 1 },
    { isPassed: true },
  ]);
  expect(
    await chainRules(
      [{ conditions: route(10), default: { value: 1 } }, next],
      input,
    ),
  ).toMatchObject([{ isPassed: false }, { isPassed: true }]);
  expect(input).toEqual({ x: 2 });
});
