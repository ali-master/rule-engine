import { useState, useEffect } from "react";
import type { ExecutionTrace } from "@usex/rule-engine";
import { replayFrame } from "./reports";
export function TraceReplay({ trace }: { trace: ExecutionTrace }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = trace.steps.length - 1;
  const frame = Math.min(last, index);
  useEffect(() => {
    if (!playing || frame >= last) return;
    const timer = setTimeout(() => {
      setIndex(frame + 1);
      if (frame + 1 === last) setPlaying(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, [playing, frame, last]);
  if (last < 0) return <p>No steps</p>;
  return (
    <section aria-label="Trace replay">
      <button
        type="button"
        disabled={last === 0}
        onClick={() => {
          if (frame === last) setIndex(0);
          setPlaying(!playing);
        }}
      >
        {playing ? "Pause" : "Play"}
      </button>
      <input
        aria-label="Frame"
        type="range"
        min={0}
        max={last}
        value={frame}
        onChange={(event) => {
          setPlaying(false);
          setIndex(event.target.valueAsNumber);
        }}
      />
      <output>
        {frame + 1} / {last + 1}
      </output>
      <pre>{JSON.stringify(replayFrame(trace, frame), null, 2)}</pre>
    </section>
  );
}
