import type { StudioProps } from "./ui";
import { useState } from "react";
import type { Run } from "../runtime";
export function stream(rows: readonly Run[], q: string) {
  return rows
    .filter((r) =>
      [
        r.name,
        r.environment,
        r.error ? "error" : r.trace.result.isPassed ? "passed" : "failed",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
    )
    .slice(-120)
    .reverse();
}
export default function Stream({ state, inspect }: StudioProps) {
  const [held, setHeld] = useState<readonly Run[]>();
  const [query, setQuery] = useState("");
  return (
    <>
      <div className="tools">
        <button
          aria-pressed={!!held}
          onClick={() => setHeld(held ? undefined : state.runs)}
        >
          {held ? "Resume" : "Hold"}
        </button>
        <input
          placeholder="Filter decisions"
          aria-label="Filter decisions"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="deck">
        {stream(held ?? state.runs, query).map((r) => (
          <button
            key={r.key}
            className="scene"
            disabled={!state.runs.some((s) => s.key === r.key)}
            style={{ animation: "enterView .3s ease-out" }}
            onClick={() => inspect(r.key)}
          >
            <b
              className={
                r.error ? "bad" : r.trace.result.isPassed ? "ok" : "warn"
              }
            >
              {r.error ? "!" : r.trace.result.isPassed ? "✓" : "×"} {r.name}
            </b>
            <small>
              #{r.key} · {r.duration.toFixed(2)} ms
            </small>
          </button>
        ))}
      </div>
    </>
  );
}
