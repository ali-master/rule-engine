import { it, expect } from "vitest";
import { run } from "./fixture";
import { lineage } from "../src/studio/Sensitive";
it("returns paths without values", () =>
  expect(lineage({ ...run, resolved: { price: 85 } }, "total")).toEqual([
    "resolved.price",
  ]));
