import { it, expect } from "vitest";
import { run } from "./fixture";
import { workload } from "../src/studio/Adaptive";
it("prioritizes failures over latency", () => {
  expect(workload([run], 1)).toBe("performance");
  expect(workload([{ ...run, error: "x" }], 1)).toBe("debugging");
});
