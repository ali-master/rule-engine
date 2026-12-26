import { RuleEngine, Operators } from "@usex/rule-engine";
import type {
  RuleType,
  CriteriaObject,
  Constraint,
  Condition,
} from "@usex/rule-engine";
const engine = RuleEngine.getInstance();
type Node = Condition | Constraint;
function routes(rule: RuleType) {
  if (!RuleEngine.validate(rule).isValid) throw new TypeError("Invalid rule");
  return Array.isArray(rule.conditions) ? rule.conditions : [rule.conditions];
}
function gate(c: Condition) {
  return c.and ? "and" : c.or ? "or" : "none";
}
const simple = new Set([
  Operators.Equals,
  Operators.NotEquals,
  Operators.GreaterThan,
  Operators.LessThan,
  Operators.GreaterThanOrEquals,
  Operators.LessThanOrEquals,
]);
function fields(c: Constraint) {
  return [
    c.field,
    ...(typeof c.value === "string" && c.value.startsWith("$.")
      ? [c.value.slice(2)]
      : []),
  ];
}
// The evaluator can select a nested result from the last visited child.
function nestedResult(group: Condition): boolean {
  return group[gate(group)]!.some(
    (child) =>
      !("field" in child) &&
      (!!group.result || !!child.result || nestedResult(child)),
  );
}
export async function partial(rule: RuleType, known: CriteriaObject) {
  function knownCheck(node: Node): boolean {
    if (!("field" in node)) return node[gate(node)]!.every(knownCheck);
    return (
      simple.has(node.operator) &&
      fields(node).every((k) => /^\w+$/.test(k) && Object.hasOwn(known, k))
    );
  }
  async function fold(node: Node): Promise<Node | boolean> {
    if ("field" in node) {
      if (!knownCheck(node)) return node;
      return (await engine.trace({ conditions: { and: [node] } }, known)).result
        .isPassed;
    }
    const key = gate(node);
    const children: Node[] = [];
    for (const item of node[key]!) {
      const v = await fold(item);
      if (typeof v !== "boolean") children.push(v);
      else if (v !== (key === "and")) return key === "or";
    }
    return children.length ? { ...node, [key]: children } : key !== "or";
  }
  const remainingConditions: Condition[] = [];
  for (const group of routes(structuredClone(rule))) {
    const value = await fold(group);
    if (value === false) continue;
    if (nestedResult(group)) {
      if (value === true && !remainingConditions.length && knownCheck(group)) {
        const { value: decision, message } = (
          await engine.trace({ conditions: group }, known)
        ).result;
        return {
          status: "passed" as const,
          remainingConditions,
          result: { value: decision, message },
        };
      }
      remainingConditions.push(group);
      if (value === true) break;
      continue;
    }
    if (value === true) {
      if (!remainingConditions.length)
        return {
          status: "passed" as const,
          remainingConditions,
          result: group.result ?? { value: true },
        };
      remainingConditions.push(group);
      break;
    }
    remainingConditions.push(value as Condition);
  }
  return remainingConditions.length
    ? {
        status: "pending" as const,
        remainingConditions,
        residualRule: { ...rule, conditions: remainingConditions },
      }
    : {
        status: "failed" as const,
        remainingConditions,
        result: rule.default ?? { value: false },
      };
}

export async function specialize(rule: RuleType, bindings: CriteriaObject) {
  const fixed = structuredClone(bindings);
  const plan = await partial(structuredClone(rule), fixed);
  const run = plan.residualRule ? engine.compile(plan.residualRule) : undefined;
  return async (input: CriteriaObject) => {
    if (
      Object.keys(fixed).some(
        (k) => Object.hasOwn(input, k) && !Object.is(input[k], fixed[k]),
      )
    )
      throw new Error("Cannot override binding");
    if (run) return run({ ...input, ...fixed });
    return {
      ...structuredClone(plan.result),
      isPassed: plan.status === "passed",
    };
  };
}

export type Domains = Record<string, readonly unknown[]>;
function* candidates(domains: Domains, limit: number) {
  const entries = Object.entries(domains);
  const count = entries.reduce((n, [, values]) => n * values.length, 1);
  if (
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    entries.some(([, v]) => !v.length) ||
    count > limit
  )
    throw new RangeError("Invalid or oversized domain");
  for (let i = 0; i < count; i++) {
    let offset = i;
    yield Object.fromEntries(
      entries.map(([k, v]) => {
        const value = v[offset % v.length];
        offset = Math.floor(offset / v.length);
        return [k, value];
      }),
    );
  }
}
export async function solve(rule: RuleType, domains: Domains, limit = 10000) {
  const run = engine.compile(rule);
  for (const input of candidates(domains, limit))
    if ((await run(input)).isPassed) return input;
  return null;
}

export async function equivalent(
  a: RuleType,
  b: RuleType,
  domains: Domains,
  limit = 10000,
) {
  const left = engine.compile(a);
  const right = engine.compile(b);
  for (const input of candidates(domains, limit)) {
    const l = await left(input);
    const r = await right(input);
    if (
      l.isPassed !== r.isPassed ||
      JSON.stringify(l.value) !== JSON.stringify(r.value)
    )
      return { equivalent: false, input, left: l, right: r };
  }
  return { equivalent: true };
}

export function simplify(rule: RuleType): RuleType {
  function visit(group: Condition): Condition {
    if (nestedResult(group)) return group;
    const key = gate(group);
    const nodes = group[key]!.flatMap<Node>((item) => {
      if ("field" in item) return [item];
      const child = visit(item);
      return key !== "none" && !child.result && child[key]
        ? child[key]!
        : [child];
    });
    const unique = new Map(nodes.map((n) => [JSON.stringify(n), n]));
    const dual = key === "and" ? "or" : "and";
    return {
      ...group,
      [key]: [...unique.values()].filter(
        (n) =>
          key === "none" ||
          "field" in n ||
          !n[dual]?.some((c) => unique.has(JSON.stringify(c))),
      ),
    };
  }
  const groups = routes(structuredClone(rule)).map(visit);
  return {
    ...rule,
    conditions: Array.isArray(rule.conditions) ? groups : groups[0],
  };
}

function dependencies(groups: Condition[]) {
  const keys = new Set<string>();
  function walk(n: Node) {
    if ("field" in n) fields(n).forEach((k) => keys.add(k));
    else n[gate(n)]!.forEach(walk);
  }
  groups.forEach(walk);
  return [...keys];
}
export async function missingFacts(rule: RuleType, input: CriteriaObject) {
  return dependencies((await partial(rule, input)).remainingConditions).filter(
    (k) => !Object.hasOwn(input, k),
  );
}

export function confidence(
  rule: RuleType,
  input: CriteriaObject,
  quality: Record<string, number> = {},
) {
  const keys = dependencies(routes(rule));
  let present = 0;
  let sum = 0;
  for (const key of keys) {
    if (!Object.hasOwn(input, key) || input[key] === undefined) continue;
    const weight = Object.hasOwn(quality, key) ? quality[key] : 1;
    if (!Number.isFinite(weight) || weight < 0 || weight > 1)
      throw new RangeError("Invalid quality");
    present++;
    sum += weight;
  }
  return { completeness: present / keys.length, score: sum / keys.length };
}
