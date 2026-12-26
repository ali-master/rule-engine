import { it, expect } from "vitest";
import { RuleEngine, Operators } from "@root";
import type { RuleType } from "@root";

const rule: RuleType = {
  conditions: [90, 60].map((threshold) => ({
    and: [
      { field: "$.score", operator: Operators.GreaterThan, value: threshold },
    ],
    result: { value: threshold },
  })),
  default: { value: 0 },
};

it("keeps the first passing route and distinguishes fallback from a match", async () => {
  const engine = RuleEngine.getInstance();
  const inputs = [{ score: 91 }, { score: 90 }, { score: 60 }];
  const batch = await engine.evaluate(rule, inputs);
  expect(batch).toMatchObject([
    { isPassed: true, value: 90 },
    { isPassed: true, value: 60 },
    { isPassed: false, value: 0 },
  ]);
  expect(batch).toEqual(
    await Promise.all(inputs.map((input) => engine.evaluate(rule, input))),
  );
});

it("rejects malformed conditions before execution", async () => {
  await expect(
    RuleEngine.getInstance().evaluate({ conditions: {} }, {}),
  ).rejects.toMatchObject({ isValid: false });
});
