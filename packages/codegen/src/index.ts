import { RuleEngine } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
export function generate(rule: RuleType) {
  if (!RuleEngine.validate(rule).isValid) throw new TypeError("Invalid rule");
  const json = JSON.stringify(JSON.stringify(rule));
  return [
    'import {RuleEngine, type RuleType} from "@usex/rule-engine"',
    `export const rule: RuleType = JSON.parse(${json})`,
    "export const evaluate = RuleEngine.getInstance().compile(rule)",
    "",
  ].join("\n");
}
