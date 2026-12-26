import { RuleVisualizer, coverageMap } from "@usex/rule-engine-visualizer";
import css from "@usex/rule-engine-visualizer/styles?inline";
import type { Run, Policy } from "../runtime";
import type { StudioProps } from "./ui";
export function temperature(p: Policy, runs: readonly Run[], limit: number) {
  const traces = runs
    .filter((r) => r.id === p.id && r.revision === p.revision && !r.error)
    .map((r) => r.trace);
  const map = coverageMap(p.rule, traces);
  const totals = new Map<string, { n: number; ms: number }>();
  for (const t of traces)
    for (const step of t.steps) {
      const item = totals.get(step.path) ?? { n: 0, ms: 0 };
      item.n++;
      item.ms += step.durationMs;
      totals.set(step.path, item);
    }
  for (const [key, item] of map) {
    const total = totals.get(key);
    if (total)
      map.set(key, {
        tone: total.ms / total.n >= limit ? "hot" : item.tone,
        label: `${total.n}× · ${total.ms.toFixed(2)} ms · ${item.label}`,
      });
  }
  return map;
}
export default function Heat({ policy, state, options }: StudioProps) {
  return policy ? (
    <div className="graph">
      <style>{css}</style>
      <RuleVisualizer
        rule={policy.rule}
        highlights={temperature(
          policy,
          state.runs,
          options.performance?.slowThreshold ?? 10,
        )}
        theme="dark"
      />
    </div>
  ) : (
    <p>Select a rule</p>
  );
}
