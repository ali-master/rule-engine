import { useState } from "react";
import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { json } from "../model";
export function reverse(run: Run) {
  return [
    { path: "Outcome", data: run.error ?? run.trace.result },
    ...run.trace.steps
      .slice()
      .reverse()
      .map((s) => ({ path: s.path, data: s })),
  ];
}
export default function Reverse({ run }: StudioProps) {
  const [depth, setDepth] = useState(0);
  if (!run) return <p>Select a recorded decision</p>;
  const rows = reverse(run);
  const i = Math.min(depth, rows.length - 1);
  return (
    <>
      <div className="tools">
        <button
          disabled={i === rows.length - 1}
          onClick={() => setDepth(i + 1)}
        >
          ← Backtrack
        </button>
        <button onClick={() => setDepth(0)}>Return to outcome</button>
        <span>
          {i} / {rows.length - 1}
        </span>
      </div>
      <div className="ribbon">
        {rows.map((r, j) => (
          <button key={j} aria-pressed={i === j} onClick={() => setDepth(j)}>
            {r.path}
          </button>
        ))}
      </div>
      <pre>{json(rows[i].data)}</pre>
    </>
  );
}
