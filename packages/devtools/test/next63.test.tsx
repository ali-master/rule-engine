import { it, expect } from "vitest";
import { run } from "./fixture";
import { cohorts } from "../src/studio/Cohorts";
it("preserves false as a real segment", () =>
  expect(
    cohorts([{ ...run, input: { member: false } }, run], "member").map(
      (x) => x.label,
    ),
  ).toEqual(["false", "Unknown"]));
