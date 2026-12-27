import { it, expect } from "vitest";
import { terminal, localURL } from "../src/monitor-cli";
import { exportSession } from "../src/session";
import { run } from "./fixture";
it("filters summaries and strips terminal control sequences", () => {
  const data = exportSession([{ ...run, name: "\u001B[31mShip" }]);
  expect(terminal(data, "ship")).not.toContain("\u001B");
  expect(terminal(data, "absent")).toBe("");
  expect(() => localURL("https://example.org")).toThrow();
});
