import type { RuleType } from "@usex/rule-engine";
import type { Run } from "../runtime";
import { Candidate } from "./VisualDiff";
import { simulate } from "../Playground";
import { json } from "../model";
import type { StudioProps } from "./ui";
import { Job } from "./ui";
export async function impact(rows: readonly Run[], candidate: RuleType) {
  const counts = {
    approved: 0,
    rejected: 0,
    unchanged: 0,
    unavailable: 0,
    errors: 0,
  };
  for (const [i, r] of rows.entries()) {
    if (i % 100 === 99) await new Promise((resolve) => setTimeout(resolve, 0));
    const data = r.resolved ?? r.input;
    if (!data || r.error || r.overridden) {
      counts.unavailable++;
      continue;
    }
    try {
      const next = await simulate(json(candidate), json(data));
      if (next.result.isPassed === r.trace.result.isPassed) counts.unchanged++;
      else if (next.result.isPassed) counts.approved++;
      else counts.rejected++;
    } catch {
      counts.errors++;
    }
  }
  const changed = counts.approved + counts.rejected;
  const total = counts.unchanged + changed;
  return { ...counts, changePercent: total ? (100 * changed) / total : null };
}
export default function Impact({ state, policy }: StudioProps) {
  return (
    <Candidate policy={policy}>
      {(base, next) => (
        <Job
          label="Analyze recorded outcomes"
          run={() =>
            impact(
              state.runs.filter((r) => r.id === base.id),
              next,
            )
          }
        />
      )}
    </Candidate>
  );
}
