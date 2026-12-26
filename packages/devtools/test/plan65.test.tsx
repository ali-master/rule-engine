import { it, expect } from "vitest";
import { nav } from "../src/studio/Shortcuts";
it("resolves custom actions and ignores repeated events", () => {
  const key = (key: string, repeat = false) =>
    new KeyboardEvent("keydown", { key, altKey: true, repeat });
  expect(nav(key("ArrowUp"), {})).toEqual({ tab: false, move: -1 });
  expect(nav(key("ArrowUp", true), {})).toBeUndefined();
  expect(nav(key("j"), { actions: { "Alt+J": "Decision query" } })).toEqual({
    tool: "Decision query",
  });
});
