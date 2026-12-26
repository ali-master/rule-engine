import type { FieldConfig } from "../types";

import { getOperatorsForFieldType } from "./operators";

import { RuleEngine, Operators } from "@usex/rule-engine";
import type { RuleType, Condition } from "@usex/rule-engine";

interface FieldSchema {
  type?: string;
  title?: string;
  description?: string;
  format?: string;
  enum?: readonly unknown[];
  properties?: Record<string, FieldSchema>;
}

export function schemaFields(schema: FieldSchema): FieldConfig[] {
  const fields: FieldConfig[] = [];
  function visit(node: FieldSchema, parent: string) {
    for (const [key, child] of Object.entries(node.properties ?? {})) {
      if (!/^[a-z_][\w-]*$/i.test(key))
        throw new Error(`Unsupported property name: ${key}`);
      const name = `${parent}.${key}`;
      if (child.properties) {
        visit(child, name);
        continue;
      }
      const type =
        child.type === "integer"
          ? "number"
          : child.type === "string" &&
              ["date", "date-time"].includes(child.format ?? "")
            ? "date"
            : child.type;
      if (
        !type ||
        !["string", "number", "boolean", "array", "object", "date"].includes(
          type,
        )
      )
        throw new Error(`Unsupported schema type at ${name}`);
      fields.push({
        name,
        type: type as FieldConfig["type"],
        label: child.title ?? key,
        description: child.description,
        jsonPath: true,
        values: child.enum?.map((value) => ({ value, label: String(value) })),
      });
    }
  }
  visit(schema, "$");
  return fields;
}
export function autocomplete(fields: readonly FieldConfig[], query: string) {
  const key = query.trim().toLowerCase();
  return fields
    .map((field) => {
      const operators = getOperatorsForFieldType(field.type);
      const values = field.values ?? [];
      const matches = [field.name, field.label ?? ""].some((s) =>
        s.toLowerCase().includes(key),
      );
      return {
        field,
        operators: matches
          ? operators
          : operators.filter((op) =>
              [op.label ?? "", op.name].some((v) =>
                v.toLowerCase().includes(key),
              ),
            ),
        values: matches
          ? values
          : values.filter((v) => v.label.toLowerCase().includes(key)),
        matches,
      };
    })
    .filter(
      (item) => item.matches || item.operators.length || item.values.length,
    )
    .sort((a, b) => Number(b.matches) - Number(a.matches));
}
export function ruleTemplate(
  name: "discount" | "validation" | "access" | "pricing",
): RuleType {
  const templates = {
    discount: {
      field: "total",
      operator: Operators.GreaterThanOrEquals,
      value: 100,
      match: 10,
      fallback: 0,
    },
    validation: {
      field: "email",
      operator: Operators.Email,
      value: undefined,
      match: true,
      fallback: false,
    },
    access: {
      field: "role",
      operator: Operators.Equals,
      value: "admin",
      match: true,
      fallback: false,
    },
    pricing: {
      field: "quantity",
      operator: Operators.GreaterThanOrEquals,
      value: 10,
      match: 8,
      fallback: 12,
    },
  };
  const { match, fallback, ...check } = templates[name];
  return {
    conditions: { and: [check], result: { value: match } },
    default: { value: fallback },
  };
}
export function ruleBlocks(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
) {
  function key(name: string) {
    if (!name.trim()) throw new Error("Provide a block name");
    return `rule-engine:block:${name}`;
  }
  function parse(json: string): Condition {
    const group = JSON.parse(json);
    if (
      !group ||
      Array.isArray(group) ||
      !RuleEngine.validate({ conditions: group }).isValid
    )
      throw new Error("Invalid block");
    return group;
  }
  return {
    save(name: string, group: Condition) {
      const json = JSON.stringify(group);
      parse(json);
      storage.setItem(key(name), json);
    },
    load(name: string) {
      const json = storage.getItem(key(name));
      return json === null ? null : parse(json);
    },
    remove(name: string) {
      storage.removeItem(key(name));
    },
  };
}
