import { it, expect } from "vitest";
import { issue } from "../src/studio/Issue";
import { run } from "./fixture";
it("does not inject mentions, markup or raw errors", () => {
  const text = issue({ ...run, name: "@all\n<a>", error: "sensitive" });
  expect(text).toContain("Error in 4 ms");
  expect(text).not.toMatch(/@|<a>|sensitive|Free/);
});
