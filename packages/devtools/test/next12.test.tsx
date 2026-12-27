import { it, expect } from "vitest";
import { run } from "./fixture";
import { ribbons } from "../src/studio/Sankey";
it("conserves total flow", () => {
  const r = ribbons([run, run, { ...run, error: "!" }]);
  expect(r.map((x) => x.n)).toEqual([1, 2]);
  expect(r[0].width + r[1].width).toBe(180);
});
