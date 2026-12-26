import { it, expect } from "vitest";
import { unreachable } from "../src/studio/Unreachable";
import { run, rule } from "./fixture";
it("detects shadowed routes", async () => {
  const r = {
    ...run,
    rule: { conditions: [rule.conditions, rule.conditions] },
  };
  expect(await unreachable(r, [{ total: 150 }])).toContainEqual({
    path: "$.conditions[1]",
    reason: "Never visited",
  });
});
