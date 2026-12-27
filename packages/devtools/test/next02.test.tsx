import { it, expect } from "vitest";
import { waterfall } from "../src/studio/Cascade";
import { run } from "./fixture";
it("aligns nested spans and overlapping network calls", () => {
  const lanes = waterfall(
    [{ ...run, facts: [{ name: "tax", index: 0, offset: 2, durationMs: 1 }] }],
    [{ method: "GET", at: 100, path: "/", ms: 8 }],
  );
  expect(lanes[2].left).toBe(25);
  expect(lanes[0].width).toBe(50);
});
