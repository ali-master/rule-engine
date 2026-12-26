import { vi, it, expect } from "vitest";
import { RuleEngine, Operators } from "@root";

const score = vi.fn(async (input) => input.score);
const engine = RuleEngine.getInstance({
  enableCaching: true,
  facts: { score },
});
const check = {
  field: "@fact:score",
  operator: Operators.GreaterThan,
  value: 1,
};
const rule = { conditions: { and: [check, { ...check, value: 2 }] } };
it("loads once per visited input and never shares facts across runs", async () => {
  const input = { score: 3 };
  expect(await engine.evaluate(rule, [input, input])).toMatchObject([
    { isPassed: true },
    { isPassed: true },
  ]);
  expect(score).toHaveBeenCalledTimes(2);
  expect(
    (await engine.trace(rule, input, { includeValues: true })).steps[0]?.actual,
  ).toBe(3);
  await engine.evaluate(
    { conditions: { or: [{ ...check, field: "score" }, check] } },
    input,
  );
  expect(score).toHaveBeenCalledTimes(3);
});
it("never falls through to inherited providers or supplied data", async () => {
  const field = "@fact:constructor";
  await expect(
    engine.evaluate(
      { conditions: { and: [{ ...check, field }] } },
      { [field]: 99 },
    ),
  ).rejects.toThrow("Unknown fact");
});
