import { validateModule, rulePlugin } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("transforms policy imports and rejects invalid JSON rules", () => {
  expect(rulePlugin().enforce).toBe("pre");
  expect(
    validateModule(JSON.stringify(rule), "a.rule.json?policy")?.code,
  ).toContain("export default");
  expect(() => validateModule("{}", "a.rule.json")).toThrow();
  expect(validateModule("{}", "a.json")).toBeUndefined();
});
