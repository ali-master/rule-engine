import { it, expect } from "vitest";
import { footprint } from "../src/studio/Memory";
import { run } from "./fixture";
it("measures retained history without mutating it", () => {
  const s = { runs: [run], policies: [run], paused: false, active: 0 };
  expect(footprint(s).history).toBeGreaterThan(
    footprint({ ...s, runs: [] }).history,
  );
  expect(footprint(s).hits).toBe(2);
});
