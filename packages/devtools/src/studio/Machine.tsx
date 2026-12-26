import { useState, useEffect } from "react";
import type { Run } from "../runtime";
import { json } from "../model";
import type { StudioProps } from "./ui";
export function frame(runs: readonly Run[], cursor: number) {
  return runs[Math.min(runs.length - 1, Math.max(0, cursor))];
}
export default function Machine({ state, inspect }: StudioProps) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const rows = state.runs;
  const r = frame(rows, i);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(
      () => setI((v) => (v + 1) % Math.max(1, rows.length)),
      500,
    );
    return () => clearInterval(id);
  }, [playing, rows.length]);
  if (!r) return <p>No recorded events</p>;
  return (
    <>
      <div className="tools">
        <button onClick={() => setPlaying(!playing)}>
          {playing ? "Pause" : "Play"}
        </button>
        <input
          style={{ flex: 1 }}
          aria-label="History position"
          type="range"
          min="0"
          max={rows.length - 1}
          value={rows.indexOf(r)}
          onChange={(e) => setI(Number(e.target.value))}
        />
        <button onClick={() => inspect(r.key)}>Inspect #{r.key}</button>
      </div>
      <strong>
        {new Date(r.at).toLocaleTimeString()} · {r.name} · {r.revision}
      </strong>
      <pre>
        {json({
          application: r.application,
          input: r.input,
          rule: r.rule,
          output: r.trace.result,
        })}
      </pre>
    </>
  );
}
