import { it, expect } from "vitest";
import { flame } from "../src/studio/Flame";
import { run } from "./fixture";
it("subtracts children once", () => {
  const f = flame({
    ...run.trace,
    steps: [
      ...run.trace.steps,
      { path: "$.conditions", kind: "group", isPassed: false, durationMs: 5 },
    ],
  });
  expect(f[1].self).toBe(2);
  expect(f[1].right).toBe(100);
});
