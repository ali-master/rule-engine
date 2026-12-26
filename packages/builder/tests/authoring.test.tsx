import { it, expect } from "vitest";
import {
  schemaFields,
  ruleTemplate,
  autocomplete,
} from "../src/utils/authoring";

import { RuleEngine } from "@usex/rule-engine";

const fields = schemaFields({
  properties: {
    account: {
      properties: {
        age: { type: "integer", title: "Age" },
        tier: { type: "string", enum: ["Gold", "Silver"] },
      },
    },
  },
});
it("derives nested field types and enum choices", () => {
  expect(fields[0]).toMatchObject({ name: "$.account.age", type: "number" });
  expect(fields[1].values?.[0].value).toBe("Gold");
  expect(() =>
    schemaFields({ properties: { "dot.name": { type: "string" } } }),
  ).toThrow();
});
it("suggests matching enum values and compatible operators", () => {
  expect(autocomplete(fields, "gold")[0].values).toEqual([
    { value: "Gold", label: "Gold" },
  ]);
  expect(
    autocomplete(fields, "greater-than").map((row) => row.field.type),
  ).toContain("number");
  expect(autocomplete(fields, "account.age")[0].field.label).toBe("Age");
});
it("creates independently editable templates", async () => {
  for (const key of ["discount", "access", "validation", "pricing"] as const) {
    const template = ruleTemplate(key);
    expect(RuleEngine.validate(template).isValid).toBe(true);
    expect(ruleTemplate(key).conditions).not.toBe(template.conditions);
  }
  expect(
    (
      await RuleEngine.getInstance().evaluate(ruleTemplate("pricing"), {
        quantity: 10,
      })
    ).value,
  ).toBe(8);
});
