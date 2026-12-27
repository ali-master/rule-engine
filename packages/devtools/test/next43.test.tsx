import { it, expect } from "vitest";
import { rule } from "./fixture";
import { gaps } from "../src/studio/Gaps";
it("subtracts exercised decisions", async () =>
  expect(await gaps(rule, [{ total: 200 }])).toEqual([
    "$.conditions.and[0] false",
  ]));
