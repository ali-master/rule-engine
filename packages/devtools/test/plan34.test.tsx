import { it, expect } from "vitest";
import { property } from "../src/studio/Properties";
import { rule } from "./fixture";
it("shrinks a failing input for a declared invariant", async () => {
  const r = await property(
    rule,
    '{"fields":{"total":{"type":"integer","min":0,"max":20}},"expectedPass":true}',
  );
  expect(r.failed).toBe(true);
  expect(r.counterexample).toBeTruthy();
});
