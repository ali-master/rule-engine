import type { Run } from "../runtime";
import type { StudioProps } from "./ui";
import { Job } from "./ui";
import { Code } from "../Explorer";
import { json } from "../model";
export function failures(rows: readonly Run[]) {
  return rows
    .filter((r) => r.error || !r.trace.result.isPassed)
    .slice(-20)
    .map((r) => ({
      key: r.key,
      error: r.error,
      checking: r.checking,
      failed: r.trace.steps.filter((s) => !s.isPassed).map((s) => s.path),
    }));
}
export default function Causes({ policy, state, options }: StudioProps) {
  if (!policy || !options.assistant) return null;
  const rows = failures(
    state.runs.filter(
      (r) => r.id === policy.id && r.revision === policy.revision,
    ),
  );
  const request = {
    action: "Ask" as const,
    rule: policy.rule,
    question: `Identify common causes, separate expected fallbacks from errors, cite row keys, uncertainty and reproduction steps. Evidence: ${json(
      rows,
    )}`,
  };
  return rows.length ? (
    <>
      <Code title="Review failure evidence" value={request} />
      <Job
        label="Analyze failures"
        run={() => options.assistant!(structuredClone(request))}
      />
    </>
  ) : (
    <p>No failures in this revision.</p>
  );
}
