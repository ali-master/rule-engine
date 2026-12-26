import Moddle from "dmn-moddle";
import { RuleEngine, Operators } from "@usex/rule-engine";
import type { RuleType, Condition } from "@usex/rule-engine";
const comparisons = new Map([
  ["", Operators.Equals],
  [">", Operators.GreaterThan],
  ["<", Operators.LessThan],
  [">=", Operators.GreaterThanOrEquals],
  ["<=", Operators.LessThanOrEquals],
]);
function literal(text: string): number | string | boolean {
  const value = JSON.parse(text);
  if (
    (typeof value === "string" && !value.includes("$.")) ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value))
  )
    return value;
  throw new Error("Unsupported literal");
}
export async function importDmn(xml: string): Promise<RuleType> {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml))
    throw new Error("Unsupported XML declarations");
  const { rootElement, warnings } = await new Moddle().fromXML(xml);
  const decisions = rootElement.drgElement;
  const table = decisions?.[0]?.decisionLogic;
  if (
    warnings.length ||
    decisions?.length !== 1 ||
    decisions[0].$type !== "dmn:Decision" ||
    table?.$type !== "dmn:DecisionTable" ||
    table.hitPolicy !== "FIRST" ||
    table.output?.length !== 1 ||
    !table.input?.length ||
    !table.rule?.length ||
    table.output[0].defaultOutputEntry
  )
    throw new Error("Expected one FIRST decision table");
  const fields = table.input.map(({ inputExpression }) => {
    const name = inputExpression.text.trim();
    if (!/^[a-z_]\w*$/i.test(name))
      throw new Error("Expected a simple input name");
    return name;
  });
  const conditions: Condition[] = [];
  const policy: RuleType = { conditions, default: { value: null } };
  for (const [index, row] of table.rule.entries()) {
    if (
      row.inputEntry?.length !== fields.length ||
      row.outputEntry?.length !== 1
    )
      throw new Error("Invalid row");
    const and = row.inputEntry.flatMap(({ text }, i) => {
      if (text.trim() === "-") return [];
      const [, prefix, raw] = /^(>=|<=|>|<)?(.+)$/.exec(text.trim()) ?? [];
      const value = literal(raw);
      if (prefix && typeof value !== "number")
        throw new Error("Expected numeric bound");
      return [
        { field: fields[i], operator: comparisons.get(prefix ?? "")!, value },
      ];
    });
    const result = { value: literal(row.outputEntry[0].text) };
    if (and.length) conditions.push({ and, result });
    else if (index === table.rule.length - 1) policy.default = result;
    else throw new Error("Wildcard row must be last");
  }
  if (!RuleEngine.validate(policy).isValid)
    throw new Error("Invalid converted policy");
  return policy;
}
