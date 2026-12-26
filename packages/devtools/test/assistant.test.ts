// @vitest-environment node
import { it, expect } from "vitest";
import { createAssistant } from "../src/ai";
import { rule, modelReturning } from "../../ai/test/model";
it("only contacts the supplied AI provider on demand", async () => {
  const model = modelReturning("Age check");
  const ask = createAssistant(model);
  expect(model.doGenerateCalls).toHaveLength(0);
  expect(await ask({ action: "Explain", rule })).toContain("Age check");
  expect(model.doGenerateCalls).toHaveLength(1);
});
