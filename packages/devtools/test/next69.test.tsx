import { it, expect } from "vitest";
import { run } from "./fixture";
import { incident } from "../src/studio/Incident";
it("shows transitions and excludes unrelated traffic and inputs", () => {
  const r = { ...run, correlationId: "x" };
  const rows = incident(
    [run, r, { ...r, revision: "v2", at: 102 }],
    r,
    2,
    true,
  );
  expect(rows).toHaveLength(2);
  expect(rows[1].changedFrom).toBe("a");
  expect(rows[0]).not.toHaveProperty("input");
});
