import { it, expect } from "vitest";
import { watchMatch } from "../src/watch";
import { run, rule } from "./fixture";
it("watches values without treating absent inputs as matches", async () => {
  const c = rule.conditions.and[0];
  expect(await watchMatch(run, c)).toBe(false);
  expect(await watchMatch({ ...run, input: { total: 105 } }, c)).toBe(true);
  expect(await watchMatch({ ...run, input: undefined }, c)).toBe(false);
});
