import { it, expect } from "vitest";
import { islandStatus } from "../src/Island";
import { run } from "./fixture";
it("prioritizes failures over slow calls", () => {
  expect(islandStatus({ ...run, error: "Error" }, 2)).toBe("error");
  expect(islandStatus(run, 4)).toBe("slow");
  expect(islandStatus(run, 10)).toBe("normal");
});
