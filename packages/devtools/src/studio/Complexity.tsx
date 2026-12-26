import { checks } from "@usex/rule-engine-testing/browser";
import type { RuleType } from "@usex/rule-engine";
import type { StudioProps } from "./ui";
export function complexity(rule: RuleType) {
  const { groups, leaves } = checks(rule);
  const cost =
    groups.length * 2 +
    leaves.reduce((n, c) => n + c.path.split(".").length - 2, 0);
  return { cost, maintainability: Math.max(0, 100 - 2 * cost) };
}
export default function Complexity({ policy, state, options }: StudioProps) {
  if (!policy) return <p>Select a rule</p>;
  const { cost, maintainability } = complexity(policy.rule);
  const rows = state.runs.filter(
    (r) => !r.error && r.id === policy.id && r.revision === policy.revision,
  );
  const seen = new Set(rows.flatMap((r) => r.trace.steps.map((s) => s.path)));
  const { leaves } = checks(policy.rule);
  const measures = {
    Maintainability: maintainability,
    Coverage:
      rows.length && leaves.length
        ? (100 * leaves.filter((c) => seen.has(c.path)).length) / leaves.length
        : null,
    Performance: rows.length
      ? (100 *
          rows.filter(
            (r) => r.duration <= (options.performance?.slowThreshold ?? 10),
          ).length) /
        rows.length
      : null,
  };
  return (
    <>
      <h3>Complexity · {cost} points</h3>
      {Object.entries(measures).map(([k, v]) => (
        <div key={k} className="heat">
          {k}
          {v === null ? (
            " · Unknown"
          ) : (
            <>
              <meter max={100} value={v} />
              {v.toFixed(1)}%
            </>
          )}
        </div>
      ))}
    </>
  );
}
