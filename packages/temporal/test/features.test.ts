import { activities } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("returns activity decisions and marks bad policy ids non-retryable", async () => {
  const { evaluatePolicy } = activities({ v1: rule });
  expect((await evaluatePolicy({ id: "v1", input: { x: 1 } })).isPassed).toBe(
    true,
  );
  await expect(evaluatePolicy({ id: "bad", input: {} })).rejects.toMatchObject({
    nonRetryable: true,
    type: "PolicyInputError",
  });
});
