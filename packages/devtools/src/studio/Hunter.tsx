import type { StudioProps } from "./ui";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import { sample, checks } from "@usex/rule-engine-testing/browser";
import { canonical } from "./Duplicates";
import { simulate } from "../Playground";
import { json } from "../model";
import { useState } from "react";
import { Job } from "./ui";
export async function hunt(
  rule: RuleType,
  input: CriteriaObject,
  goal: string,
) {
  const findings = [];
  let tried = 0;
  for (const { check } of checks(rule).leaves) {
    const v = check.value;
    for (const value of [
      null,
      false,
      true,
      "",
      v,
      ...(typeof v === "number" ? [v - 1, v + 1, String(v)] : [0]),
    ]) {
      if (tried >= 128) return { tried, findings };
      tried++;
      try {
        const candidate = sample(input, check.field, value);
        const read = async () =>
          (await simulate(json(rule), json(candidate))).result;
        const a = await read();
        const b = await read();
        if (
          canonical(a) !== canonical(b) ||
          (goal !== "Repeatable" && a.isPassed !== (goal === "Always pass"))
        )
          findings.push({ candidate, a, b });
      } catch (e) {
        findings.push({ field: check.field, value, error: String(e) });
      }
    }
  }
  return { tried, findings };
}
export default function Hunter({ run }: StudioProps) {
  const [goal, setGoal] = useState("Repeatable");
  return run?.input ? (
    <>
      <div className="tools">
        {["Repeatable", "Always pass", "Always fail"].map((x) => (
          <button key={x} aria-pressed={goal === x} onClick={() => setGoal(x)}>
            {x}
          </button>
        ))}
      </div>
      <Job
        label="Probe boundaries"
        run={() => hunt(run.rule, run.input!, goal)}
      />
    </>
  ) : (
    <p>Capture inputs first</p>
  );
}
