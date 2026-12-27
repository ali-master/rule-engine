import { it, expect } from "vitest";
import { run } from "./fixture";
import { days } from "../src/studio/Calendar";
it("tracks flips across UTC days", () =>
  expect(
    days([
      run,
      {
        ...run,
        at: 86400000,
        trace: { ...run.trace, result: { isPassed: true, value: true } },
      },
    ]).get("1970-01-02")?.changes,
  ).toBe(1));
