import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { useState } from "react";
export function days(rows: readonly Run[]) {
  const last = new Map<string, boolean>();
  const cells = new Map<
    string,
    { calls: number; errors: number; changes: number; rows: Run[] }
  >();
  for (const r of [...rows].sort((a, b) => a.at - b.at)) {
    const key = new Date(r.at).toISOString().slice(0, 10);
    const cell = cells.get(key) ?? {
      calls: 0,
      errors: 0,
      changes: 0,
      rows: [] as Run[],
    };
    cell.calls++;
    cell.rows.push(r);
    if (r.error) cell.errors++;
    else {
      if (last.has(r.id) && last.get(r.id) !== r.trace.result.isPassed)
        cell.changes++;
      last.set(r.id, r.trace.result.isPassed);
    }
    cells.set(key, cell);
  }
  return cells;
}
export default function Calendar({ state, inspect }: StudioProps) {
  const [metric, setMetric] = useState<"calls" | "errors" | "changes">("calls");
  const [day, setDay] = useState("");
  const cells = days(state.runs);
  const last = [...cells.keys()].at(-1);
  if (!last) return <p>No recorded days</p>;
  const peak = Math.max(1, ...[...cells.values()].map((v) => v[metric]));
  return (
    <div className="scene">
      <div className="tools">
        {(["calls", "errors", "changes"] as const).map((x) => (
          <button
            key={x}
            aria-pressed={metric === x}
            onClick={() => setMetric(x)}
          >
            {x}
          </button>
        ))}
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateRows: "repeat(7,15px)",
          gridAutoFlow: "column",
          gap: 3,
          overflow: "auto",
        }}
      >
        {Array.from({ length: 364 }, (_, i) => {
          const k = new Date(Date.parse(last) - (363 - i) * 86400000)
            .toISOString()
            .slice(0, 10);
          const value = cells.get(k)?.[metric] ?? 0;
          return (
            <button
              key={k}
              title={`${k} · ${value}`}
              aria-label={`${k} · ${value}`}
              style={{
                background: value
                  ? metric === "errors"
                    ? "#fa718c"
                    : "#36daaa"
                  : "var(--line)",
                opacity: 0.3 + (0.7 * value) / peak,
                padding: 0,
                minWidth: 12,
                borderRadius: 4,
              }}
              onClick={() => setDay(k)}
            />
          );
        })}
      </div>
      <h3>
        {day || last} · {cells.get(day || last)?.[metric] ?? 0} {metric}
      </h3>
      <div className="tracks">
        {cells.get(day || last)?.rows.map((x) => (
          <button key={x.key} onClick={() => inspect(x.key)}>
            {x.name} #{x.key}
          </button>
        ))}
      </div>
    </div>
  );
}
