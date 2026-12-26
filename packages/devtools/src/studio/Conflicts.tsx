import { detectConflicts } from "@usex/rule-engine";
import type { CriteriaObject } from "@usex/rule-engine";
import { canonical } from "./Duplicates";
import { study, Domains } from "./Dead";
import type { StudioProps } from "./ui";
import type { Policy } from "../runtime";
export async function conflicts(
  policies: readonly Policy[],
  inputs: CriteriaObject[],
) {
  const rows = [];
  for (const p of policies)
    rows.push({
      id: p.id,
      issues: detectConflicts(p.rule),
      results: (await study(p, inputs)).map((t) => t.result),
    });
  const pairs = [];
  for (const [i, a] of rows.entries())
    for (const b of rows.slice(0, i)) {
      const common = a.results.flatMap((v, j) =>
        v.isPassed && b.results[j].isPassed ? [j] : [],
      );
      const conflict = common.find(
        (j) => canonical(a.results[j]) !== canonical(b.results[j]),
      );
      if (conflict !== undefined)
        pairs.push({
          a: a.id,
          b: b.id,
          kind: "Different outputs",
          witness: inputs[conflict],
        });
      else if (
        !common.length &&
        [a, b].every((row) => row.results.some((v) => v.isPassed))
      )
        pairs.push({ a: a.id, b: b.id, kind: "Mutually exclusive" });
    }
  return { structural: rows.map(({ id, issues }) => ({ id, issues })), pairs };
}
export default function Conflicts({ state }: StudioProps) {
  return <Domains run={(inputs) => conflicts(state.policies, inputs)} />;
}
