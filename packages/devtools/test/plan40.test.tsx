import { it, expect } from "vitest";
import { impact } from "../src/studio/Impact";
import { run, rule } from "./fixture";
it("keeps unavailable rows out of the denominator", async () => {
  const b = structuredClone(rule);
  b.conditions.and[0].value = 60;
  expect(await impact([run, { ...run, input: undefined }], b)).toMatchObject({
    approved: 1,
    unavailable: 1,
    changePercent: 100,
  });
});
