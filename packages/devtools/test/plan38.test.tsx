import { it, expect } from "vitest";
import { differences } from "../src/studio/Semantic";
import { rule } from "./fixture";
it("reports output-only changes", async () => {
  const b = structuredClone(rule);
  b.conditions.result.value = "B";
  expect(
    (await differences(rule, b, [{ total: 0 }, { total: 100 }])).changed,
  ).toBe(1);
});
