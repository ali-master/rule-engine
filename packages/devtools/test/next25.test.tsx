import { it, expect } from "vitest";
import { collect } from "../src/studio/Collections";
it("keeps unique keys per collection", () => {
  const a = collect(new Map(), " a ", "1");
  expect(collect(a, "a", "1").get("a")).toEqual(["1"]);
  expect(collect(a, "b", "1").size).toBe(2);
});
