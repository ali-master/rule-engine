import { it, expect } from "vitest";
import { mocked } from "../src/studio/Mocks";
import { rule } from "./fixture";
it("uses local facts and rejects missing ones", async () => {
  const r = structuredClone(rule);
  r.conditions.and[0].field = "@fact:credit";
  expect((await mocked(r, "{}", '{"credit":200}')).result.isPassed).toBe(true);
  await expect(mocked(r, "{}", "{}")).rejects.toThrow();
});
