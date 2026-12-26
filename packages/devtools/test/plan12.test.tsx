import { it, expect } from "vitest";
import { alternatives } from "../src/studio/Alternatives";
import { rule } from "./fixture";
it("keeps outcomes in scenario order", async () => {
  const rows = await alternatives(rule, {}, [
    { total: 10 },
    { total: 105 },
    [],
  ]);
  expect(rows.map((r) => r.decision?.isPassed)).toEqual([
    false,
    true,
    undefined,
  ]);
  expect(rows[2].error).toBeTruthy();
});
