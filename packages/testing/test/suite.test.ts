import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
import { runSuite } from "../src";

const rule = {
  conditions: {
    and: [{ field: "x", operator: Operators.Equals, value: 1 }],
    result: { value: { a: 1, b: 0 }, message: "ok" },
  },
  default: { value: false },
};
const example = {
  name: "fallback",
  input: { x: 0 },
  expected: { value: false, isPassed: false },
};
it("checks flags, structured values and optional messages independently", async () => {
  const match = {
    name: "hit",
    input: { x: 1 },
    expected: { isPassed: true, value: { b: 0, a: 1 } },
  };
  const suite = await runSuite(rule, [
    example,
    match,
    { ...match, expected: { ...match.expected, message: "wrong" } },
    { ...example, expected: { value: false, isPassed: true } },
  ]);
  expect(suite.passed).toBe(false);
  expect(suite.results.map((r) => r.passed)).toEqual([
    true,
    true,
    false,
    false,
  ]);
});
it("reports each error and rejects an empty suite", async () => {
  await expect(runSuite(rule, [])).rejects.toThrow();
  expect(
    (await runSuite({ conditions: {} }, [example, example])).results,
  ).toMatchObject([
    { passed: false, error: { isValid: false } },
    { passed: false },
  ]);
  expect((await runSuite(rule, [example])).passed).toBe(true);
});
