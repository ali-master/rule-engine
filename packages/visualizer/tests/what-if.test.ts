import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
import { simulateInput } from "../src/WhatIf";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("changes decision paths without editing the rule", async () => {
  const original = structuredClone(rule);
  expect((await simulateInput(rule, '{"x":0}')).steps.at(-1)?.kind).toBe(
    "default",
  );
  expect((await simulateInput(rule, '{"x":1}')).result.isPassed).toBe(true);
  expect(rule).toEqual(original);
});
it.each(["null", "[]", "{", "true"])(
  "rejects incomplete or non-object input %s",
  async (text) => {
    await expect(simulateInput(rule, text)).rejects.toThrow();
  },
);
