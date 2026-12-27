import { it, expect } from "vitest";
import { run } from "./fixture";
import { access } from "../src/studio/Market";
it("limits summaries and clones granted traces", () => {
  expect(access([run], "summary")[0]).not.toHaveProperty("trace");
  expect(access([run], "trace")[0].trace).not.toBe(run.trace);
});
