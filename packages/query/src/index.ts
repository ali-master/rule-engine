import { RuleEngine, Operators } from "@usex/rule-engine";
import type { RuleType, Constraint, Condition } from "@usex/rule-engine";

import { or, not, ne, lte, lt, gte, gt, eq, and } from "drizzle-orm";
import type { SQL, Column } from "drizzle-orm";
const ops = [
  Operators.Equals,
  Operators.NotEquals,
  Operators.GreaterThan,
  Operators.GreaterThanOrEquals,
  Operators.LessThan,
  Operators.LessThanOrEquals,
];
const signs = ["=", "<>", ">", ">=", "<", "<="];
type Gate = "and" | "or" | "none";
type Scalar = string | number | boolean;
function safe(key: string) {
  if (
    !/^[A-Z_]\w*$/i.test(key) ||
    key in Object.prototype ||
    key === "prototype"
  )
    throw new Error("Invalid identifier");
  return key;
}
function convert<T>(
  rule: RuleType,
  leaf: (field: string, op: number, value: Scalar) => T,
  join: (gate: Gate, children: T[]) => T,
) {
  if (!RuleEngine.validate(rule).isValid) throw new TypeError("Invalid rule");
  function visit(node: Condition | Constraint): T {
    if ("field" in node) {
      const op = ops.indexOf(node.operator);
      const v = node.value;
      if (
        op < 0 ||
        !(
          typeof v === "boolean" ||
          (typeof v === "number" && Number.isFinite(v)) ||
          (typeof v === "string" && !v.includes("$."))
        ) ||
        (op > 1 && typeof v !== "number")
      )
        throw new Error("Unsupported predicate");
      return leaf(safe(node.field), op, v);
    }
    const key = node.and ? "and" : node.or ? "or" : "none";
    return join(key, node[key]!.map(visit));
  }
  return Array.isArray(rule.conditions)
    ? join("or", rule.conditions.map(visit))
    : visit(rule.conditions);
}
function expression(
  rule: RuleType,
  bind: (v: Scalar) => string,
  quote: (k: string) => string,
) {
  return convert(
    rule,
    (key, i, v) => `${quote(key)} ${signs[i]} ${bind(v)}`,
    (gate, parts) =>
      `${gate === "none" ? "NOT " : ""}(${parts.join(
        gate === "and" ? " AND " : " OR ",
      )})`,
  );
}
export function sql(rule: RuleType) {
  const values: Scalar[] = [];
  const text = expression(
    rule,
    (v) => `$${values.push(v)}`,
    (k) => `"${k}"`,
  );
  return { text, values };
}

type Filter = Record<string, unknown>;
const names = ["eq", "ne", "gt", "gte", "lt", "lte"];
export function mongo(rule: RuleType) {
  const filter = convert<Filter>(
    rule,
    (k, i, v) => ({ [k]: { [`$${names[i]}`]: v } }),
    (g, parts) => ({ [g === "none" ? "$nor" : `$${g}`]: parts }),
  );
  return { filter, pipeline: [{ $match: filter }] };
}

export function prisma(rule: RuleType) {
  return convert<Filter>(
    rule,
    (k, i, v) => ({
      [k]: { [["equals", "not", "gt", "gte", "lt", "lte"][i]]: v },
    }),
    (g, parts) => ({ [g === "none" ? "NOT" : g.toUpperCase()]: parts }),
  );
}
export function drizzle(rule: RuleType, columns: Record<string, Column>) {
  return convert<SQL>(
    rule,
    (k, i, v) => {
      if (!Object.hasOwn(columns, k)) throw new Error("Unknown column");
      return [eq, ne, gt, gte, lt, lte][i](columns[k], v);
    },
    (g, parts) =>
      g === "and"
        ? and(...parts)!
        : g === "none"
          ? not(or(...parts)!)
          : or(...parts)!,
  );
}

export function typeorm<
  T extends {
    escape: (name: string) => string;
    getParameters: () => Record<string, unknown>;
    andWhere: (condition: string, params: Filter) => unknown;
  },
>(builder: T, alias: string, rule: RuleType) {
  const existing = builder.getParameters();
  const params: Filter = {};
  let index = 0;
  const condition = expression(
    rule,
    (v) => {
      while (Object.hasOwn(existing, `rule${index}`)) index++;
      const key = `rule${index++}`;
      params[key] = v;
      return `:${key}`;
    },
    (k) => `${builder.escape(safe(alias))}.${builder.escape(k)}`,
  );
  builder.andWhere(condition, params);
  return builder;
}

export function elastic(rule: RuleType) {
  return convert<Filter>(
    rule,
    (k, i, v) => {
      const term = { term: { [k]: v } };
      return i === 0
        ? term
        : i === 1
          ? { bool: { must_not: [term] } }
          : { range: { [k]: { [names[i]]: v } } };
    },
    (g, parts) => ({
      bool:
        g === "or"
          ? { should: parts, minimum_should_match: 1 }
          : { [g === "and" ? "filter" : "must_not"]: parts },
    }),
  );
}

export function graphql(
  rule: RuleType,
  schema: {
    fields: Record<string, string>;
    operators: Record<string, string>;
    and: string;
    or: string;
    not: string;
  },
) {
  return convert<Filter>(
    rule,
    (k, i, v) => {
      if (!Object.hasOwn(schema.fields, k) || !schema.operators[names[i]])
        throw new Error("Missing schema mapping");
      return {
        [safe(schema.fields[k])]: { [safe(schema.operators[names[i]])]: v },
      };
    },
    (g, parts) => {
      const group = { [safe(g === "and" ? schema.and : schema.or)]: parts };
      return g === "none" ? { [safe(schema.not)]: group } : group;
    },
  );
}

export function pushdown(rule: RuleType, allowed: readonly string[]) {
  const recheck = RuleEngine.getInstance().compile(rule);
  function eligible(node: Condition | Constraint): boolean {
    if ("field" in node) return allowed.includes(node.field);
    return (node.and ?? node.or ?? node.none ?? []).every(eligible);
  }
  const candidates = Array.isArray(rule.conditions)
    ? [{ or: rule.conditions }]
    : (rule.conditions.and ?? [rule.conditions]);
  const terms = candidates.filter((node) => {
    if (!eligible(node)) return false;
    try {
      sql({ conditions: { and: [node] } });
      return true;
    } catch {
      return false;
    }
  });
  return {
    where: terms.length ? sql({ conditions: { and: terms } }) : null,
    recheck,
  };
}
