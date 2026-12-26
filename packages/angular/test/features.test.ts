import { decisionSignal } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
import { signal } from "@angular/core";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("memoizes the decision promise until the Angular input changes", async () => {
  const input = signal({ x: 1 });
  const decision = decisionSignal(rule, input);
  const first = decision();
  expect(decision()).toBe(first);
  expect((await first).isPassed).toBe(true);
  input.set({ x: 0 });
  expect((await decision()).isPassed).toBe(false);
});
