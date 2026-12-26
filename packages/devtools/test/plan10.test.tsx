import { it, expect } from "vitest";
import { temperature } from "../src/studio/Heat";
import { run } from "./fixture";
it("colors slow checks and excludes other revisions", () => {
  const m = temperature(run, [run, { ...run, revision: "b" }], 2);
  expect(m.get(run.trace.steps[0].path)).toMatchObject({
    tone: "hot",
    label: expect.stringContaining("1×"),
  });
});
