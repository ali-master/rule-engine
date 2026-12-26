import type { ExecutionTrace, CriteriaObject } from "@usex/rule-engine";
import { study, Domains } from "./Dead";
import type { Policy } from "../runtime";
import type { StudioProps } from "./ui";
export async function guide(
  p: Policy,
  baseline: ExecutionTrace[],
  inputs: CriteriaObject[],
) {
  const keys = (t: ExecutionTrace) =>
    t.steps.map((s) => `${s.path}=${s.isPassed}`);
  const seen = new Set(baseline.flatMap(keys));
  const pool = (await study(p, inputs)).map((t, i) => ({
    input: inputs[i],
    expected: t.result,
    paths: keys(t),
  }));
  const cases = [];
  while (pool.length) {
    const missing = (item: (typeof pool)[number]) =>
      item.paths.filter((k) => !seen.has(k));
    const best = pool
      .map(missing)
      .reduce((a, v, i, arr) => (v.length > arr[a].length ? i : a), 0);
    const item = pool.splice(best, 1)[0];
    const added = missing(item);
    if (!added.length) break;
    cases.push({ ...item, added });
    for (const key of added) seen.add(key);
  }
  return cases;
}
export default function Guided({ policy, state }: StudioProps) {
  return policy ? (
    <Domains
      run={(inputs) =>
        guide(
          policy,
          state.runs
            .filter(
              (r) =>
                !r.error &&
                r.id === policy.id &&
                r.revision === policy.revision,
            )
            .map((r) => r.trace),
          inputs,
        )
      }
    />
  ) : (
    <p>Select a rule</p>
  );
}
