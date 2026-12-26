import { it, expect } from "vitest";
import { Operators as Op, detectConflicts } from "@root";
const gt = { field: "age", operator: Op.GreaterThan, value: 18 };
const lte = { ...gt, operator: Op.LessThanOrEquals };
const eq = { field: "tier", operator: Op.Equals, value: "vip" };
it("distinguishes open ends, contradictions, intersections and unreachable subsets", () => {
  expect(
    detectConflicts({
      conditions: [
        { and: [gt] },
        { and: [lte] },
        { and: [gt, lte] },
        { and: [{ ...gt, value: 60 }, eq] },
        { or: [eq] },
      ],
    }),
  ).toEqual([
    { route: 2, kind: "contradiction" },
    { route: 3, earlier: 0, kind: "shadowed" },
    { route: 4, kind: "unsupported" },
  ]);
  expect(
    detectConflicts({
      conditions: [
        { and: [{ ...gt, operator: Op.GreaterThanOrEquals }] },
        { and: [lte] },
      ],
    }),
  ).toEqual([{ route: 1, earlier: 0, kind: "overlap" }]);
});
it("compares all shared fields and skips dynamic comparisons", () => {
  expect(
    detectConflicts({
      conditions: [
        { and: [eq, gt] },
        { and: [{ ...eq, value: "basic" }, gt] },
        { and: [{ ...eq, value: "$.name" }] },
      ],
    }),
  ).toEqual([{ route: 2, kind: "unsupported" }]);
});
