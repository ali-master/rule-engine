import { study, Domains } from "./Dead";
import type { Policy } from "../runtime";
import type { StudioProps } from "./ui";
import type { CriteriaObject } from "@usex/rule-engine";
export function canonical(value: unknown) {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );
}
export async function duplicates(
  policies: readonly Policy[],
  inputs: CriteriaObject[],
) {
  const groups = new Map<string, string[]>();
  for (const p of policies) {
    const key = canonical((await study(p, inputs)).map((t) => t.result));
    groups.set(key, [...(groups.get(key) ?? []), p.id]);
  }
  return [...groups.values()].filter((g) => g.length > 1);
}
export default function Duplicates({ state }: StudioProps) {
  return <Domains run={(inputs) => duplicates(state.policies, inputs)} />;
}
