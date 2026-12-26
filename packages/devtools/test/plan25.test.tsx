import { it, expect } from "vitest";
import { benchmark } from "../src/studio/Arena";
import { rule } from "./fixture";
it("benchmarks all paths without changing outcomes", async () => {
  const modes = await benchmark(rule, { total: 101 }, 3);
  expect(modes).toHaveLength(4);
  expect(modes.every((m) => m.decision.isPassed && m.p95Ms >= 0)).toBe(true);
});
