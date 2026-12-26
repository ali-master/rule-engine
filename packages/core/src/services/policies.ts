import type {
  RuleType,
  EvaluationResult,
  CriteriaObject,
  Constraint,
  Condition,
} from "@root/types";

import { RuleEngine } from "./rule-engine";

import { Operators } from "@root/enums";

import { operatorRegistry } from "@root/operators/registry";
import {
  NotEqualsOperator,
  LessThanOrEqualsOperator,
  LessThanOperator,
  GreaterThanOrEqualsOperator,
  GreaterThanOperator,
  EqualsOperator,
} from "@root/operators/implementations/comparison";
import { detectConflicts } from "./conflicts";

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
export async function counterfactual(rule: RuleType, input: CriteriaObject) {
  if (Array.isArray(rule.conditions) || !rule.conditions.and)
    throw new Error("Expected one AND group");
  const bounds = new Map<string, { low: number; high: number }>();
  for (const check of rule.conditions.and) {
    if (
      !("field" in check) ||
      typeof check.value !== "number" ||
      !Number.isSafeInteger(check.value)
    )
      throw new Error("Expected integer comparisons");
    const field = check.field.replace(/^\$\./, "");
    if (
      !/^\w+$/.test(field) ||
      !Object.hasOwn(input, field) ||
      !Number.isSafeInteger(input[field])
    )
      throw new Error("Expected a top-level integer input");
    const interval = bounds.get(field) ?? {
      low: Number.MIN_SAFE_INTEGER,
      high: Number.MAX_SAFE_INTEGER,
    };
    switch (check.operator) {
      case Operators.Equals:
        interval.low = Math.max(check.value, interval.low);
        interval.high = Math.min(check.value, interval.high);
        break;
      case Operators.GreaterThan:
      case Operators.GreaterThanOrEquals:
        interval.low = Math.max(
          interval.low,
          check.value + Number(check.operator === Operators.GreaterThan),
        );
        break;
      case Operators.LessThan:
      case Operators.LessThanOrEquals:
        interval.high = Math.min(
          interval.high,
          check.value - Number(check.operator === Operators.LessThan),
        );
        break;
      default:
        throw new Error("Unsupported comparison");
    }
    bounds.set(field, interval);
  }
  const candidate = { ...input };
  const changes = [];
  for (const [field, { low, high }] of bounds) {
    if (low > high) return null;
    const from = input[field];
    const to = Math.min(high, Math.max(low, from));
    if (from !== to) {
      changes.push({ field, from, to });
      candidate[field] = to;
    }
  }
  const { result } = await RuleEngine.getInstance().trace(rule, candidate);
  return result.isPassed ? { changes, candidate, result } : null;
}
const comparable = new Map<string, Function>([
  [Operators.Equals, EqualsOperator],
  [Operators.NotEquals, NotEqualsOperator],
  [Operators.GreaterThan, GreaterThanOperator],
  [Operators.LessThan, LessThanOperator],
  [Operators.GreaterThanOrEquals, GreaterThanOrEqualsOperator],
  [Operators.LessThanOrEquals, LessThanOrEqualsOperator],
]);
export function optimizeRule(rule: RuleType) {
  const validation = RuleEngine.validate(rule);
  if (!validation.isValid) throw validation;
  const draft = structuredClone(rule);
  let removed = 0;
  function safe(check: Constraint) {
    const expected = comparable.get(check.operator);
    return (
      expected &&
      operatorRegistry.get(check.operator)?.constructor === expected &&
      /^\w+$/.test(check.field) &&
      !check.message &&
      !check.note &&
      ((typeof check.value === "number" && Number.isFinite(check.value)) ||
        typeof check.value === "boolean" ||
        (typeof check.value === "string" && !check.value.includes("$.")))
    );
  }
  function visit(group: Condition) {
    for (const gate of ["and", "or", "none"] as const) {
      const children = group[gate];
      if (!children) continue;
      group[gate] = children.filter((child, index) => {
        if (!("field" in child)) {
          visit(child);
          return true;
        }
        const prior = children[index - 1];
        if (
          prior &&
          "field" in prior &&
          safe(child) &&
          safe(prior) &&
          prior.operator === child.operator &&
          prior.field === child.field &&
          prior.value === child.value
        ) {
          removed++;
          return false;
        }
        return true;
      });
    }
  }
  const routes = Array.isArray(draft.conditions)
    ? draft.conditions
    : [draft.conditions];
  routes.forEach(visit);
  return { rule: draft, removed, findings: detectConflicts(draft) };
}
