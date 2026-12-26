import { computed } from "@angular/core";
import type { Signal } from "@angular/core";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
export function decisionSignal<T>(
  rule: RuleType<T>,
  input: Signal<CriteriaObject>,
) {
  const run = RuleEngine.getInstance().compile(rule);
  return computed(() => run(input()));
}
