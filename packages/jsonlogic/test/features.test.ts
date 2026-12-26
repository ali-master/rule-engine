import { it, expect } from "vitest";
import logic from "json-logic-js";
import { RuleEngine } from "@usex/rule-engine";
import { toJsonLogic, fromJsonLogic } from "../src";
it("preserves nested predicate results across both interpreters", async () => {
  const source = {
    and: [
      { ">=": [{ var: "user.age" }, 18] },
      { "!": [{ "===": [{ var: "banned" }, true] }] },
    ],
  };
  const rule = fromJsonLogic(source);
  for (const age of [17, 18])
    for (const banned of [true, false]) {
      const input = { user: { age }, banned };
      const expected = logic.apply(source as never, input);
      expect(
        (await RuleEngine.getInstance().evaluate(rule, input)).isPassed,
      ).toBe(expected);
      expect(logic.apply(toJsonLogic(rule) as never, input)).toBe(expected);
    }
  expect(() => fromJsonLogic({ "==": [{ var: "age" }, 18] })).toThrow();
});
