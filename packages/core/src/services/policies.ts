import type { RuleType, EvaluationResult, CriteriaObject } from "@root/types";

import { RuleEngine } from "./rule-engine";

export function prioritize<T>(
  rule: RuleType<T>,
  priorities: readonly number[],
): RuleType<T> {
  const routes = Array.isArray(rule.conditions)
    ? rule.conditions
    : [rule.conditions];
  if (
    routes.length !== priorities.length ||
    priorities.some((p) => !Number.isFinite(p))
  )
    throw new RangeError("Provide a finite priority for each route");
  return {
    ...rule,
    conditions: routes
      .map((route, index) => ({ route, priority: priorities[index]! }))
      .sort((a, b) => b.priority - a.priority)
      .map((entry) => entry.route),
  };
}

export async function decide<T>(
  rule: RuleType<T>,
  input: CriteriaObject,
  strategy:
    | "first"
    | "all"
    | "collect"
    | ((result: EvaluationResult<T>) => number) = "first",
) {
  const engine = RuleEngine.getInstance();
  if (strategy === "first") return (await engine.trace<T>(rule, input)).result;
  const { matches, fallback } = await engine.matches<T>(rule, input);
  if (strategy === "all") return matches;
  if (strategy === "collect") return matches.map((item) => item.value);
  let best = fallback;
  let high = -Infinity;
  for (const match of matches) {
    const rank = strategy(match);
    if (!Number.isFinite(rank)) throw new RangeError("Invalid rank");
    if (rank > high) {
      high = rank;
      best = match;
    }
  }
  return best;
}

export async function chainRules(
  rules: readonly RuleType[],
  input: CriteriaObject,
) {
  const results: EvaluationResult[] = [];
  for (const rule of rules) {
    const criteria = results.length
      ? { ...input, previous: results.at(-1) }
      : input;
    const { result } = await RuleEngine.getInstance().trace(rule, criteria);
    results.push(result);
  }
  return results;
}

export function expandRules(
  template: unknown,
  definitions: Readonly<Record<string, unknown>>,
): RuleType {
  let budget = 10000;
  function expand(node: unknown, ancestors: string[], depth = 0): unknown {
    if (--budget < 0 || depth > 100)
      throw new RangeError("Expansion limit exceeded");
    if (!node || typeof node !== "object") throw new Error("Invalid node");
    if ("$ref" in node) {
      const key = node.$ref;
      if (
        typeof key !== "string" ||
        !Object.hasOwn(definitions, key) ||
        Object.keys(node).length !== 1
      )
        throw new Error("Invalid reference");
      if (ancestors.includes(key)) throw new Error("Circular reference");
      return expand(definitions[key], [...ancestors, key], depth + 1);
    }
    const copy = { ...node } as Record<string, unknown>;
    for (const gate of ["and", "or", "none", "conditions"]) {
      const children = copy[gate];
      if (children === undefined) continue;
      copy[gate] = Array.isArray(children)
        ? children.map((child) => expand(child, ancestors, depth + 1))
        : expand(children, ancestors, depth + 1);
    }
    return copy;
  }
  const rule = structuredClone(expand(template, []) as RuleType);
  if (!RuleEngine.validate(rule).isValid)
    throw new Error("Invalid expanded rule");
  return rule;
}

export async function scoreRules(
  items: readonly { rule: RuleType; weight: number }[],
  input: CriteriaObject,
) {
  if (items.some((i) => !Number.isFinite(i.weight)))
    throw new RangeError("Invalid weight");
  let score = 0;
  const contributions = [];
  for (const { rule, weight } of items) {
    const { result } = await RuleEngine.getInstance().trace(rule, input);
    const points = result.isPassed ? weight : 0;
    score += points;
    if (!Number.isFinite(score)) throw new RangeError("Score overflow");
    contributions.push({ points, result });
  }
  return { score, contributions };
}

export async function evaluateWindow(
  rule: RuleType,
  input: CriteriaObject,
  events: readonly { at: number; data: CriteriaObject }[],
  options: { now: number; duration: number; where?: RuleType },
) {
  const { now, duration, where } = options;
  if (
    !Number.isFinite(now) ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    events.some((event) => !Number.isFinite(event.at))
  )
    throw new RangeError("Invalid event window");
  const selected = [];
  for (const event of events) {
    if (event.at <= now - duration || event.at > now) continue;
    if (
      where &&
      !(await RuleEngine.getInstance().trace(where, event.data)).result.isPassed
    )
      continue;
    selected.push(event);
  }
  return RuleEngine.getInstance().trace(rule, {
    ...input,
    window: { events: selected, count: selected.length },
  });
}

export async function evaluateComputed(
  rule: RuleType,
  input: CriteriaObject,
  fields: Readonly<Record<string, (data: Readonly<CriteriaObject>) => unknown>>,
) {
  const computed = Object.create(null) as CriteriaObject;
  for (const [name, calculate] of Object.entries(fields)) {
    computed[name] = await calculate({ ...input, computed: { ...computed } });
  }
  return RuleEngine.getInstance().trace(rule, { ...input, computed });
}

export function evaluateScheduled(
  rule: RuleType,
  input: CriteriaObject,
  schedule: { start?: number; end?: number; enabled?: boolean },
  now = Date.now(),
) {
  const { start, end, enabled = true } = schedule;
  if (
    !Number.isFinite(now) ||
    (start !== undefined && !Number.isFinite(start)) ||
    (end !== undefined && !Number.isFinite(end)) ||
    (start !== undefined && end !== undefined && start >= end)
  )
    throw new RangeError("Invalid schedule");
  if (
    !enabled ||
    (start !== undefined && now < start) ||
    (end !== undefined && now >= end)
  )
    return Promise.resolve(null);
  return RuleEngine.getInstance().trace(rule, input);
}
