import { it, expect } from "vitest";
import { rule } from "./fixture";
import { hunt } from "../src/studio/Hunter";
it("produces a failing witness at a threshold", async () => {
  expect(
    (await hunt(rule, { total: 120 }, "Always pass")).findings.length,
  ).toBeGreaterThan(0);
});
