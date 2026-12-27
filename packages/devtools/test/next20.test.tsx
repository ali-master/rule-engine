import { it, expect } from "vitest";
import { rule } from "./fixture";
import { sensitivity } from "../src/studio/Sensitivity";
it("ranks only relevant alternatives", async () =>
  expect(
    await sensitivity(rule, { total: 90 }, { other: [1], total: [99, 100] }),
  ).toMatchObject([{ field: "total", percent: 50 }, { percent: 0 }]));
