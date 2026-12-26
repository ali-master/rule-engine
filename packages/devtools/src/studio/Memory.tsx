import { useState } from "react";
import type { StudioProps } from "./ui";
import type { Snapshot } from "../runtime";
export function footprint(s: Snapshot) {
  const bytes = (value: unknown) => new Blob([JSON.stringify(value)]).size;
  return {
    history: bytes(s.runs),
    policies: bytes(s.policies),
    hits: bytes(s.runs.filter((r) => r.cache === "hit")),
    heap: (performance as Performance & { memory?: { usedJSHeapSize: number } })
      .memory?.usedJSHeapSize,
  };
}
export default function Memory({ state }: StudioProps) {
  const [rows, setRows] = useState<ReturnType<typeof footprint>[]>([]);
  return (
    <>
      <button
        className="primary"
        onClick={() => setRows([footprint(state), ...rows.slice(0, 31)])}
      >
        Sample memory
      </button>
      <p>Serialized bytes · cache hits are a subset of history</p>
      <table>
        <thead>
          <tr>
            {["History", "Growth", "Policies", "Hits", "Page heap"].map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>{r.history}</td>
              <td>{r.history - (rows[i + 1]?.history ?? r.history)}</td>
              <td>{r.policies}</td>
              <td>{r.hits}</td>
              <td>{r.heap ?? "Unavailable"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
