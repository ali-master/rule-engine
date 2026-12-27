import { it, expect } from "vitest";
import { run } from "./fixture";
import { caption } from "../src/studio/Pip";
it("never displays input values", () => {
  expect(caption([run])).toContain("Shipping");
  expect(caption([run])).not.toContain("85");
});
