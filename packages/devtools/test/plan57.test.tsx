import { it, expect } from "vitest";
import { report } from "../src/studio/Report";
import { run } from "./fixture";
it("escapes untrusted HTML and excludes input values", () => {
  const page = report([
    { ...run, name: "<script>alert(1)</script>", input: { a: "private" } },
  ]);
  expect(page).toContain("&lt;script&gt;");
  expect(page.match(/<script>/g)).toHaveLength(1);
  expect(page).not.toContain("private");
});
