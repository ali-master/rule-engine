import { it, expect } from "vitest";
import { exchange } from "../src/studio/Desk";
it("swaps panels without dropping siblings", () => {
  expect(
    exchange(["Checks", "Timeline", "Draft"], "Timeline", "Checks"),
  ).toEqual(["Timeline", "Checks", "Draft"]);
  expect(exchange(["Draft"], "none", "Draft")).toEqual(["Draft"]);
});
