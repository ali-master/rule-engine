import type { StudioProps } from "./ui";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import { checks } from "@usex/rule-engine-testing/browser";
import { Code } from "../Explorer";
import { simulate } from "../Playground";
import { json } from "../model";
import { useState } from "react";
import { Job } from "./ui";
import { suites } from "./Record";
export async function gaps(rule: RuleType, inputs: CriteriaObject[]) {
  const paths = checks(rule).leaves.flatMap((x) => [
    `${x.path} true`,
    `${x.path} false`,
  ]);
  const seen = new Set<string>();
  for (const x of inputs)
    for (const step of (await simulate(json(rule), json(x))).steps)
      seen.add(`${step.path} ${step.isPassed}`);
  return paths.filter((x) => !seen.has(x));
}
export default function Gaps({ recorder, policy, options }: StudioProps) {
  const [goal, setGoal] = useState("");
  const [missing, setMissing] = useState<string[]>();
  if (!policy) return <p>Select a rule</p>;
  const question = `Propose business cases for missing outcomes: ${json(
    missing,
  )} Goal: ${goal}`;
  return (
    <>
      <input
        aria-label="Business goal"
        value={goal}
        onChange={(e) => setGoal(e.target.value)}
      />
      <Job
        label="Measure saved cases"
        run={async () => {
          const result = await gaps(
            policy.rule,
            (suites.get(recorder) ?? [])
              .filter(
                (t) => t.id === policy.id && t.revision === policy.revision,
              )
              .map((t) => t.input),
          );
          setMissing(result);
          return result;
        }}
      />
      {missing && options.assistant && (
        <>
          <Code
            title="Review request"
            value={{ question, rule: policy.rule }}
          />
          <Job
            label="Suggest business cases"
            run={() =>
              options.assistant!({ action: "Ask", question, rule: policy.rule })
            }
          />
        </>
      )}
    </>
  );
}
