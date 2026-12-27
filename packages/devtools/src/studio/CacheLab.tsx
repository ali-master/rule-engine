import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { canonical } from "./Duplicates";
import { json } from "../model";
import { useState } from "react";
export function lru(rows: readonly Run[], capacity: number) {
  const seen = new Set<string>();
  const cache = new Set<string>();
  let cold = 0;
  let evicted = 0;
  let hits = 0;
  let skipped = 0;
  for (const r of rows) {
    if (!r.input || r.error || json(r.input).includes("[Redacted]")) {
      skipped++;
      continue;
    }
    const k = canonical([r.id, r.environment, r.revision, r.input]);
    if (cache.delete(k)) hits++;
    else if (seen.has(k)) evicted++;
    else cold++;
    cache.add(k);
    seen.add(k);
    if (cache.size > capacity) cache.delete(cache.values().next().value!);
  }
  return { hits, cold, evicted, skipped };
}
export default function CacheLab({ state }: StudioProps) {
  const [cap, setCap] = useState(16);
  const r = lru(state.runs, cap);
  return (
    <div className="scene">
      <label>
        LRU · {cap} entries
        <input
          type="range"
          min={1}
          max={256}
          value={cap}
          onChange={(e) => setCap(+e.target.value)}
        />
      </label>
      <dl className="vitals">
        {Object.entries(r).map(([k, n]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{n}</dd>
          </div>
        ))}
      </dl>
      <p>
        Observed · {state.runs.filter((x) => x.cache === "hit").length} hits ·{" "}
        {state.runs.filter((x) => x.cache === "miss").length} misses
      </p>
    </div>
  );
}
