import { it, expect } from "vitest";
import { draftRule, describeRule } from "../src";
import { rule, modelReturning } from "./model";

it("validates bilingual drafts and refuses unknown operators", async () => {
  const model = modelReturning(JSON.stringify(rule));
  expect(await draftRule(model, "سن بیشتر از ۱۷")).toEqual(rule);
  expect(JSON.stringify(model.doGenerateCalls)).toContain("سن");
  await expect(
    draftRule(
      modelReturning(JSON.stringify(rule).replace("greater-than", "bad")),
      "age over 17",
    ),
  ).rejects.toThrow("Invalid rule");
  await expect(draftRule(model, " ")).rejects.toThrow();
});
it("renders a human description in the requested language", async () => {
  const model = modelReturning("بیشتر از ۱۷");
  expect(await describeRule(model, rule, "Persian")).toContain("۱۷");
  expect(JSON.stringify(model.doGenerateCalls)).toContain("Persian");
});
