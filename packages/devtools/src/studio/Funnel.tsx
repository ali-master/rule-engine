import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { useState } from "react";
import { correlate } from "./Distributed";
export function funnel(rows: readonly Run[], ids: string[]) {
  const groups = correlate(rows);
  const levels = ids.map((id) => ({ id, entered: 0, passed: 0 }));
  for (const events of groups.values()) {
    let i = 0;
    for (const x of events) {
      const gate = levels[i];
      if (!gate) break;
      if (x.id !== gate.id) continue;
      gate.entered++;
      if (x.error || !x.trace.result.isPassed) break;
      gate.passed++;
      i++;
    }
  }
  return levels;
}
export default function Funnel({ state }: StudioProps) {
  const [raw, setRaw] = useState(() =>
    state.policies.map((p) => p.id).join(", "),
  );
  const levels = funnel(
    state.runs,
    raw
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
  );
  return (
    <div className="scene">
      <input
        aria-label="Ordered IDs"
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
      />
      {levels.map((x, i) => (
        <div key={i} style={{ textAlign: "center", padding: 9 }}>
          {x.id} · {x.passed}/{x.entered} · drop {x.entered - x.passed}
          <div
            className="barline"
            style={{
              margin: "6px auto",
              height: 20,
              width: `${(100 * x.passed) / (levels[0].entered || 1)}%`,
            }}
          />
        </div>
      ))}
    </div>
  );
}
