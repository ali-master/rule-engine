import { it, expect } from "vitest";
import { evidence } from "../src/studio/Chat";
import { run } from "./fixture";
it("omits unselected context and source data", () => {
  expect(JSON.stringify(evidence([run], run, []))).toBe("{}");
  expect(evidence([run], run, ["History"]).history?.[0]).not.toHaveProperty(
    "input",
  );
});
