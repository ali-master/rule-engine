import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { canonical } from "./Duplicates";
export function inconsistent(rows: readonly Run[]) {
  const seen = new Map<string, Run>();
  const pairs = [];
  for (const r of rows) {
    const facts = r.trace.steps
      .filter((s) => s.field?.startsWith("@fact:"))
      .map((s) => [s.field, s.actual]);
    if (
      !r.input ||
      r.overridden ||
      r.facts.some(
        (f) =>
          !facts.some(([k, v]) => k === `@fact:${f.name}` && v !== undefined),
      )
    )
      continue;
    const key = canonical([
      r.id,
      r.revision,
      r.environment,
      r.input,
      r.resolved,
      facts,
    ]);
    if (key.includes("[Redacted]")) continue;
    const prev = seen.get(key);
    if (!prev) seen.set(key, r);
    else if (
      canonical([r.trace.result, r.error]) !==
      canonical([prev.trace.result, prev.error])
    )
      pairs.push({ prev, r });
  }
  return pairs;
}
export default function Inconsistent({ state, inspect }: StudioProps) {
  const pairs = inconsistent(state.runs);
  return (
    <div className="scene">
      <small>{pairs.length} divergent pairs</small>
      {pairs.map(({ prev, r }) => (
        <div key={r.key} className="tracks">
          <button onClick={() => inspect(prev.key)}>#{prev.key}</button>
          {r.name}
          <button className="warn" onClick={() => inspect(r.key)}>
            #{r.key}
          </button>
        </div>
      ))}
    </div>
  );
}
