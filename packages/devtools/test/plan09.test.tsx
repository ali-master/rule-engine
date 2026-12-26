import { it, expect } from "vitest";
import { affected } from "../src/studio/Radius";
import { run } from "./fixture";
it("matches normalized paths only", () => {
  const s = { policies: [run], runs: [run], active: 0, paused: false };
  expect(affected(s, "$.total")).toHaveLength(1);
  expect(affected(s, "tot")).toHaveLength(0);
});
