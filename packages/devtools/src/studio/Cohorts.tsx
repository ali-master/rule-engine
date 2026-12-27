import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { json } from "../model";
import { useState } from "react";
import { readField, kpi } from "./ImpactKpi";
export function cohorts(rows: readonly Run[], field: string) {
  const groups = new Map<string, Run[]>();
  for (const x of rows) {
    const value = readField(x.input, field);
    const key =
      value == null || typeof value === "object" ? "Unknown" : json(value);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(x);
  }
  return [...groups].map(([label, group]) => ({
    label,
    ...kpi(group, "", 0, 0),
  }));
}
export default function Cohorts({ state, policy }: StudioProps) {
  const [field, setField] = useState("member");
  return (
    <div className="scene">
      <label>
        Segment field
        <input value={field} onChange={(e) => setField(e.target.value)} />
      </label>
      {cohorts(
        state.runs.filter((r) => r.id === policy?.id),
        field,
      ).map((x) => (
        <div key={x.label} className="heat">
          {x.label}
          <div className="scale">
            <div className="barline" style={{ width: `${x.percent}%` }} />
          </div>
          <code>
            {x.matches}/{x.eligible}
          </code>
        </div>
      ))}
    </div>
  );
}
