import { it, expect } from "vitest";
import {
  suggestSimplification,
  recommendPolicies,
  extractPolicies,
  explainConflicts,
  draftRule,
  draftCases,
  describeRule,
  assistRule,
} from "../src";
import { rule, modelReturning } from "./model";

it("validates bilingual drafts and refuses unknown operators", async () => {
  const model = modelReturning(JSON.stringify(rule));
  expect(await draftRule(model, "سن بیشتر از ۱۷")).toEqual(rule);
  expect(JSON.stringify(model.doGenerateCalls)).toContain("سن");
  await expect(
    draftRule(
      modelReturning(JSON.stringify(rule).replace("greater-than", "bad")),
      "age over 17",
    ),
  ).rejects.toThrow("Invalid rule");
  await expect(draftRule(model, " ")).rejects.toThrow();
});
it("renders a human description in the requested language", async () => {
  const model = modelReturning("بیشتر از ۱۷");
  expect(await describeRule(model, rule, "Persian")).toContain("۱۷");
  expect(JSON.stringify(model.doGenerateCalls)).toContain("Persian");
});
it("validates optional editor proposals", async () => {
  expect(
    await assistRule(
      modelReturning(JSON.stringify({ answer: "Try this", draft: rule })),
      rule,
      "edit",
    ),
  ).toEqual({ answer: "Try this", draft: rule });
  await expect(
    assistRule(modelReturning('{"answer":"ok","draft":{}}'), rule, "edit"),
  ).rejects.toThrow();
});
it("proposes a separate validated simplification", async () => {
  const original = {
    conditions: { and: [...rule.conditions.and, ...rule.conditions.and] },
  };
  const candidate = await suggestSimplification(
    modelReturning(JSON.stringify(rule)),
    original,
  );
  expect(candidate.conditions).toEqual(rule.conditions);
  expect(original.conditions.and).toHaveLength(2);
});
it("converts generated cases to structured suite inputs", async () => {
  const sample = {
    name: "adult",
    input: '{"age":18}',
    isPassed: true,
    value: "true",
  };
  const cases = await draftCases(
    modelReturning(JSON.stringify({ cases: [sample] })),
    rule,
  );
  expect(cases).toEqual([
    {
      name: "adult",
      input: { age: 18 },
      expected: { isPassed: true, value: true },
    },
  ]);
  await expect(
    draftCases(
      modelReturning(JSON.stringify({ cases: [{ ...sample, input: "42" }] })),
      rule,
    ),
  ).rejects.toThrow();
});
it("anchors model feedback in actual static findings", async () => {
  const model = modelReturning("Review route 1");
  expect((await explainConflicts(model, rule)).findings).toEqual([]);
  expect(model.doGenerateCalls).toHaveLength(0);
  expect(
    (
      await explainConflicts(model, {
        conditions: [rule.conditions, rule.conditions],
      })
    ).findings[0]?.kind,
  ).toBe("shadowed");
  expect(JSON.stringify(model.doGenerateCalls)).toContain("shadowed");
});
it("anchors drafts to literal source clauses", async () => {
  const model = modelReturning(
    JSON.stringify([{ quote: "age over 17", rule }]),
  );
  expect((await extractPolicies(model, "Only age over 17"))[0].offset).toBe(5);
  await expect(extractPolicies(model, "age under 17")).rejects.toThrow(
    "Unverified clause",
  );
});
it("requires distinct, in-range evidence for historical proposals", async () => {
  const rows = [
    { input: { age: 20 }, outcome: true },
    { input: { age: 34 }, outcome: true },
  ];
  const recommend = (indices: number[]) =>
    recommendPolicies(
      modelReturning(
        JSON.stringify([{ rule, reason: "adults", rows: indices }]),
      ),
      rows,
    );
  expect((await recommend([0, 1]))[0].rule).toEqual(rule);
  await expect(recommend([0, 0])).rejects.toThrow();
  await expect(recommend([0, 2])).rejects.toThrow();
});
