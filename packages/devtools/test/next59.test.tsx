import { it, expect } from "vitest";
import { advance } from "../src/studio/Scrub";
it("loops the selection", () => {
  expect(advance(4, 2, 4)).toBe(2);
  expect(advance(2, 2, 4)).toBe(3);
});
