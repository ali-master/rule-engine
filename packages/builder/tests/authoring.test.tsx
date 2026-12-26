import { it, expect } from "vitest";
import { schemaFields } from "../src/utils/authoring";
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
