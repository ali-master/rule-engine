import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { useState } from "react";
export function readField(obj: unknown, path: string) {
  return path
    .split(".")
    .reduce<unknown>(
      (x, k) =>
        x && typeof x === "object" && Object.hasOwn(x, k)
          ? Reflect.get(x, k)
          : undefined,
      obj,
    );
}
export function kpi(
  rows: readonly Run[],
  field: string,
  rate: number,
  fixed: number,
) {
  let total = 0;
  let matches = 0;
  let eligible = 0;
  let missing = 0;
  for (const r of rows) {
    if (r.error || r.overridden) continue;
    eligible++;
    if (!r.trace.result.isPassed) continue;
    matches++;
    const x = readField(r.input, field);
    if (!rate) total += fixed;
    else if (typeof x === "number" && Number.isFinite(x))
      total += x * rate + fixed;
    else missing++;
  }
  return {
    eligible,
    matches,
    missing,
    percent: eligible ? (100 * matches) / eligible : 0,
    total,
  };
}
export default function ImpactKpi({ policy, state }: StudioProps) {
  const [field, setField] = useState("total");
  const [rate, setRate] = useState(0.15);
  const [fixed, setFixed] = useState(0);
  const data = kpi(
    state.runs.filter((r) => r.id === policy?.id),
    field,
    rate,
    fixed,
  );
  return (
    <div className="scene">
      <div className="tools">
        <label>
          Amount
          <input value={field} onChange={(e) => setField(e.target.value)} />
        </label>
        <label>
          Rate
          <input
            type="number"
            step={0.01}
            value={rate}
            onChange={(e) => setRate(+e.target.value)}
          />
        </label>
        <label>
          Fixed
          <input
            type="number"
            value={fixed}
            onChange={(e) => setFixed(+e.target.value)}
          />
        </label>
      </div>
      <dl className="vitals">
        {Object.entries(data).map(([k, n]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{Number(n.toFixed(2))}</dd>
          </div>
        ))}
      </dl>
      <div className="barline" style={{ width: `${data.percent}%` }} />
    </div>
  );
}
