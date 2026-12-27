import { it, expect } from "vitest";
import { run } from "./fixture";
import { universe } from "../src/studio/Universe";
it("rotates connected stars in depth", () => {
  const s = {
    runs: [run],
    policies: [run, { ...run, id: "b" }],
    active: 0,
    paused: false,
  };
  expect(universe(s, 0).links).toHaveLength(2);
  expect(universe(s, 1).stars[0].xyz[2]).not.toBe(
    universe(s, 0).stars[0].xyz[2],
  );
});
