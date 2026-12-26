import { it, expect } from "vitest";
import { providers } from "../src/studio/Facts";
import { run } from "./fixture";
it("distinguishes reads from provider invocations", () => {
  const step = { ...run.trace.steps[0], field: "@fact:cost" };
  expect(
    providers({
      ...run,
      facts: [{ index: 0, name: "cost", durationMs: 2 }],
      trace: { ...run.trace, steps: [step, step] },
    })[0],
  ).toMatchObject({ reused: 1, calls: 1, ms: 2 });
});
