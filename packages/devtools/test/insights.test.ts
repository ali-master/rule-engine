import { it, expect } from "vitest";
import { testSource, analyze } from "../src/Insights";
import { createRecorder } from "../src/runtime";
import { RuleEngine, Operators } from "@usex/rule-engine";
it("measures both outcomes without mixing revisions or exposing secrets", async () => {
  const tools = createRecorder({ recording: { captureInputs: true } });
  const rule = {
    conditions: {
      and: [{ field: "x", operator: Operators.Equals, value: 1 }],
      result: { value: "welcome" },
    },
  };
  try {
    tools.register(rule, { id: "a" });
    tools.register(structuredClone(rule), { id: "b" });
    await RuleEngine.evaluate(rule, [{ x: 1, token: "private" }, { x: 2 }]);
    const state = tools.getSnapshot();
    const analysis = analyze(state, state.runs[0]);
    expect(analysis.duplicates).toEqual(["b"]);
    expect(analysis.unused).toEqual(["b"]);
    expect(analysis.coverage.get("$.conditions.and[0]")?.tone).toBe("cool");
    expect(testSource(state.runs[0], "vitest")).not.toContain("private");
  } finally {
    tools.destroy();
  }
});
