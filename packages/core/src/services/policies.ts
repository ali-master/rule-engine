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
