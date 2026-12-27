import { it, expect } from "vitest";
import { run } from "./fixture";
import { lens } from "../src/studio/Lens";
it("shows actual and expected operands", () =>
  expect(lens(run.trace.steps[0])).toMatchObject({
    actual: 85,
    expected: 100,
    matched: false,
  }));
