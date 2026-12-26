import { useState, useRef } from "react";
import { dependencies } from "@usex/rule-engine-visualizer";
import type { StudioProps } from "./ui";
import type { Snapshot } from "../runtime";
export function fields(state: Snapshot) {
  return dependencies(
    Object.fromEntries(state.policies.map((p) => [p.id, p.rule])),
  );
}
export function galaxy(state: Snapshot, group = "") {
  const rules = state.policies
    .filter((p) => !group || p.group === group)
    .slice(0, 80);
  const links = fields({ ...state, policies: rules });
  const points = rules.map((p, i) => {
    const angle = i * 2.39996;
    const r = rules.length === 1 ? 0 : Math.sqrt((i + 1) / rules.length) * 145;
    const history = state.runs.filter((run) => run.id === p.id);
    const last = history.at(-1);
    return {
      ...p,
      x: 350 + 1.65 * r * Math.cos(angle),
      y: 190 + r * Math.sin(angle),
      size: 7 + Math.min(18, Math.sqrt(history.length) * 3),
      tone: last?.error
        ? "bad"
        : !last
          ? ""
          : last.trace.result.isPassed
            ? "ok"
            : "warn",
      live: !!last && last === state.runs.at(-1),
    };
  });
  const edges = points.flatMap((p, i) =>
    points
      .slice(0, i)
      .map((q) => ({
        p,
        q,
        count: [...links.values()].filter(
          (set) => set.has(p.id) && set.has(q.id),
        ).length,
      }))
      .filter((e) => e.count),
  );
  return { points, edges };
}
export default function Galaxy({ state, select }: StudioProps) {
  const [group, setGroup] = useState("");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState([0, 0]);
  const startRef = useRef([0, 0]);
  const { points, edges } = galaxy(state, group);
  return (
    <>
      <div className="tools">
        <button onClick={() => setZoom(Math.max(0.4, zoom - 0.2))}>−</button>
        <button onClick={() => setZoom(Math.min(5, zoom + 0.2))}>+</button>
        {["", ...new Set(state.policies.map((p) => p.group))].map((g) => (
          <button
            key={g}
            aria-pressed={group === g}
            onClick={() => setGroup(g)}
          >
            {g || "All"}
          </button>
        ))}
      </div>
      <svg
        className="space"
        viewBox="0 0 700 380"
        onPointerDown={(e) => {
          if (e.target !== e.currentTarget) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          startRef.current = [e.clientX - pan[0], e.clientY - pan[1]];
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            setPan([
              e.clientX - startRef.current[0],
              e.clientY - startRef.current[1],
            ]);
        }}
      >
        <g
          transform={`translate(${pan[0] + 350} ${pan[1] + 190}) scale(${
            zoom
          }) translate(-350 -190)`}
        >
          {edges.map(({ p, q, count }, i) => (
            <line
              key={i}
              x1={p.x}
              x2={q.x}
              y1={p.y}
              y2={q.y}
              stroke="var(--accent)"
              opacity=".4"
              strokeWidth={Math.min(8, count)}
            />
          ))}
          {points.map((p) => (
            <g
              key={p.id}
              transform={`translate(${p.x} ${p.y})`}
              className={p.tone}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter") select(p.id);
              }}
              onClick={() => select(p.id)}
            >
              <circle
                r={p.size + 6}
                opacity=".18"
                className={p.live ? "beacon" : ""}
              />
              <circle r={p.size} />
              <text textAnchor="middle" y={p.size + 19}>
                {p.name}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </>
  );
}
