import { useState } from "react";
import type { StudioProps } from "./ui";
import { milliseconds, layout, display } from "../model";
import type { ExecutionTrace } from "@usex/rule-engine";
export function flame(t: ExecutionTrace) {
  const { spans, elapsed } = layout(t);
  const costs = new Map<string, number>();
  for (const { step } of spans) {
    const p = step.path.replace(/\.[^.]+$/, "");
    costs.set(p, (costs.get(p) ?? 0) + step.durationMs);
  }
  return spans.map(({ step, start, end }) => ({
    step,
    self: Math.max(0, step.durationMs - (costs.get(step.path) ?? 0)),
    left: (100 * start) / (elapsed || 1),
    right: (100 * end) / (elapsed || 1),
  }));
}
export default function Flame({ run }: StudioProps) {
  const [range, setRange] = useState([0, 100]);
  const [i, setI] = useState(0);
  const rows = run ? flame(run.trace) : [];
  const selected = rows[i];
  const [lo, hi] = range;
  return (
    <>
      <div className="tools">
        {range.map((v, k) => (
          <label key={k}>
            {k ? "End" : "Start"}{" "}
            <input
              type="range"
              min="0"
              max="100"
              step=".1"
              value={v}
              onChange={(e) => {
                const next = range.slice();
                next[k] = Number(e.target.value);
                if (next[1] > next[0]) setRange(next);
              }}
            />
          </label>
        ))}
        <button onClick={() => setRange([0, 100])}>Reset</button>
      </div>
      {rows.map(
        ({ step, left, right }, j) =>
          right >= lo &&
          left <= hi && (
            <button
              key={j}
              className={j === i ? "primary" : ""}
              title={step.path}
              style={{
                marginInlineStart: `${(100 * Math.max(0, left - lo)) / (hi - lo)}%`,
                width: `${
                  (100 * (Math.min(hi, right) - Math.max(lo, left))) / (hi - lo)
                }%`,
                minWidth: 24,
                overflow: "hidden",
                whiteSpace: "nowrap",
                padding: "5px 0",
              }}
              onClick={() => setI(j)}
            >
              {display(step)}
            </button>
          ),
      )}
      {selected && (
        <div className="tools">
          {selected.step.path} · Total {milliseconds(selected.step.durationMs)}{" "}
          ms · Self {milliseconds(selected.self)} ms
          <button
            disabled={selected.left >= selected.right}
            onClick={() => setRange([selected.left, selected.right])}
          >
            Zoom to span
          </button>
        </div>
      )}
    </>
  );
}
