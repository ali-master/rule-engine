import { it, expect } from "vitest";
import { run, rule } from "./fixture";
import { forecast } from "../src/studio/Forecast";
it("measures modeled cost on comparable inputs only", async () => {
  const r = structuredClone(rule);
  r.conditions.and[0].value = 80;
  expect(
    await forecast([run, { ...run, input: undefined }], r, "total", 0.1),
  ).toMatchObject({ delta: 8.5, skipped: 1 });
});
