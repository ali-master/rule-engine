import {
  semanticIndex,
  mine,
  migrateCode,
  forecast,
  drift,
  askPolicies,
  anomalies,
  analytics,
} from "../src";
import { it, expect } from "vitest";
import { RuleEngine } from "@usex/rule-engine";

import { modelReturning, rule as ageRule } from "./model";

const samples = [1, 2, 3, 4].map((x) => ({ input: { x }, passed: x > 2 }));
it("learns an executable decision boundary and rejects constant data", async () => {
  const run = RuleEngine.getInstance().compile(mine(samples));
  for (const row of samples)
    expect((await run(row.input)).isPassed).toBe(row.passed);
  expect(() => mine(samples.slice(0, 2))).toThrow();
});
it("flags rare and unseen outcomes", () => {
  expect(
    anomalies(["a", "a", "b"], ["a", "b", "c"], 0.4).map((r) => r.index),
  ).toEqual([1, 2]);
  expect(() => anomalies([], [])).toThrow();
});
it("detects falling pass rate and rejects empty windows", () => {
  expect(drift([true, true], [false, true], 0.5)).toEqual({
    before: 1,
    after: 0.5,
    delta: -0.5,
    alert: true,
  });
  expect(drift([true], [true]).alert).toBe(false);
  expect(() => drift([], [false])).toThrow();
});
const docs = [
  { id: "a", text: "age" },
  { id: "b", text: "price" },
];
const embed = async (values: string[]) =>
  values.map((v) => (v === "age" ? [1, 0] : [0, 1]));
it("ranks policy embeddings and rejects invalid vectors", async () => {
  const search = await semanticIndex(docs, embed);
  expect(await search("cost", 1)).toEqual([{ ...docs[1], score: 1 }]);
  await expect(semanticIndex(docs, async () => [[0], [1]])).rejects.toThrow();
});
it("rejects citations outside retrieved evidence", async () => {
  const search = await semanticIndex(docs, embed);
  const answer = { answer: "Age", sources: ["a"] };
  const model = modelReturning(JSON.stringify(answer));
  expect(await askPolicies(model, search, "age", 1)).toEqual(answer);
  await expect(askPolicies(model, search, "cost", 1)).rejects.toThrow(
    "Unretrieved",
  );
});
it("checks translated drafts against caller examples", async () => {
  const model = modelReturning(JSON.stringify(ageRule));
  expect(
    (
      await migrateCode(model, "if (age >= 18) accept()", [
        { input: { age: 18 }, passed: true },
        { input: { age: 17 }, passed: true },
      ])
    ).mismatches,
  ).toEqual([1]);
  await expect(migrateCode(model, "", [])).rejects.toThrow();
});
it("measures counterfactual changes on historical inputs", async () => {
  const strict = {
    conditions: { and: [{ ...ageRule.conditions.and[0], value: 18 }] },
  };
  expect(await forecast(ageRule, strict, [{ age: 18 }, { age: 19 }])).toEqual({
    before: 1,
    after: 0.5,
    changed: [0],
    share: 0.5,
  });
  await expect(forecast(ageRule, strict, [])).rejects.toThrow();
});
it("computes natural language metrics locally and rejects unknown metrics", async () => {
  expect(
    await analytics(modelReturning('{"metric":"failed"}'), "How many failed?", [
      true,
      false,
      false,
    ]),
  ).toEqual({ metric: "failed", value: 2 });
  await expect(
    analytics(modelReturning('{"metric":"unknown"}'), "Other?", [false]),
  ).rejects.toThrow();
});
