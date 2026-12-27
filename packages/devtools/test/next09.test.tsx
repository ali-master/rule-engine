import { it, expect } from "vitest";
import { rule } from "./fixture";
import { suspicious } from "../src/studio/Suspicious";
it("locates repeated checks", () => {
  const a = rule.conditions.and;
  expect(suspicious({ conditions: { and: [...a, ...a] } })[0].path).toContain(
    "[1]",
  );
});
