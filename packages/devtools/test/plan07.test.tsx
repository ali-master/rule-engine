import { it, expect } from "vitest";
import { stages } from "../src/studio/Flow";
import { run } from "./fixture";
it("places provider timing before checks", () => {
  const rows = stages({
    ...run,
    facts: [{ name: "stock", durationMs: 2, index: 0 }],
  });
  expect(rows[2].name).toBe("Fact · stock");
  expect(rows.at(-1)?.name).toBe("Decision");
});
