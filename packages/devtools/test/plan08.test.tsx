import { Operators } from "@usex/rule-engine";
import { it, expect } from "vitest";
import { matrix } from "../src/studio/Matrix";
import { run } from "./fixture";
it("includes right-hand dependencies", () => {
  const m = matrix({
    policies: [
      {
        ...run,
        rule: {
          conditions: {
            and: [{ field: "x", operator: Operators.Equals, value: "$.y" }],
          },
        },
      },
    ],
    active: 0,
    paused: false,
    runs: [],
  });
  expect(m.keys).toEqual(["x", "$.y"]);
  expect(m.rows[0].cells).toEqual([true, true]);
});
