import { it, expect } from "vitest";
import { widgetStats } from "../src/Widgets";
import { run } from "./fixture";
it("computes watch counts and error rates", () => {
  expect(
    widgetStats([run, { ...run, error: "offline" }], ["ship"]),
  ).toMatchObject({ watched: "ship 2", errors: "50.0%" });
});
