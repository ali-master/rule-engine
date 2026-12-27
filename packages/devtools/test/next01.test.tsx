import { it, expect } from "vitest";
import { frame } from "../src/studio/Cinema";
import { run } from "./fixture";
it("clamps playback and handles empty traces", () => {
  expect(frame(run, 99)).toBe(run.trace.steps[0]);
  expect(
    frame({ ...run, trace: { ...run.trace, steps: [] } }, 0),
  ).toBeUndefined();
});
