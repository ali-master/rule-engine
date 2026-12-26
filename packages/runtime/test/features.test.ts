import { rete } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
const x = { field: "x", operator: Operators.Equals, value: 1 };
const y = { ...x, field: "y" };
const rule = { conditions: { and: [x] } };
const both = { conditions: { and: [x, y] } };
it("shares alpha nodes and prefix joins across policies and updates", async () => {
  const match = rete({ one: rule, two: both });
  expect(await match({ x: 1, y: 0 })).toEqual({
    matches: ["one"],
    evaluated: 2,
  });
  expect(await match({ x: 1, y: 1 })).toEqual({
    matches: ["one", "two"],
    evaluated: 1,
  });
  expect(() => rete({ bad: { conditions: { or: [x] } } })).toThrow();
});
