import { it, expect } from "vitest";
import {
  shouldPause,
  replayFrame,
  heatmap,
  exportSvg,
  exportPng,
  exportPdf,
  exportMermaid,
  executionStats,
  dependencies,
  coverageMap,
  compareGraphs,
} from "../src/reports";
import type { ExecutionTrace } from "@usex/rule-engine";
import { Operators } from "@usex/rule-engine";
it("pauses on exact paths while continuing", () => {
  const stops = new Set(["$.conditions.and[1]"]);
  expect(shouldPause("$.conditions.and[1]", true, stops)).toBe(true);
  expect(shouldPause("$.conditions.and[10]", true, stops)).toBe(false);
  expect(shouldPause("$.conditions.and[10]", false, stops)).toBe(true);
});
const trace: ExecutionTrace = {
  result: { value: 1, isPassed: true },
  steps: [
    {
      kind: "constraint",
      isPassed: true,
      durationMs: 2,
      path: "$.conditions.and[0]",
    },
    { kind: "group", isPassed: true, durationMs: 3, path: "$.conditions" },
  ],
};
it("only reveals the final result at the last frame", () => {
  expect(replayFrame(trace, 0).result).toBeUndefined();
  expect(replayFrame(trace, 1).result).toBe(trace.result);
  expect(() => replayFrame(trace, 2)).toThrow();
});
it("colors only leaf costs relative to the slowest leaf", () => {
  expect(heatmap(trace).size).toBe(1);
  expect(heatmap(trace).get(trace.steps[0].path)).toEqual({
    label: "2.00 ms",
    tone: "hot",
  });
});
const policy = {
  conditions: {
    and: [1, 2].map((value) => ({
      field: "n",
      operator: Operators.GreaterThan,
      value,
    })),
  },
};
it("distinguishes unvisited, partial and full outcome coverage", () => {
  const marks = coverageMap(policy, [
    trace,
    { ...trace, steps: [{ ...trace.steps[0], isPassed: false }] },
  ]);
  expect([...marks.values()].map((item) => item.label)).toEqual([
    "True only",
    "Both outcomes",
    "Unvisited",
  ]);
});
it("marks changes and removals in the appropriate revision", () => {
  const marks = compareGraphs(policy, {
    conditions: { and: [policy.conditions.and[1]] },
  });
  expect(marks.left.get("$.conditions.and[1]")?.label).toBe("Removed");
  expect(marks.right.get("$.conditions.and[0]")?.label).toBe("Changed");
  expect(compareGraphs(policy, policy).right.size).toBe(0);
});
it("escapes diagram text and retains every node", () => {
  const svg = exportSvg({
    conditions: {
      and: [{ field: "<script>&", operator: Operators.Equals, value: "x" }],
    },
  });
  expect(svg).toContain("&lt;script&gt;&amp;");
  expect(svg.match(/<rect/g)).toHaveLength(4);
  expect(svg.match(/<path/g)).toHaveLength(3);
});
it("reports missing browser instead of returning an empty image", async () => {
  await expect(exportPng(policy)).rejects.toThrow("requires a browser");
});
it("preserves rendering failures in PDF export", async () => {
  await expect(exportPdf(policy)).rejects.toThrow("requires a browser");
});
it("preserves structural edges and escapes Mermaid controls", () => {
  const text = exportMermaid({
    conditions: {
      and: [{ field: 'a"]-->b', operator: Operators.Equals, value: 1 }],
    },
  });
  expect(text).toContain("n0 --> n1");
  expect(text).not.toContain('a"]-->b');
});
it("indexes distinct consumers of shared fields and comparison references", () => {
  const index = dependencies({
    one: policy,
    two: {
      conditions: {
        and: [{ field: "n", operator: Operators.Equals, value: "$.limit" }],
      },
    },
  });
  expect([...index.get("n")!]).toEqual(["one", "two"]);
  expect([...index.get("$.limit")!]).toEqual(["two"]);
});
it("averages only completed visits", () => {
  const marks = executionStats([
    trace,
    {
      ...trace,
      steps: [{ ...trace.steps[0], isPassed: false, durationMs: 4 }],
    },
  ]);
  expect(marks.get(trace.steps[0].path)?.label).toBe(
    "1 passed · 1 failed · 3.00 ms avg",
  );
  expect(marks.get(trace.steps[1].path)?.label).toContain("3.00 ms");
});
