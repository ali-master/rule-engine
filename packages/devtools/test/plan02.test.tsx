import { it, expect } from "vitest";
import { fix } from "../src/studio/Fix";
import { rule } from "./fixture";
it("updates only the editable JSON", async () => {
  const raw = '{"total":85}';
  expect(JSON.parse(await fix(rule, raw)).total).toBe(100);
  expect(JSON.parse(raw).total).toBe(85);
});
