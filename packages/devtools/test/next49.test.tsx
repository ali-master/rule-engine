import { it, expect } from "vitest";
import { moveSlide } from "../src/studio/Present";
it("keeps arrow navigation bounded", () => {
  expect(moveSlide(0, "ArrowLeft", 2)).toBe(0);
  expect(moveSlide(0, "ArrowRight", 2)).toBe(1);
});
