import { it, expect } from "vitest";
import { run } from "./fixture";
import { documentation } from "../src/studio/Documentation";
it("includes paths without actual inputs", () => {
  const q = documentation(run, [run], "Product").question;
  expect(q).toContain("Product");
  expect(q).not.toContain("85");
});
