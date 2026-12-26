import { it, expect } from "vitest";
import { duplicates } from "../src/studio/Duplicates";
import { run, rule } from "./fixture";
it("groups only equal outputs", async () => {
  const b = {
    ...run,
    id: "b",
    rule: { conditions: { ...rule.conditions, result: { value: "Other" } } },
  };
  expect(await duplicates([run, b], [{ total: 110 }])).toEqual([]);
  expect(await duplicates([run, b], [{ total: 1 }])).toEqual([["ship", "b"]]);
});
