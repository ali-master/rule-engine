import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { useState, useRef } from "react";
import { footprint } from "./Memory";
export function retained(refs: WeakRef<Run>[], rows: readonly Run[]) {
  const active = new Set(rows);
  return refs.filter((ref) => {
    const x = ref.deref();
    return x && !active.has(x);
  }).length;
}
export default function Leaks({ state }: StudioProps) {
  const baselineRef = useRef<WeakRef<Run>[]>([]);
  const [history, setHistory] = useState<
    { heap?: number; outside: number; bytes: number }[]
  >([]);
  function take(reset: boolean) {
    if (reset)
      baselineRef.current = state.runs.slice(-500).map((r) => new WeakRef(r));
    const f = footprint(state);
    setHistory([
      {
        heap: f.heap,
        outside: retained(baselineRef.current, state.runs),
        bytes: f.history,
      },
      ...(reset ? [] : history.slice(0, 29)),
    ]);
  }
  return (
    <>
      <div className="tools">
        <button onClick={() => take(true)}>Baseline</button>
        <button disabled={!history.length} onClick={() => take(false)}>
          Check retention
        </button>
      </div>
      <div className="scene">
        <small>Outside buffer · serialized bytes · heap delta</small>
        {history.map((h, i) => (
          <div className="heat" key={i}>
            <strong>{h.outside}</strong>
            {h.bytes}
            <code>
              {h.heap && history.at(-1)?.heap
                ? h.heap - history.at(-1)!.heap!
                : "N/A"}
            </code>
          </div>
        ))}
      </div>
    </>
  );
}
