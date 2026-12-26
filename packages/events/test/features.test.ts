import { pattern } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
const a = { type: "open", at: 1 };
const b = { type: "close", at: 2 };
const check = { field: "$.counts.open", operator: Operators.Equals, value: 1 };
it("combines counts with current event across a bounded history", async () => {
  const push = pattern(
    {
      conditions: {
        and: [check, { ...check, field: "$.event.type", value: "close" }],
      },
    },
    2,
  );
  expect((await push(a)).isPassed).toBe(false);
  expect((await push(b)).isPassed).toBe(true);
  expect((await push({ ...b, at: 4 })).isPassed).toBe(false);
  await expect(push(a)).rejects.toThrow();
});
