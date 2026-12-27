import { vi, it, expect } from "vitest";
import { run } from "./fixture";
import { investigate } from "../src/studio/Agent";
it("runs generated data locally before the second call", async () => {
  const ask = vi
    .fn()
    .mockResolvedValueOnce([
      { name: "a", input: { total: 200 }, expected: { isPassed: false } },
    ])
    .mockResolvedValueOnce("diagnosis");
  expect((await investigate(run, ask)).evidence[0].passed).toBe(false);
  expect(ask).toHaveBeenCalledTimes(2);
});
