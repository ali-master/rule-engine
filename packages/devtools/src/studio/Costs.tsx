import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { milliseconds } from "../model";
import { useState } from "react";
export function costs(rows: readonly Run[]) {
  const m = new Map<string, number[]>();
  for (const r of rows)
    for (const s of r.trace.steps)
      if (s.kind === "constraint" && s.operator && !s.reused) {
        if (!m.has(s.operator)) m.set(s.operator, []);
        m.get(s.operator)!.push(s.durationMs);
      }
  return [...m].map(([name, samples]) => {
    const total = samples.reduce((a, b) => a + b, 0);
    return { name, total, mean: total / samples.length, count: samples.length };
  });
}
export default function Costs({ state }: StudioProps) {
  const [metric, setMetric] = useState<"count" | "total" | "mean">("total");
  const rows = costs(state.runs).sort((a, b) => b[metric] - a[metric]);
  return (
    <div className="scene">
      <div className="tools">
        {(["total", "mean", "count"] as const).map((x) => (
          <button
            key={x}
            aria-pressed={metric === x}
            onClick={() => setMetric(x)}
          >
            {x}
          </button>
        ))}
      </div>
      {rows.map((x) => (
        <div className="heat" key={x.name}>
          {x.name}
          <div className="scale">
            <div
              className="barline"
              style={{
                width: `${(100 * x[metric]) / (rows[0][metric] || 1)}%`,
              }}
            />
          </div>
          <code>
            {metric === "count" ? x.count : `${milliseconds(x[metric])} ms`}
          </code>
        </div>
      ))}
    </div>
  );
}
