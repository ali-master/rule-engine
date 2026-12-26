import { it, expect } from "vitest";
import { RuleEngine, Operators } from "@usex/rule-engine";
import { editNode } from "../src/FlowEditor";
const leaf = { field: "age", operator: Operators.GreaterThan, value: 17 };
const rule = { conditions: { and: [leaf], result: { value: 1 } } };
it("edits and reorders immutable routes and nested nodes", async () => {
  const two = editNode(rule, "$", "append", {
    and: [leaf],
    result: { value: 2 },
  });
  const swapped = editNode(two, "$.conditions[1]", "earlier");
  expect(
    (await RuleEngine.getInstance().evaluate(swapped, { age: 20 })).value,
  ).toBe(2);
  expect(editNode(swapped, "$.conditions[0]", "remove").conditions).toEqual([
    rule.conditions,
  ]);
  const extra = editNode(rule, "$.conditions.and", "append", {
    ...leaf,
    value: 30,
  });
  const changed = editNode(extra, "$.conditions.and[1]", "replace", {
    ...leaf,
    value: 50,
  });
  expect(
    (await RuleEngine.getInstance().evaluate(changed, { age: 40 })).isPassed,
  ).toBe(false);
  expect(rule.conditions.and).toHaveLength(1);
});
it("refuses unknown paths, invalid replacement and out-of-bounds moves", () => {
  expect(() => editNode(rule, "$.constructor", "replace", {})).toThrow();
  expect(() => editNode(rule, "$.conditions.and[0]", "replace", {})).toThrow();
  expect(() => editNode(rule, "$.conditions.and[0]", "earlier")).toThrow();
});
