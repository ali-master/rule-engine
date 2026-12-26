import type { Run } from "./runtime";
import type { DevtoolsPlugin } from "./plugins";
export type Budgets = Partial<
  Record<"execution" | "batch" | "facts", number | string>
>;
function limit(v?: number | string) {
  if (v === undefined) return Infinity;
  if (!/^\d+(\.\d+)?(ms)?$/.test(String(v)))
    throw new Error("Use a nonnegative millisecond budget");
  return Number.parseFloat(String(v));
}
export function breaches(r: Run, b: Budgets) {
  const results: string[] = [];
  const kind = r.batch ? "batch" : "execution";
  if (!r.batch?.index && r.duration > limit(b[kind]))
    results.push(`${kind} · ${r.duration.toFixed(2)} ms`);
  for (const f of r.facts)
    if (f.durationMs > limit(b.facts))
      results.push(`${f.name} · ${f.durationMs.toFixed(2)} ms`);
  return results;
}
export function budgetPlugin(b: Budgets): DevtoolsPlugin {
  Object.values(b).forEach(limit);
  return {
    id: "usex.budget",
    setup({ onRun, notify }) {
      onRun((r) => {
        const labels = breaches(r, b);
        if (labels.length)
          notify(`${r.name} over budget · ${labels.join(", ")}`);
      });
    },
  };
}
