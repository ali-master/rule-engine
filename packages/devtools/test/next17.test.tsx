import { it, expect } from "vitest";
import { rule } from "./fixture";
import { monte } from "../src/studio/Monte";
it("accounts for every trial", async () =>
  expect(
    await monte(
      rule,
      {},
      { trials: 10, ranges: { total: [120, 200] }, distribution: "uniform" },
    ),
  ).toMatchObject([{ count: 10, percent: 100 }]));
