import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { canonical } from "./Duplicates";
import { Job } from "./ui";
export function redundant(rows: readonly Run[]) {
  const seen = new Map<string, Run>();
  const matches = [];
  for (const r of rows) {
    if (
      !r.input ||
      r.cache === "hit" ||
      r.facts.length ||
      r.error ||
      r.overridden
    )
      continue;
    const key = canonical([
      r.id,
      r.environment,
      r.revision,
      r.resolved ?? r.input,
      r.trace.result,
    ]);
    if (key.includes("[Redacted]")) continue;
    const first = seen.get(key);
    if (first && r.at - first.at >= 0 && r.at - first.at <= 250)
      matches.push({
        id: r.id,
        first: first.key,
        repeated: r.key,
        ms: r.duration,
      });
    seen.set(key, r);
  }
  return matches;
}
export default function Redundant({ state }: StudioProps) {
  return <Job label="Find repeat work" run={() => redundant(state.runs)} />;
}
