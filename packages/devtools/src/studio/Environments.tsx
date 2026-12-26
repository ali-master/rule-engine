import type { Run } from "../runtime";
import type { StudioProps } from "./ui";
import { canonical } from "./Duplicates";
import { changes } from "../Playground";
import { Code } from "../Explorer";
export function environments(rows: readonly Run[]) {
  const seen = new Map<string, Run>();
  const diff = [];
  for (const r of rows) {
    if (!r.correlationId && !r.input) continue;
    const key = canonical([r.id, r.correlationId ?? r.input]);
    const a = seen.get(key);
    if (a && a.environment !== r.environment)
      diff.push({
        from: a.environment,
        to: r.environment,
        ms: r.duration - a.duration,
        revisions: [a.revision, r.revision],
        changes: changes(a.error ?? a.trace.result, r.error ?? r.trace.result),
      });
    else seen.set(key, r);
  }
  return diff;
}
export default function Environments({ state, policy }: StudioProps) {
  const rows = environments(state.runs.filter((r) => r.id === policy?.id));
  return rows.length ? (
    <>
      {rows.slice(-100).map((v, i) => (
        <Code
          key={i}
          title={`${v.from} → ${v.to} · ${v.changes.length} differences`}
          value={v}
        />
      ))}
    </>
  ) : (
    <p>Load matching inputs from another environment.</p>
  );
}
