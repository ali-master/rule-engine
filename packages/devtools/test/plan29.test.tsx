import { it, expect } from "vitest";
import { conflicts } from "../src/studio/Conflicts";
import { run, rule } from "./fixture";
it("returns a disagreement witness", async () => {
  const b = {
    ...run,
    id: "b",
    rule: { conditions: { ...rule.conditions, result: { value: "Other" } } },
  };
  expect(
    (await conflicts([run, b], [{ total: 150 }])).pairs[0].witness,
  ).toEqual({ total: 150 });
});
