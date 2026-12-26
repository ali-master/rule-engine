import { diagnose } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
it("clears errors for valid rule documents", () => {
  expect(diagnose("{")).toBeTruthy();
  expect(diagnose("{}")).toBeTruthy();
  expect(
    diagnose(
      JSON.stringify({
        conditions: {
          and: [{ field: "x", operator: Operators.Equals, value: 1 }],
        },
      }),
    ),
  ).toBeUndefined();
});
