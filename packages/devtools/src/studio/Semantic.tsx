import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import type { StudioProps } from "./ui";
import { Domains } from "./Dead";
import { Candidate } from "./VisualDiff";
import { canonical } from "./Duplicates";
import { simulate } from "../Playground";
import { json } from "../model";
export async function compare(a: RuleType, b: RuleType, input: CriteriaObject) {
  const data = json(input);
  const [left, right] = await Promise.all([
    simulate(json(a), data),
    simulate(json(b), data),
  ]);
  return {
    input,
    before: left.result,
    after: right.result,
    changed: canonical(left.result) !== canonical(right.result),
  };
}
export async function differences(
  a: RuleType,
  b: RuleType,
  inputs: CriteriaObject[],
) {
  const found = [];
  for (const input of inputs) {
    const row = await compare(a, b, input);
    if (row.changed) found.push(row);
  }
  return {
    checked: inputs.length,
    changed: found.length,
    witnesses: found.slice(0, 25),
  };
}
export default function Semantic({ policy }: StudioProps) {
  return (
    <Candidate policy={policy}>
      {(p, next) => (
        <Domains run={(inputs) => differences(p.rule, next, inputs)} />
      )}
    </Candidate>
  );
}
