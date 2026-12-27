import { it, expect } from "vitest";
import { run, rule } from "./fixture";
import { deterministic } from "../src/studio/Deterministic";
it("reuses time and fact results", async () => {
  const r = structuredClone(run);
  r.trace.steps[0].field = "@fact:draw";
  r.trace.steps[0].actual = 200;
  r.trace.result = { isPassed: true, value: "Free" };
  const c = structuredClone(rule);
  c.conditions.and[0].field = "@fact:draw";
  expect((await deterministic({ ...r, rule: c })).matched).toBe(true);
});
