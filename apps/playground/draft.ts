import type { RuleType } from "@usex/rule-engine";
import { RuleEngine } from "@usex/rule-engine";
export const pretty = (value: unknown) => JSON.stringify(value, null, 2);
export function parseDraft(ruleText: string, inputText: string) {
  const rule: RuleType = JSON.parse(ruleText);
  const input = JSON.parse(inputText);
  if (!rule || !RuleEngine.validate(rule).isValid)
    throw new Error("Invalid rule");
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Expected one input object");
  return { rule, input };
}
export function fromHash(hash: string) {
  const params = new URLSearchParams(hash.slice(1));
  return { rule: params.get("rule") ?? "", input: params.get("input") ?? "" };
}
export function generateCode(rule: string, input: string) {
  parseDraft(rule, input);
  return `import { RuleEngine } from "@usex/rule-engine";\nconst rule = JSON.parse(${JSON.stringify(rule)});\nconst input = JSON.parse(${JSON.stringify(input)});\nconsole.log(await RuleEngine.getInstance().evaluate(rule, input));`;
}
