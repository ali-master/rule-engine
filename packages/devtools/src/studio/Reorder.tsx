import type { StudioProps } from "./ui";
import type { RuleType } from "@usex/rule-engine";
import type { Run } from "../runtime";
import { canonical } from "./Duplicates";
import { simulate } from "../Playground";
import { json } from "../model";
import { Job } from "./ui";
export async function preview(rule: RuleType, rows: readonly Run[]) {
  const draft = structuredClone(rule);
  const g = draft.conditions;
  if (Array.isArray(g)) throw new TypeError("Choose a flat rule");
  const kind = "and" in g ? "and" : "or";
  const list = Reflect.get(g, kind) as {
    field: string;
    operator: string;
    value: unknown;
  }[];
  if (
    !list?.length ||
    !list.every(
      (c) =>
        c.field &&
        !c.field.startsWith("@") &&
        /^(equals|not-equals|greater-than|less-than)(-or-equals)?$/.test(
          c.operator,
        ) &&
        !String(c.value).startsWith("$") &&
        typeof c.value !== "object",
    )
  )
    throw new Error("Only independent literal comparisons");
  const cases = rows
    .filter((x) => x.input && !x.error && !x.overridden)
    .slice(-100);
  if (!cases.length) throw new Error("Capture inputs");
  const count = (i: number) =>
    cases.filter((r) =>
      r.trace.steps.some(
        (s) =>
          s.path === `$.conditions.${kind}[${i}]` &&
          s.isPassed === (kind === "or"),
      ),
    ).length;
  const order = list
    .map((c, i) => ({ c, n: count(i) }))
    .sort((a, b) => b.n - a.n);
  list.splice(0, list.length, ...order.map((x) => x.c));
  async function bench(def: RuleType) {
    const start = performance.now();
    const answers = [];
    for (let i = 0; i < 5; i++)
      for (const r of cases)
        answers.push((await simulate(json(def), json(r.input))).result);
    return { ms: performance.now() - start, answers };
  }
  const a = await bench(rule);
  const b = await bench(draft);
  if (canonical(a.answers) !== canonical(b.answers))
    throw new Error("Different results");
  return { cases: cases.length, baselineMs: a.ms, candidateMs: b.ms, draft };
}
export default function Reorder({ state, policy }: StudioProps) {
  return policy ? (
    <Job
      label="Benchmark verified draft"
      run={() =>
        preview(
          policy.rule,
          state.runs.filter(
            (r) => r.id === policy.id && r.revision === policy.revision,
          ),
        )
      }
    />
  ) : (
    <p>Select a rule</p>
  );
}
