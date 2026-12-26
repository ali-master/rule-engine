import { useState } from "react";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import { simulate, changes } from "../Playground";
import { json } from "../model";
import type { StudioProps } from "./ui";
import { Job } from "./ui";
export async function alternatives(
  rule: RuleType,
  seed: CriteriaObject,
  inputs: unknown,
) {
  if (!Array.isArray(inputs) || inputs.length > 100)
    throw new Error("Supply up to 100 inputs");
  return Promise.all(
    inputs.map(async (input, i) => {
      try {
        const t = await simulate(json(rule), json(input));
        return {
          scenario: i + 1,
          changes: changes(seed, input),
          decision: t.result,
          path: t.steps.map((s) => (s.isPassed ? "✓ " : "× ") + s.path),
        };
      } catch (e) {
        return { scenario: i + 1, error: String(e) };
      }
    }),
  );
}
export default function Alternatives({ policy, run }: StudioProps) {
  const seed = run?.input ?? {};
  const [raw, setRaw] = useState(() => json([seed, seed]));
  return policy ? (
    <>
      <textarea
        aria-label="Possible futures"
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
      />
      <Job
        label="Compare timelines"
        run={() => alternatives(policy.rule, seed, JSON.parse(raw))}
      />
    </>
  ) : (
    <p>Select a policy</p>
  );
}
