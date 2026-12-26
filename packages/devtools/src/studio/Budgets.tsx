import type { StudioProps } from "./ui";
import { breaches } from "../budgets";
export default function Budgets({ state, options, inspect }: StudioProps) {
  const budgets = options.performance?.budgets ?? {};
  const issues = state.runs.flatMap((r) =>
    breaches(r, budgets).map((label) => ({ label, r })),
  );
  return (
    <>
      <p>
        {Object.entries(budgets)
          .map(([k, v]) => `${k} ≤ ${Number.parseFloat(String(v))} ms`)
          .join("  ·  ") || "Set performance.budgets in config"}
      </p>
      <strong>{issues.length} breaches</strong>
      {issues
        .slice(-100)
        .reverse()
        .map(({ label, r }, i) => (
          <button key={i} className="row warn" onClick={() => inspect(r.key)}>
            #{r.key} {r.name} · {label}
          </button>
        ))}
    </>
  );
}
