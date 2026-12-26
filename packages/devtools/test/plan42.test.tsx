import { it, expect } from "vitest";
import { createAssistant } from "../src/ai";
import { rule, modelReturning } from "../../ai/test/model";
import { draft } from "../src/studio/Draft";
it("generates a validated Persian draft with a mock model", async () => {
  const m = modelReturning(JSON.stringify(rule));
  expect(await draft(createAssistant(m), "بررسی سن")).toEqual(rule);
  expect(JSON.stringify(m.doGenerateCalls)).toContain("بررسی سن");
});
