import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
import {
  simulateDataset,
  shadow,
  runSuite,
  regression,
  mutationTest,
  lintRule,
  impact,
  generateCases,
  coverage,
  boundaryInputs,
} from "../src";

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
it("generates reproducible literal samples and rejects unsafe keys", async () => {
  const cases = await generateCases(rule);
  expect(cases.map((item) => item.expected.isPassed)).toEqual([true, false]);
  expect((await runSuite(rule, cases)).passed).toBe(true);
  await expect(
    generateCases({
      conditions: {
        and: [
          { field: "$.constructor.x", operator: Operators.Equals, value: 1 },
        ],
      },
    }),
  ).rejects.toThrow();
});
it("samples both sides of numeric thresholds", () => {
  expect(boundaryInputs(rule, {}, 0.5).map((x) => x.input.x)).toEqual([
    0.5, 1, 1.5,
  ]);
  expect(() => boundaryInputs(rule, {}, 0)).toThrow();
});
it("reports covered truth branches for each group and check", async () => {
  const suite = await runSuite(rule, await generateCases(rule));
  expect(coverage(rule, suite.results)).toMatchObject({
    observed: 4,
    possible: 4,
  });
  expect(coverage(rule, []).observed).toBe(0);
});
it("catches newly introduced messages as well as payload changes", async () => {
  const newer = { ...rule, default: { value: false, message: "denied" } };
  expect((await regression(rule, newer, [{ x: 0 }])).passed).toBe(false);
  expect((await regression(rule, rule, [{ x: 1 }])).passed).toBe(true);
});
it("separates changed decisions from candidate errors", async () => {
  const rows = [{ x: 0 }, { x: 1 }];
  const report = await impact(
    rule,
    { ...rule, default: { value: true } },
    rows,
  );
  expect(report.changes.map((row) => row.name)).toEqual(["0"]);
  expect((await impact(rule, { conditions: {} }, rows)).errors).toHaveLength(2);
});
it("isolates candidate failure from the live response", async () => {
  const { live, comparison } = await shadow(rule, { conditions: {} }, { x: 1 });
  expect(live.isPassed).toBe(true);
  expect(await comparison).toHaveProperty("error");
  expect(await (await shadow(rule, rule, { x: 1 })).comparison).toMatchObject({
    changed: false,
  });
});
it("reports duplicate siblings without mutating the policy", () => {
  const check = rule.conditions.and[0];
  expect(lintRule({ conditions: { and: [check, check] } }).duplicates).toEqual([
    "$.conditions.and[1]",
  ]);
  expect(lintRule({ conditions: {} }).validation.isValid).toBe(false);
});
it("reads quoted CSV cells without guessing numeric types", async () => {
  const csv = 'x,name\n1,"a,b"';
  expect(await simulateDataset(rule, csv, "csv")).toMatchObject({
    total: 1,
    matched: 0,
  });
  expect(await simulateDataset(rule, '[{"x":1}]', "json")).toMatchObject({
    matched: 1,
  });
  await expect(simulateDataset(rule, "x,x\n1,2", "csv")).rejects.toThrow();
});
it("kills inverted comparisons and requires a passing baseline", async () => {
  expect(await mutationTest(rule, [example])).toMatchObject([
    { status: "killed" },
  ]);
  await expect(
    mutationTest(rule, [{ ...example, input: { x: 1 } }]),
  ).rejects.toThrow("Baseline");
  expect(rule.conditions.and[0].operator).toBe(Operators.Equals);
});
