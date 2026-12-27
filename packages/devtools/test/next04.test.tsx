import { it, expect } from "vitest";
import { rule } from "./fixture";
import { points } from "../src/studio/Breakpoints";
import { simulate } from "../src/Playground";
it("arms real trace paths", async () => {
  const hit: string[] = [];
  await simulate(JSON.stringify(rule), '{"total":2}', async (s) => {
    if (points(rule).includes(s.path)) hit.push(s.path);
  });
  expect(hit).toContain("$.conditions.and[0]");
});
