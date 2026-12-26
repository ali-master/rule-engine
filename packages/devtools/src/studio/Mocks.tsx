import { useState } from "react";
import { RuleEngine, Evaluator } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
import type { StudioProps } from "./ui";
import { Job } from "./ui";
import { json } from "../model";
export async function mocked(rule: RuleType, data: string, raw: string) {
  const input = JSON.parse(data);
  const facts = JSON.parse(raw);
  if (
    !RuleEngine.validate(rule).isValid ||
    [input, facts].some((v) => !v || typeof v !== "object" || Array.isArray(v))
  )
    throw new Error("Supply two objects and a valid rule");
  return new Evaluator().trace(
    rule,
    input,
    true,
    Object.fromEntries(Object.entries(facts).map(([k, v]) => [k, () => v])),
  );
}
export default function Mocks({ run, policy }: StudioProps) {
  const [raw, setRaw] = useState("{}");
  const [data, setData] = useState(() => json(run?.input ?? {}));
  return policy ? (
    <>
      <div className="drafts">
        <label>
          Input
          <textarea value={data} onChange={(e) => setData(e.target.value)} />
        </label>
        <label>
          Provider responses
          <textarea value={raw} onChange={(e) => setRaw(e.target.value)} />
        </label>
      </div>
      <Job label="Run with mocks" run={() => mocked(policy.rule, data, raw)} />
    </>
  ) : null;
}
