import { it, expect } from "vitest";
import { simulate, changes } from "../src/Playground";
import { createRecorder } from "../src/runtime";
import { Operators } from "@usex/rule-engine";
it("compares drafts and keeps simulations out of live history", async () => {
  const recorder = createRecorder();
  const raw = JSON.stringify({
    conditions: {
      and: [{ field: "x", operator: Operators.Equals, value: 1 }],
      result: { value: "welcome" },
    },
  });
  try {
    expect((await simulate(raw, '{"x":1}')).result.isPassed).toBe(true);
    await expect(simulate(raw, "[]")).rejects.toThrow("object");
    await expect(simulate("{}", "{}")).rejects.toThrow();
    expect(changes({ x: [1] }, { x: [2] })).toEqual(["$.x.0   1 → 2"]);
    expect(recorder.getSnapshot().runs).toHaveLength(0);
  } finally {
    recorder.destroy();
  }
});
it("waits at a real evaluator step and can abort before later checks", async () => {
  const raw = JSON.stringify({
    conditions: {
      and: [
        { field: "x", operator: Operators.Equals, value: 1 },
        { field: "y", operator: Operators.Equals, value: 2 },
      ],
    },
  });
  const visited: string[] = [];
  await expect(
    simulate(raw, '{"x":1,"y":2}', async (step) => {
      visited.push(step.path);
      throw new Error("Cancelled");
    }),
  ).rejects.toThrow("Cancelled");
  expect(visited).toEqual(["$.conditions.and[0]"]);
});
