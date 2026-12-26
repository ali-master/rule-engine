import { checks } from "@usex/rule-engine-testing/browser";
import type { CriteriaObject } from "@usex/rule-engine";
import { study, Domains } from "./Dead";
import type { Policy } from "../runtime";
import type { StudioProps } from "./ui";
export async function unreachable(p: Policy, inputs: CriteriaObject[]) {
  const { groups, leaves } = checks(p.rule);
  const seen = new Set();
  const passed = new Set();
  for (const trace of await study(p, inputs))
    for (const s of trace.steps) {
      seen.add(s.path);
      if (s.isPassed) passed.add(s.path);
    }
  return [...groups, ...leaves.map((c) => c.path)]
    .filter((k) => !passed.has(k))
    .map((path) => ({
      path,
      reason: seen.has(path) ? "Never true" : "Never visited",
    }));
}
export default function Unreachable({ policy }: StudioProps) {
  return policy ? (
    <Domains run={(inputs) => unreachable(policy, inputs)} />
  ) : (
    <p>Select a rule</p>
  );
}
