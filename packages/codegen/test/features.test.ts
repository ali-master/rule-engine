import { generate } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
import ts from "typescript";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("emits parseable TypeScript without interpolating literals", () => {
  const code = generate({ ...rule, default: { value: '"; throw 1; //' } });
  expect(
    ts.transpileModule(code, { reportDiagnostics: true }).diagnostics,
  ).toEqual([]);
  expect(code).toContain("compile(rule)");
  expect(() => generate({ conditions: {} })).toThrow();
});
