import { RuleEngine, Operators } from "@usex/rule-engine";
import type { RuleType, CriteriaObject, Constraint } from "@usex/rule-engine";
const engine = RuleEngine.getInstance();
const comparisons = [
  Operators.Equals,
  Operators.NotEquals,
  Operators.GreaterThan,
  Operators.GreaterThanOrEquals,
  Operators.LessThan,
  Operators.LessThanOrEquals,
];
function flat(rule: RuleType) {
  const terms = !Array.isArray(rule.conditions) && rule.conditions.and;
  if (
    !RuleEngine.validate(rule).isValid ||
    !terms ||
    !terms.every(
      (n) =>
        "field" in n &&
        /^\w+$/.test(n.field) &&
        comparisons.includes(n.operator) &&
        !n.message &&
        ["number", "boolean", "string"].includes(typeof n.value) &&
        !String(n.value).includes("$."),
    )
  )
    throw new TypeError("Expected flat scalar conjunction");
  return terms as Constraint[];
}
export function rete(policies: Record<string, RuleType>) {
  const alpha = new Map<string, ReturnType<typeof engine.incremental>>();
  const joins = new Map<string, [string, string]>();
  const terminals = Object.entries(policies).map(([id, rule]) => {
    let prefix = "";
    for (const c of flat(rule)) {
      const key = JSON.stringify([c.field, c.operator, c.value]);
      if (!alpha.has(key))
        alpha.set(key, engine.incremental({ conditions: { and: [c] } }));
      const next = prefix + key;
      joins.set(next, [prefix, key]);
      prefix = next;
    }
    return { id, prefix };
  });
  return async (input: CriteriaObject) => {
    const memory = new Map([["", true]]);
    let evaluated = 0;
    for (const [key, run] of alpha) {
      const trace = await run(input);
      if (!trace.steps[0].reused) evaluated++;
      memory.set(key, trace.result.isPassed);
    }
    for (const [prefix, [left, right]] of joins)
      memory.set(prefix, !!memory.get(left) && !!memory.get(right));
    return {
      evaluated,
      matches: terminals.filter((t) => memory.get(t.prefix)).map((t) => t.id),
    };
  };
}

export function ruleIndex(policies: Record<string, RuleType>) {
  const buckets = new Map<string, Map<unknown, string[]>>();
  const always: string[] = [];
  for (const [id, rule] of Object.entries(policies)) {
    if (!RuleEngine.validate(rule).isValid) throw new TypeError("Invalid rule");
    let anchor: Constraint | undefined;
    try {
      anchor = flat(rule).find((c) => c.operator === Operators.Equals);
    } catch {
      /* Complex rules must remain candidates. */
    }
    if (!anchor) {
      always.push(id);
      continue;
    }
    const values = buckets.get(anchor.field) ?? new Map();
    values.set(anchor.value, [...(values.get(anchor.value) ?? []), id]);
    buckets.set(anchor.field, values);
  }
  return (input: CriteriaObject) => {
    const ids = new Set(always);
    for (const [field, values] of buckets)
      for (const id of values.get(input[field]) ?? []) ids.add(id);
    return [...ids];
  };
}
