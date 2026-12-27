import { it, expect } from "vitest";
import { rule } from "./fixture";
import { parallel } from "../src/studio/Parallel";
it("isolates invalid candidates", async () => {
  const a = await parallel([rule, {}], { total: 101 });
  expect(a[0]).toMatchObject({ isPassed: true });
  expect(a[1]).toHaveProperty("error");
});
