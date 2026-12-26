import { RuleEngine, Operators } from "@usex/rule-engine";
import type { RuleType, Constraint, Condition } from "@usex/rule-engine";
const operators = new Map([
  ["===", Operators.Equals],
  ["!==", Operators.NotEquals],
  [">", Operators.GreaterThan],
  [">=", Operators.GreaterThanOrEquals],
  ["<", Operators.LessThan],
  ["<=", Operators.LessThanOrEquals],
]);
function check(op: string, key: unknown, value: unknown): Constraint {
  const operator = operators.get(op);
  if (
    !operator ||
    typeof key !== "string" ||
    !/^\w+(?:\.\w+)*$/.test(key) ||
    !(
      (typeof value === "string" && !value.includes("$.")) ||
      typeof value === "boolean" ||
      (typeof value === "number" && Number.isFinite(value))
    ) ||
    (!["===", "!=="].includes(op) && typeof value !== "number")
  )
    throw new Error("Unsupported comparison");
  return { field: key.includes(".") ? `$.${key}` : key, operator, value };
}
function parse(node: unknown): Condition | Constraint {
  if (!node || typeof node !== "object" || Object.keys(node).length !== 1)
    throw new Error("Expected one JSON Logic operation");
  const [[op, args]] = Object.entries(node);
  if (!Array.isArray(args) || !args.length)
    throw new Error("Expected arguments");
  if (op === "and" || op === "or") return { [op]: args.map(parse) };
  if (op === "!" && args.length === 1) return { none: [parse(args[0])] };
  if (
    args.length !== 2 ||
    !args[0] ||
    typeof args[0] !== "object" ||
    Object.keys(args[0]).length !== 1
  )
    throw new Error("Unsupported arguments");
  return check(op, args[0].var, args[1]);
}
export function fromJsonLogic(expression: unknown): RuleType {
  const root = parse(expression);
  return { conditions: "field" in root ? { and: [root] } : root };
}
export function toJsonLogic(rule: RuleType): unknown {
  if (
    !RuleEngine.validate(rule).isValid ||
    Array.isArray(rule.conditions) ||
    rule.default
  )
    throw new Error("Expected a single boolean policy");
  function emit(node: Condition | Constraint): unknown {
    if ("field" in node) {
      const op = [...operators].find(([, name]) => name === node.operator)?.[0];
      const field = node.field.replace(/^\$\./, "");
      if (
        !op ||
        node.message ||
        (!node.field.startsWith("$.") && field.includes("."))
      )
        throw new Error("Unsupported check");
      check(op, field, node.value);
      return { [op]: [{ var: field }, node.value] };
    }
    const gate = node.and ? "and" : node.or ? "or" : "none";
    const children = node[gate];
    if (node.result || !children?.length)
      throw new Error("Expected nonempty boolean group");
    const args = children.map(emit);
    return gate === "none" ? { "!": [{ or: args }] } : { [gate]: args };
  }
  return emit(rule.conditions);
}
