import type { FieldConfig } from "../types";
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
