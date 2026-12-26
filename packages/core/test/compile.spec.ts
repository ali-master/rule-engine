import { it, expect } from "vitest";
import { RuleEngine, Operators } from "@root";
const engine = RuleEngine.getInstance({
  facts: { score: (input) => input.score },
});
it("compiles once while retaining live facts, nesting and isolated outputs", async () => {
  const check = {
    field: "@fact:score",
    operator: Operators.GreaterThan,
    value: 10,
  };
  const rule = {
    conditions: [
      { and: [{ or: [check] }, check], result: { value: { tier: 1 } } },
    ],
    default: { value: { tier: 0 } },
  };
  const run = engine.compile(rule);
  for (const score of [1, 11, 10])
    expect(await run({ score })).toEqual(
      await engine.evaluate(rule, { score }),
    );
  check.value = 100;
  const result = await run({ score: 20 });
  expect(result.value.tier).toBe(1);
  result.value.tier = 42;
  expect((await run({ score: 20 })).value.tier).toBe(1);
});
it("validates before returning a runner", () => {
  expect(() => engine.compile({ conditions: {} })).toThrow();
});
