import { expect, it } from "vitest";
import { fromHash, generateCode, parseDraft } from "./draft";
it("preserves Unicode and delimiters without treating them as code", () => {
  const data = {
    rule: JSON.stringify({
      conditions: {
        and: [{ field: "name", operator: "equals", value: "نام+#&" }],
      },
    }),
    input: JSON.stringify({ name: "نام+#&" }),
  };
  expect(fromHash(`#${new URLSearchParams(data)}`)).toEqual(data);
  expect(generateCode(data.rule, data.input)).toContain(
    JSON.stringify(data.input),
  );
  expect(parseDraft(data.rule, data.input).input.name).toBe("نام+#&");
  expect(() => parseDraft(data.rule, "[]")).toThrow();
  expect(() => parseDraft("{}", "{}")).toThrow();
});
