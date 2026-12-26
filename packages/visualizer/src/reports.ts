import type { RuleType, ExecutionTrace } from "@usex/rule-engine";
import { createRuleGraph } from "./graph";
export function shouldPause(
  path: string,
  continuing: boolean,
  breakpoints: ReadonlySet<string>,
) {
  return !continuing || breakpoints.has(path);
}
export function replayFrame(trace: ExecutionTrace, index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= trace.steps.length)
    throw new RangeError("Invalid frame");
  return {
    step: trace.steps[index],
    result: index === trace.steps.length - 1 ? trace.result : undefined,
  };
}
export type Highlights = Map<
  string,
  { label: string; tone: "hot" | "warm" | "cool" | "neutral" }
>;
export function heatmap(trace: ExecutionTrace): Highlights {
  const leaves = trace.steps.filter((step) => step.kind === "constraint");
  const max = leaves.reduce((peak, step) => Math.max(peak, step.durationMs), 0);
  const map: Highlights = new Map();
  for (const step of leaves) {
    const ratio = max ? step.durationMs / max : 0;
    map.set(step.path, {
      label: `${step.durationMs.toFixed(2)} ms`,
      tone: ratio >= 0.75 ? "hot" : ratio >= 0.35 ? "warm" : "cool",
    });
  }
  return map;
}

export function coverageMap(
  rule: RuleType,
  traces: readonly ExecutionTrace[],
): Highlights {
  const outcomes = new Map<string, Set<boolean>>();
  for (const trace of traces)
    for (const step of trace.steps) {
      const seen = outcomes.get(step.path) ?? new Set();
      seen.add(step.isPassed);
      outcomes.set(step.path, seen);
    }
  const map: Highlights = new Map();
  for (const node of createRuleGraph(rule).nodes) {
    if (!["constraint", "condition"].includes(node.data.kind)) continue;
    const seen = outcomes.get(node.id);
    map.set(
      node.id,
      !seen
        ? { label: "Unvisited", tone: "hot" }
        : seen.size === 2
          ? { label: "Both outcomes", tone: "cool" }
          : {
              label: seen.has(true) ? "True only" : "False only",
              tone: "warm",
            },
    );
  }
  return map;
}
export function compareGraphs(before: RuleType, after: RuleType) {
  const index = (rule: RuleType) =>
    new Map(
      createRuleGraph(rule).nodes.map((node) => [
        node.id,
        JSON.stringify(node.data.source),
      ]),
    );
  const old = index(before);
  const next = index(after);
  const left: Highlights = new Map();
  const right: Highlights = new Map();
  for (const [path, value] of old) {
    if (!next.has(path)) left.set(path, { tone: "hot", label: "Removed" });
    else if (next.get(path) !== value) {
      left.set(path, { tone: "warm", label: "Changed" });
      right.set(path, { tone: "warm", label: "Changed" });
    }
  }
  for (const path of next.keys())
    if (!old.has(path)) right.set(path, { tone: "cool", label: "Added" });
  return { left, right };
}
