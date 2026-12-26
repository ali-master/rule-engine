import type { RuleType } from "@root/types";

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
