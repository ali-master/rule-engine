import { it, expect } from "vitest";
import { stream } from "../src/studio/Stream";
import { run } from "./fixture";
it("filters and sorts without mutating recording", () => {
  const rows = [run, { ...run, key: "2", error: "x" }];
  expect(stream(rows, "ERROR")[0].key).toBe("2");
  expect(rows[0]).toBe(run);
});
