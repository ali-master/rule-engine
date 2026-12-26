import { it, expect } from "vitest";
import { graphDiff } from "../src/studio/VisualDiff";
import { rule } from "./fixture";
it("identifies repositioned checks", () => {
  const a = rule.conditions.and[0];
  const b = { ...a, field: "cost" };
  expect(
    graphDiff(
      { conditions: { and: [a, b] } },
      { conditions: { and: [b, a] } },
    ).left.get("$.conditions.and[0]")?.label,
  ).toContain("Moved");
});
