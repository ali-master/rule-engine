import { it, expect } from "vitest";
import { run } from "./fixture";
import { estimate } from "../src/studio/CostEstimate";
it("converts milliseconds to tariff units", () =>
  expect(
    estimate([run], { perMillion: 1, perSecond: 1, perFact: 0 })[0].cost,
  ).toBe("0.00400100"));
