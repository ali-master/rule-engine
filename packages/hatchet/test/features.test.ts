import { policyTask } from "../src";
import { vi, it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("registers an executable Hatchet task with a policy snapshot", async () => {
  const task = vi.fn();
  policyTask(
    { task } as unknown as Parameters<typeof policyTask>[0],
    "eligibility-v1",
    rule,
  );
  const options = task.mock.calls[0][0];
  expect(options.name).toBe("eligibility-v1");
  expect(await options.fn({ x: 1 })).toEqual({ isPassed: true, value: true });
  expect(() =>
    policyTask(
      { task } as unknown as Parameters<typeof policyTask>[0],
      "",
      rule,
    ),
  ).toThrow();
});
