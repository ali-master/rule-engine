import type { FieldConfig } from "../types";

import { getOperatorsForFieldType } from "./operators";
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
