import type { StudioProps } from "./ui";
import { useState, useEffect } from "react";
import type { Run } from "../runtime";
import { SkipForward, SkipBack, Play, Pause, Clapperboard } from "lucide-react";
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
      <div className="scene cinema" data-matched={s.isPassed}>
        <div className="orbit-head">
          <small>
            <Clapperboard /> FRAME {index + 1} / {count} · {s.path}
          </small>
          <b className={s.isPassed ? "ok" : "warn"}>
            {s.isPassed ? "Matched" : "Missed"} · {s.durationMs.toFixed(3)} ms
          </b>
        </div>
        <div className="reel">
          {row.trace.steps.map((step, i) => (
            <i
              key={i}
              style={{
                opacity: i > index ? 0.25 : 1,
                background: step.isPassed ? "#45cfaa" : "#f2ae67",
              }}
            />
          ))}
        </div>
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
        <div
          className="beam"
          key={index}
          style={{ animationDuration: `${1 / speed}s` }}
        >
          <code>
            <small>{s.field ?? "Source"}</small>
            {s.kind === "constraint"
              ? s.actual === undefined
                ? "Not captured"
                : json(s.actual)
              : display(s)}
          </code>
          <strong>
            <small>{s.kind}</small>
            {s.operator ?? (s.isPassed ? "Matched" : "Fallback")}
          </strong>
          <code>
            <small>{s.kind === "constraint" ? "Expected" : "Outcome"}</small>
            {s.kind === "constraint"
              ? s.expected === undefined
                ? "—"
                : json(s.expected)
              : json(s.isPassed)}
          </code>
        </div>
      </div>
      <div className="tools">
        <button disabled={!index} onClick={() => setIndex(index - 1)}>
          <SkipBack /> Back
        </button>
        <button
          className="primary"
          onClick={() => {
            if (index === count - 1 && !playing) setIndex(0);
            setPlaying(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? "Pause" : "Play"}
        </button>
        <button
          disabled={index >= count - 1}
          onClick={() => setIndex(index + 1)}
        >
          Next <SkipForward />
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
