import { it, expect } from "vitest";
import { decoration } from "../src/editorStats";
import { run } from "./fixture";
it("decorates matching markers and reports coverage", () => {
  expect(decoration("// @rule ship", [run])).toContain("1/1 checks");
  expect(decoration("// @rule unknown", [run])).toBeUndefined();
});
