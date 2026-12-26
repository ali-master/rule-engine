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
