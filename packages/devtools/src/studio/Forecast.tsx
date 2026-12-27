import type { StudioProps } from "./ui";
import type { RuleType } from "@usex/rule-engine";
import type { Run } from "../runtime";
import { simulate } from "../Playground";
import { json } from "../model";
import { useState } from "react";
import { Job } from "./ui";
import { Candidate } from "./VisualDiff";
import { readField, kpi } from "./ImpactKpi";
export async function forecast(
  rows: readonly Run[],
  draft: RuleType,
  field: string,
  rate: number,
) {
  const before = [];
  const after = [];
  for (const x of rows.slice(-500)) {
    if (
      x.error ||
      x.overridden ||
      !x.input ||
      typeof readField(x.input, field) !== "number" ||
      json(x.input).includes("[Redacted]")
    )
      continue;
    try {
      const trace = await simulate(json(draft), json(x.input));
      before.push(x);
      after.push({ ...x, trace });
    } catch {
      continue;
    }
  }
  const a = kpi(before, field, rate, 0);
  const b = kpi(after, field, rate, 0);
  return {
    compared: before.length,
    skipped: Math.min(500, rows.length) - before.length,
    oldCost: a.total,
    newCost: b.total,
    delta: b.total - a.total,
    before: a,
    after: b,
  };
}
export default function Forecast({ policy, state }: StudioProps) {
  const [field, setField] = useState("total");
  const [rate, setRate] = useState(0.15);
  return (
    <Candidate policy={policy}>
      {(p, draft) => (
        <>
          <div className="tools">
            <label>
              Amount field
              <input value={field} onChange={(e) => setField(e.target.value)} />
            </label>
            <label>
              Rate
              <input
                type="number"
                step={0.01}
                value={rate}
                onChange={(e) => setRate(+e.target.value)}
              />
            </label>
          </div>
          <Job
            label="Compare business impact"
            run={() =>
              forecast(
                state.runs.filter((r) => r.id === p.id),
                draft,
                field,
                rate,
              )
            }
          />
        </>
      )}
    </Candidate>
  );
}
