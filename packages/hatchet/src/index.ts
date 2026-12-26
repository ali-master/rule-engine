import type { Hatchet } from "@hatchet-dev/typescript-sdk";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
export function policyTask(
  client: Pick<Hatchet, "task">,
  name: string,
  rule: RuleType,
) {
  if (!name.trim()) throw new Error("Missing task name");
  const run = RuleEngine.getInstance().compile(rule);
  return client.task({
    name,
    fn: async (input: CriteriaObject) => {
      const { isPassed, value } = await run(input);
      return { isPassed, value };
    },
  });
}
