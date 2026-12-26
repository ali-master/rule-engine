import { parsePolicy } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("reads YAML and static TypeScript without executing code", () => {
  expect(
    parsePolicy(
      "x.yaml",
      `conditions:\n  and:\n    - {field: x, operator: ${
        Operators.Equals
      }, value: 1}`,
    ),
  ).toEqual(rule);
  expect(
    parsePolicy("x.ts", `export default ${JSON.stringify(rule)} as const`),
  ).toEqual(rule);
  expect(() => parsePolicy("a.ts", "export default makeRule()")).toThrow();
  expect(() => parsePolicy("a.json", "{}")).toThrow();
});
