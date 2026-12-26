import { useState } from "react";
import type { Run } from "./runtime";
import { summary } from "./Monitor";
export type Widget = "runs" | "errors" | "latency" | "cache" | "watched";
export function widgetStats(rows: readonly Run[], ids: string[]) {
  const s = summary(rows);
  return {
    runs: rows.length,
    errors: `${((100 * s.errors) / (rows.length || 1)).toFixed(1)}%`,
    cache: s.cache,
    watched: ids
      .map((id) => `${id} ${rows.filter((r) => r.id === id).length}`)
      .join(" · "),
  };
}
export function Widgets({
  widgets,
  rows,
  ids,
}: {
  widgets: Widget[];
  rows: readonly Run[];
  ids: string[];
}) {
  const [hidden, setHidden] = useState(false);
  const stats = widgetStats(rows, ids);
  const last = rows.slice(-16);
  const max = Math.max(0.001, ...last.map((r) => r.duration));
  return (
    <div className="widgets">
      <button aria-expanded={!hidden} onClick={() => setHidden(!hidden)}>
        {hidden ? "◈ Metrics" : "−"}
      </button>
      {!hidden &&
        widgets.map((k) => (
          <div key={k}>
            <small>{k}</small>
            {k === "latency" ? (
              <span>
                {last.map((r) => (
                  <b
                    key={r.key}
                    title={`${r.duration} ms`}
                    style={{ height: 3 + (18 * r.duration) / max }}
                  />
                ))}
              </span>
            ) : (
              <strong>{stats[k]}</strong>
            )}
          </div>
        ))}
    </div>
  );
}
