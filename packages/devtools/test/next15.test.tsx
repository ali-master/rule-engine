import { it, expect } from "vitest";
import { rule } from "./fixture";
import { grid } from "../src/studio/BoundaryMap";
it("samples both sides of the boundary", async () =>
  expect(
    (await grid(rule, {}, "total", "age", 100, 1, 2)).map(
      (c) => c.result.isPassed,
    ),
  ).toEqual([false, true, false, true]));
