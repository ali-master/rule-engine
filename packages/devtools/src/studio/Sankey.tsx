import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
export function ribbons(rows: readonly Run[]) {
  const groups = new Map<string, number>();
  for (const r of rows) {
    const path = [
      ...r.trace.steps.map((s) => s.path + (s.isPassed ? " ✓" : " ×")),
      r.error ? "Error" : r.trace.result.isPassed ? "Pass" : "Fallback",
    ].join(" → ");
    groups.set(path, (groups.get(path) ?? 0) + 1);
  }
  let start = 0;
  return [...groups]
    .sort(([a], [b]) =>
      a.split(" → ").at(-1)!.localeCompare(b.split(" → ").at(-1)!),
    )
    .map(([path, n]) => {
      const width = (n / rows.length) * 180;
      start += width;
      return { path, n, width, y: 20 + start - width / 2 };
    });
}
export default function Sankey({ state, policy }: StudioProps) {
  const items = ribbons(state.runs.filter((r) => r.id === policy?.id));
  return (
    <div className="scene">
      <small>Entry → trace → outcome</small>
      <svg className="chart" viewBox="0 0 640 310">
        {items.map(({ path, width, y, n }, i) => {
          const end = path.endsWith("Pass")
            ? 75
            : path.endsWith("Error")
              ? 0
              : 38;
          return (
            <path
              key={path}
              d={`M15 ${y} C160 ${y} 145 ${y + (i * 80) / items.length} 300 ${
                y + (i * 80) / items.length
              } S480 ${y + end} 625 ${y + end}`}
              fill="none"
              stroke={end === 75 ? "#39d8b0" : end ? "#ad96ff" : "#ff777a"}
              opacity={0.55 + (i / items.length) * 0.4}
              strokeWidth={width}
            >
              <title>
                {path} · {n}
              </title>
            </path>
          );
        })}
      </svg>
      {items.map((x) => (
        <details key={x.path}>
          <summary>
            {x.path.split(" → ").at(-1)} · {x.n} calls ·{" "}
            {(x.width / 1.8).toFixed(1)}%
          </summary>
          {x.path}
        </details>
      ))}
    </div>
  );
}
