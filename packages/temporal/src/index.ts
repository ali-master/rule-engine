import { ApplicationFailure } from "@temporalio/common";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
export function activities(policies: Record<string, RuleType>) {
  const compiled = new Map(
    Object.entries(policies).map(([id, rule]) => [
      id,
      RuleEngine.getInstance().compile(rule),
    ]),
  );
  return {
    async evaluatePolicy({ id, input }: { id: string; input: CriteriaObject }) {
      const run = compiled.get(id);
      if (!run || !input || typeof input !== "object" || Array.isArray(input))
        throw ApplicationFailure.nonRetryable(
          "Invalid policy request",
          "PolicyInputError",
        );
      return run(input);
    },
  };
}
