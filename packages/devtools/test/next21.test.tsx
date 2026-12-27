import { it, expect } from "vitest";
import { appendFrame } from "../src/studio/Filmstrip";
it("bounds screen retention", () => {
  const frames = Array.from({ length: 40 }, (_, i) => ({
    key: String(i),
    url: "x",
  }));
  expect(appendFrame(frames, "40", "y")[0].key).toBe("1");
});
