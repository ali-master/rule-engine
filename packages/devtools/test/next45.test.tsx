import { it, expect } from "vitest";
import { rule } from "./fixture";
import { compareFix } from "../src/studio/FixPreview";
it("identifies boundary regressions", async () => {
  const b = structuredClone(rule);
  b.conditions.and[0].value = 110;
  expect((await compareFix(rule, b, [{ total: 101 }])).rows[0].changed).toBe(
    true,
  );
});
