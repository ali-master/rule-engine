import { it, expect } from "vitest";
import { breaches } from "../src/budgets";
import { run } from "./fixture";
it("distinguishes batch and provider budgets", () => {
  expect(
    breaches(
      {
        ...run,
        batch: { id: 1, index: 0, size: 2 },
        facts: [{ name: "tax", index: 0, durationMs: 6 }],
      },
      { execution: 1, batch: "4ms", facts: 5 },
    ),
  ).toEqual(["tax · 6.00 ms"]);
  expect(() => breaches(run, { execution: "oops" })).toThrow();
});
