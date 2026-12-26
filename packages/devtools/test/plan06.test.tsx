import { it, expect } from "vitest";
import { galaxy } from "../src/studio/Galaxy";
import { run } from "./fixture";
it("weights shared fields and live nodes", () => {
  const g = galaxy({
    runs: [run],
    policies: [run, { ...run, id: "b" }],
    active: 0,
    paused: false,
  });
  expect(g.edges[0].count).toBe(1);
  expect(g.points[0].live).toBe(true);
  expect(g.points[0].size).toBeGreaterThan(g.points[1].size);
});
