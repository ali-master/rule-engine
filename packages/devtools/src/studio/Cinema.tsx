import type { StudioProps } from "./ui";
import { useState, useEffect } from "react";
import type { Run } from "../runtime";
import { json, display } from "../model";
export function frame(r: Run, n: number) {
  return r.trace.steps[Math.max(0, Math.min(r.trace.steps.length - 1, n))];
}
export default function Cinema({ run }: StudioProps) {
  return run?.trace.steps.length ? (
    <Film key={run.key} row={run} />
  ) : (
    <p>Select a trace with steps.</p>
  );
}
function Film({ row }: { row: Run }) {
  const [index, setIndex] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const count = row.trace.steps.length;
  const s = frame(row, index);
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => {
      if (index >= count - 1) setPlaying(false);
      else setIndex(index + 1);
    }, 1200 / speed);
    return () => clearTimeout(id);
  }, [index, speed, playing, count]);
  return (
    <>
      <div className="scene">
        <small>
          FRAME {index + 1} / {count} · {s.path}
        </small>
        <div className="tracks">
          {row.trace.steps.map((step, i) => (
            <button
              key={i}
              aria-pressed={i === index}
              className={i <= index ? (step.isPassed ? "ok" : "warn") : ""}
              onClick={() => setIndex(i)}
            >
              {i + 1} · {display(step)}
            </button>
          ))}
        </div>
        <div className="beam" key={index}>
          <code>{json(s.actual ?? s.kind)}</code>
          <strong>{s.operator ?? display(s)}</strong>
          <code>{json(s.expected)}</code>
        </div>
        <b className={s.isPassed ? "ok" : "warn"}>
          {s.isPassed ? "Matched" : "Missed"} · {s.durationMs.toFixed(3)} ms
        </b>
      </div>
      <div className="tools">
        <button disabled={!index} onClick={() => setIndex(index - 1)}>
          ← Back
        </button>
        <button
          className="primary"
          onClick={() => {
            if (index === count - 1 && !playing) setIndex(0);
            setPlaying(!playing);
          }}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          disabled={index >= count - 1}
          onClick={() => setIndex(index + 1)}
        >
          Next →
        </button>
        {[0.5, 1, 2, 4].map((v) => (
          <button
            key={v}
            aria-pressed={v === speed}
            onClick={() => setSpeed(v)}
          >
            {v}×
          </button>
        ))}
      </div>
    </>
  );
}
