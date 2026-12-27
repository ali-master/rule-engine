import type { StudioProps } from "./ui";
import type { RuleType } from "@usex/rule-engine";
import type { Run } from "../runtime";
import { checks } from "@usex/rule-engine-testing/browser";
import { canonical } from "./Duplicates";
import { Job } from "./ui";
export function suspicious(rule: RuleType, row?: Run) {
  const seen = new Set();
  const results = [];
  for (const { path, check } of checks(rule).leaves) {
    const key = canonical(check);
    const v = check.value;
    const a = row?.trace.steps.find((s) => s.path === path)?.actual;
    if (seen.has(key)) results.push({ path, reason: "Repeated comparison" });
    seen.add(key);
    if (
      Array.isArray(v) &&
      String(check.operator).includes("between") &&
      typeof v[0] === "number" &&
      typeof v[1] === "number" &&
      v[0] > v[1]
    )
      results.push({ path, reason: "Inverted bounds" });
    if (
      a != null &&
      v != null &&
      ["equals", "not-equals"].includes(check.operator) &&
      typeof a !== typeof v &&
      !String(v).startsWith("$.")
    )
      results.push({ path, reason: "Different operand types" });
  }
  return results;
}
export default function Suspicious({ policy, run }: StudioProps) {
  return policy ? (
    <Job label="Scan conditions" run={() => suspicious(policy.rule, run)} />
  ) : (
    <p>Select a rule</p>
  );
}
