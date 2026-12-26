import { useState } from "react";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
import { benchmark } from "./Arena";
import { hotspots } from "../Profiler";
import { Job } from "./ui";
import type { StudioProps } from "./ui";
import { Code } from "../Explorer";
import { json } from "../model";
export function recommendation(response: unknown) {
  const candidate = (response as { draft?: RuleType })?.draft;
  return candidate && RuleEngine.validate(candidate).isValid
    ? candidate
    : undefined;
}
export default function Advisor({ options, policy, state, run }: StudioProps) {
  const [draft, setDraft] = useState<RuleType>();
  if (!options.assistant || !policy) return null;
  const request = {
    action: "Ask" as const,
    rule: policy.rule,
    question: `Review measured costs. Suggest safe optimizations and provide a draft for comparison if useful. ${json(
      hotspots(
        state.runs.filter(
          (r) => r.id === policy.id && r.revision === policy.revision,
        ),
      ),
    )}`,
  };
  const input = run?.resolved ?? run?.input ?? {};
  return (
    <>
      <Code title="Review timing payload" value={request} />
      <Job
        label="Request recommendations"
        run={async () => {
          setDraft(undefined);
          const r = await options.assistant!(structuredClone(request));
          setDraft(recommendation(r));
          return r;
        }}
      />
      {draft && (
        <Job
          label="Benchmark before and after"
          run={async () => ({
            before: await benchmark(policy.rule, input),
            after: await benchmark(draft, input),
          })}
        />
      )}
    </>
  );
}
