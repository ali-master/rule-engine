import { it, expect } from "vitest";
import { source, fixture } from "../src/studio/Record";
import { run } from "./fixture";
it("captures provider stubs without inventing results", () => {
  const t = fixture({
    ...run,
    trace: {
      result: { isPassed: false, value: undefined },
      steps: [{ ...run.trace.steps[0], field: "@fact:cost" }],
    },
  });
  expect(t.facts.cost).toBe(85);
  expect(t.expected).not.toHaveProperty("value");
  expect(source(t)).toContain("Evaluator");
});
