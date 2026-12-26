import { fingerprint } from "../runtime";
import type { Run } from "../runtime";
import type { StudioProps } from "./ui";
export function advise(rows: readonly Run[], limit: number) {
  const samples = new Set<string>();
  const hints = new Set<string>();
  const checks = new Map<string, { n: number; fail: number; cost: number }>();
  for (const r of rows) {
    if (r.input) {
      const key = fingerprint(r.input);
      if (samples.has(key) && r.cache !== "hit")
        hints.add("Repeated input · consider caching deterministic calls");
      samples.add(key);
    }
    for (const f of r.facts)
      if (f.durationMs >= limit)
        hints.add(`Review provider latency · ${f.name}`);
    for (const s of r.trace.steps)
      if (s.kind === "constraint") {
        const c = checks.get(s.path) ?? { n: 0, fail: 0, cost: 0 };
        c.n++;
        c.fail += Number(!s.isPassed);
        c.cost += s.durationMs;
        checks.set(s.path, c);
      }
  }
  const ranked = [...checks]
    .map(([path, c]) => ({
      path,
      ...c,
      score: c.fail / Math.max(0.001, c.cost),
    }))
    .sort((a, b) => b.score - a.score);
  const group = rows[0]?.rule.conditions;
  if (
    group &&
    !Array.isArray(group) &&
    group.and?.every((v) => "field" in v) &&
    ranked[0]?.score &&
    ranked[0].path !== "$.conditions.and[0]"
  )
    hints.add(`Test moving ${ranked[0].path} earlier if independent`);
  return { hints: [...hints], ranked };
}
export default function Optimize({ state, policy, options }: StudioProps) {
  const report = advise(
    state.runs.filter(
      (r) => r.id === policy?.id && r.revision === policy.revision,
    ),
    options.performance?.slowThreshold ?? 10,
  );
  return (
    <>
      {report.hints.map((s) => (
        <p key={s}>{s}</p>
      ))}
      {report.ranked.map((r) => (
        <div key={r.path} className="heat">
          {r.path} · {r.fail}/{r.n} failed · {r.cost.toFixed(2)} ms
        </div>
      ))}
    </>
  );
}
