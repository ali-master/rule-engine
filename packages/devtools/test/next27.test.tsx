import { it, expect } from "vitest";
import { run } from "./fixture";
import { linkRender } from "../src/studio/Renders";
it("limits correlation to matching render windows", () => {
  const e = {
    rule: run.id,
    label: "Cart",
    kind: "Render" as const,
    at: 112,
    ms: 2,
  };
  expect(linkRender([run], e)).toBe(run);
  expect(linkRender([run], { ...e, at: 999 })).toBeUndefined();
});
