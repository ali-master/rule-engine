import { it, expect } from "vitest";
import { run } from "./fixture";
import { funnel } from "../src/studio/Funnel";
it("never advances failed journeys", () => {
  const r = { ...run, correlationId: "a" };
  expect(funnel([r, { ...r, id: "b" }], ["ship", "b"])[1].entered).toBe(0);
});
