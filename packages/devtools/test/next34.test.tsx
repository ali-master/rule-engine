import { it, expect } from "vitest";
import { run } from "./fixture";
import { costs } from "../src/studio/Costs";
it("aggregates comparison time", () =>
  expect(costs([run, run])[0]).toMatchObject({ total: 6, count: 2, mean: 3 }));
