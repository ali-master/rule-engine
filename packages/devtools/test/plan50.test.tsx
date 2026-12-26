import { it, expect } from "vitest";
import { appearance } from "../src/studio/Theme";
it("keeps base palette tokens immutable", () => {
  const base = { glass: true };
  expect(appearance(base, { font: "Georgia", glass: false })).toEqual({
    glass: false,
    font: "Georgia",
  });
  expect(base.glass).toBe(true);
});
