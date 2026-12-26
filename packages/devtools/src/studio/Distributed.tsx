import type { Run } from "../runtime";
import type { StudioProps } from "./ui";
export function correlate(rows: readonly Run[]) {
  const groups = new Map<string, Run[]>();
  for (const r of rows)
    if (r.correlationId) {
      const bucket = groups.get(r.correlationId) ?? [];
      bucket.push(r);
      groups.set(r.correlationId, bucket);
    }
  for (const rows of groups.values()) rows.sort((a, b) => a.at - b.at);
  return groups;
}
export default function Distributed({ state, inspect }: StudioProps) {
  const groups = correlate(state.runs);
  return (
    <>
      {!groups.size && <p>Configure correlationId on clients and services.</p>}
      {[...groups].map(([id, rows]) => (
        <details key={id}>
          <summary>
            {id} · {rows.length} calls
          </summary>
          {rows.map((r) => (
            <button key={r.key} className="row" onClick={() => inspect(r.key)}>
              +{r.at - rows[0].at} ms · {r.environment} → {r.name} ·{" "}
              {r.duration.toFixed(2)} ms
            </button>
          ))}
        </details>
      ))}
    </>
  );
}
