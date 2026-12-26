import { specialize, partial } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";

const x = { field: "x", operator: Operators.Equals, value: 1 };
const y = { ...x, field: "y" };
const rule = { conditions: { and: [x, y] } };
it("folds known leaves and honors ordered fallback", async () => {
  expect((await partial(rule, { x: 1 })).remainingConditions).toEqual([
    { and: [y] },
  ]);
  expect((await partial(rule, { x: 0 })).status).toBe("failed");
  expect(
    (await partial({ conditions: [{ none: [x] }, rule.conditions] }, { x: 0 }))
      .status,
  ).toBe("passed");
  expect(
    (await partial({ conditions: [{ and: [y] }, { and: [x] }] }, { x: 1 }))
      .status,
  ).toBe("pending");
});
it("pins tenant facts across evaluations", async () => {
  const fixed = { x: 1 };
  const run = await specialize(rule, fixed);
  fixed.x = 2;
  expect((await run({ y: 1 })).isPassed).toBe(true);
  await expect(run({ x: 2 })).rejects.toThrow("binding");
  expect((await (await specialize(rule, { x: 2 }))({})).isPassed).toBe(false);
});
