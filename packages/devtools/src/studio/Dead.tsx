import { useState } from "react";
import { sample } from "@usex/rule-engine-testing/browser";
import type { CriteriaObject } from "@usex/rule-engine";
import type { StudioProps } from "./ui";
import { Job } from "./ui";
import { simulate } from "../Playground";
import { json } from "../model";
import type { Policy } from "../runtime";
export function domain(raw: string) {
  const obj = JSON.parse(raw);
  if (!obj || typeof obj !== "object" || Array.isArray(obj))
    throw new Error("Enter an object of arrays");
  let rows: CriteriaObject[] = [{}];
  for (const [field, values] of Object.entries(obj)) {
    if (
      !Array.isArray(values) ||
      !values.length ||
      rows.length * values.length > 1000
    )
      throw new Error("Use 1–1,000 combinations");
    rows = rows.flatMap((row) => values.map((v) => sample(row, field, v)));
  }
  return rows;
}
export async function study(p: Policy, inputs: CriteriaObject[]) {
  const traces = [];
  const raw = json(p.rule);
  for (const input of inputs) traces.push(await simulate(raw, json(input)));
  return traces;
}
export async function dead(p: Policy, inputs: CriteriaObject[]) {
  try {
    const rows = await study(p, inputs);
    return rows.some((t) => t.result.isPassed) ? "Reachable" : "Never matched";
  } catch {
    return "Inconclusive";
  }
}
export function Domains({
  run,
}: {
  run: (inputs: CriteriaObject[]) => unknown;
}) {
  const [raw, setRaw] = useState(
    '{"total":[0,75,100,180],"local":[true,false],"member":[true,false]}',
  );
  return (
    <>
      <p>Finite domains · conclusions apply to these inputs only</p>
      <textarea
        value={raw}
        aria-label="Field domains"
        onChange={(e) => setRaw(e.target.value)}
      />
      <Job key={raw} label="Analyze domain" run={() => run(domain(raw))} />
    </>
  );
}
export default function Dead({ state }: StudioProps) {
  return (
    <Domains
      run={async (inputs) => {
        const report = [];
        for (const p of state.policies)
          report.push({ id: p.id, status: await dead(p, inputs) });
        return report;
      }}
    />
  );
}
