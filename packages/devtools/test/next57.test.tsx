import { it, expect } from "vitest";
import { rank } from "../src/spotlight";
it("ranks recent and fuzzy matches", () => {
  const list = ["Rule galaxy", "Decision cinema"].map((title) => ({
    title,
    execute: () => {},
  }));
  expect(rank(list, "dcn", [])[0]).toBe(list[1]);
  expect(rank(list, "", ["Decision cinema"])[0]).toBe(list[1]);
});
