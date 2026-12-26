import { rules } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
import { Linter } from "eslint";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("reports invalid inline JSON rules through ESLint", () => {
  const lint = (body: string) =>
    new Linter().verify(body, {
      plugins: { policy: { rules } },
      rules: { "policy/valid-rule": "error" },
    });
  expect(lint("defineRule({})")[0].ruleId).toBe("policy/valid-rule");
  expect(lint(`defineRule(${JSON.stringify(rule)})`)).toEqual([]);
  expect(lint("defineRule(dynamic)")).toEqual([]);
});
