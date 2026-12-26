import { it, expect } from "vitest";
import { guide } from "../src/studio/Guided";
import { run } from "./fixture";
it("discards redundant scenarios", async () => {
  const cases = await guide(
    run,
    [],
    [{ total: 1 }, { total: 2 }, { total: 125 }],
  );
  expect(cases).toHaveLength(2);
  expect(cases[0].added.length).toBeGreaterThan(0);
});
