import { it, expect } from "vitest";
import { run } from "./fixture";
import { inconsistent } from "../src/studio/Inconsistent";
it("splits by revision and ignores overrides", () => {
  const x = { ...run, error: "changed" };
  expect(
    inconsistent([run, x, { ...x, revision: "b" }, { ...x, overridden: true }]),
  ).toHaveLength(1);
});
