import { RuleEngine } from "@usex/rule-engine";
import type { Plugin } from "vite";
export function validateModule(code: string, id: string) {
  if (!id.split("?")[0].endsWith(".rule.json")) return;
  const value = JSON.parse(code);
  if (
    !value ||
    typeof value !== "object" ||
    !RuleEngine.validate(value).isValid
  )
    throw new Error(`Invalid policy in ${id}`);
  return {
    code: `export default JSON.parse(${JSON.stringify(code)})`,
    map: null,
  };
}
export function rulePlugin(): Plugin {
  return {
    name: "usex-rule-engine",
    enforce: "pre",
    transform(code, id) {
      if (id.endsWith(".rule.json?policy")) return validateModule(code, id);
    },
  };
}
