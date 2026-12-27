import type { StudioProps } from "./ui";
import { useState, useEffect } from "react";
export function advance(i: number, start: number, end: number) {
  return i >= end || i < start ? start : i + 1;
}
export default function Scrub({ state, inspect }: StudioProps) {
  const rows = state.runs;
  const max = Math.max(0, rows.length - 1);
  const [a, setA] = useState(0);
  const [b, setB] = useState<number>();
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(9);
  const [play, setPlay] = useState(false);
  const end = Math.min(b ?? max, max);
  const start = Math.min(a, end);
  const cursor = Math.min(end, Math.max(index, start));
  const row = rows[cursor];
  useEffect(() => {
    if (!play) return;
    const timer = setInterval(
      () => setIndex((i) => advance(i, start, end)),
      480,
    );
    return () => clearInterval(timer);
  }, [start, end, play]);
  return row ? (
    <div className="scene">
      <small>
        Frames {start + 1} – {end + 1}
      </small>
      <div className="tracks">
        {rows.slice(start, end + 1).map((r, i) => (
          <button
            key={r.key}
            aria-label={`Frame ${r.key}`}
            aria-pressed={i + start === cursor}
            style={{
              width: zoom,
              height: i + start === cursor ? 80 : 44,
              padding: 0,
              background: r.error
                ? "#fa718c"
                : r.trace.result.isPassed
                  ? "#35c8b3"
                  : "#ffba61",
            }}
            onClick={() => setIndex(i + start)}
          />
        ))}
      </div>
      <div className="tools">
        <label>
          Start
          <input
            type="range"
            min={0}
            max={end}
            value={start}
            onChange={(e) => setA(+e.target.value)}
          />
        </label>
        <label>
          End
          <input
            type="range"
            min={start}
            max={max}
            value={end}
            onChange={(e) => setB(+e.target.value)}
          />
        </label>
        <label>
          Zoom
          <input
            type="range"
            min={5}
            max={45}
            value={zoom}
            onChange={(e) => setZoom(+e.target.value)}
          />
        </label>
      </div>
      <div className="tools">
        <button aria-pressed={play} onClick={() => setPlay(!play)}>
          {play ? "Pause" : "Loop"}
        </button>
        <button onClick={() => inspect(row.key)}>
          #{row.key} · {row.name}
        </button>
      </div>
    </div>
  ) : (
    <p>No recordings</p>
  );
}
