import type { StudioProps } from "./ui";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import { RuleEngine } from "@usex/rule-engine";
import { canonical } from "./Duplicates";
import { Code } from "../Explorer";
import { simulate, changes } from "../Playground";
import { json } from "../model";
import { useState } from "react";
import { Job } from "./ui";
import { download } from "./Share";
export async function compareFix(
  rule: RuleType,
  draft: RuleType,
  inputs: CriteriaObject[],
) {
  if (!RuleEngine.validate(draft).isValid) throw new Error("Invalid candidate");
  const rows = [];
  for (const data of inputs.slice(-50)) {
    const a = (await simulate(json(rule), json(data))).result;
    const b = (await simulate(json(draft), json(data))).result;
    rows.push({ before: a, after: b, changed: canonical(a) !== canonical(b) });
  }
  return { diff: changes(rule, draft), rows };
}
export default function FixPreview({ options, state, policy }: StudioProps) {
  const [goal, setGoal] = useState("");
  const [draft, setDraft] = useState<RuleType>();
  if (!policy || !options.assistant) return <p>Select a rule</p>;
  return (
    <>
      <Code title="Review rule" value={policy.rule} />
      <textarea
        aria-label="Correction"
        value={goal}
        onChange={(e) => setGoal(e.target.value)}
      />
      {!draft ? (
        <Job
          label="Propose fix"
          run={async () => {
            const a = await options.assistant!({
              action: "Ask",
              rule: policy.rule,
              question: `Return a corrected draft. ${goal}`,
            });
            const next = (a as { draft?: RuleType })?.draft;
            if (!next || !RuleEngine.validate(next).isValid)
              throw new Error("No valid draft");
            setDraft(next);
          }}
        />
      ) : (
        <>
          <Code title="Proposed rule" value={draft} />
          <Code title="Diff" value={changes(policy.rule, draft)} />
          <Job
            label="Compare outcomes"
            run={() =>
              compareFix(
                policy.rule,
                draft,
                state.runs
                  .filter(
                    (r) =>
                      r.id === policy.id &&
                      r.revision === policy.revision &&
                      r.input,
                  )
                  .map((r) => r.input!),
              )
            }
          />
          <Job
            label="Suggest tests"
            run={() =>
              options.assistant!({ action: "Suggest tests", rule: draft })
            }
          />
          <div className="tools">
            <button onClick={() => download(json(draft), "candidate.json")}>
              Accept copy
            </button>
            <button onClick={() => setDraft(undefined)}>Reject</button>
          </div>
        </>
      )}
    </>
  );
}
