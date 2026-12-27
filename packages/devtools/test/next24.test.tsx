import { it, expect } from "vitest";
import { run } from "./fixture";
import { firstChange } from "../src/studio/Cross";
it("aligns by occurrence ignoring latency", () =>
  expect(firstChange([run, run], [{ ...run, duration: 55 }])).toMatchObject({
    before: { n: 2 },
    after: "Missing",
  }));
