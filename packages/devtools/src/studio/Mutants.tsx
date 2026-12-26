import { Operators as O } from "@usex/rule-engine";
import { checks } from "@usex/rule-engine-testing/browser";
import type { Policy } from "../runtime";
import { suites } from "./Record";
import type { Case } from "./Record";
import { execute } from "./Runner";
import type { StudioProps } from "./ui";
import { Job } from "./ui";
const opposites = new Map([
  [O.Equals, O.NotEquals],
  [O.NotEquals, O.Equals],
  [O.GreaterThan, O.LessThanOrEquals],
  [O.GreaterThanOrEquals, O.LessThan],
  [O.LessThan, O.GreaterThanOrEquals],
  [O.LessThanOrEquals, O.GreaterThan],
]);
export async function mutants(p: Policy, cases: Case[]) {
  const tests = cases.filter((t) => t.id === p.id && t.revision === p.revision);
  if (!tests.length) throw new Error("Save a test for this revision");
  for (const t of tests)
    if (!(await execute(t, p.rule)).passed)
      throw new Error(`Baseline failed · ${t.name}`);
  const rows = [];
  for (const [i, { check, path }] of checks(p.rule).leaves.entries()) {
    const operator = opposites.get(check.operator as O);
    for (const change of [
      ...(operator ? [{ operator }] : []),
      ...(typeof check.value === "number" ? [{ value: check.value + 1 }] : []),
    ]) {
      const draft = structuredClone(p.rule);
      Object.assign(checks(draft).leaves[i].check, change);
      let status = "Survived";
      for (const t of tests) {
        const result = await execute(t, draft);
        if (!result.passed) {
          status = result.error ? "Invalid" : "Killed";
          break;
        }
      }
      rows.push({ path, change, status });
    }
  }
  const valid = rows.filter((r) => r.status !== "Invalid");
  return {
    score: valid.length
      ? (100 * valid.filter((r) => r.status === "Killed").length) / valid.length
      : null,
    rows,
  };
}
export default function Mutants({ policy, recorder }: StudioProps) {
  return policy ? (
    <Job
      label="Test mutations"
      run={() => mutants(policy, suites.get(recorder) ?? [])}
    />
  ) : (
    <p>Select a rule</p>
  );
}
