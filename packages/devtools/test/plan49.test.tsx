import { it, expect } from "vitest";
import { restore } from "../src/workspace";
it("isolates preset layouts and rejects corrupt panes", () => {
  const key = "usex.desk.testing";
  try {
    localStorage.setItem(key, JSON.stringify({ list: ["Checks"], split: 32 }));
    expect(restore("testing", true).split).toBe(32);
    expect(restore("testing").split).toBe(50);
    localStorage.setItem(key, "{}");
    expect(restore("testing", true).list).toContain("Coverage");
  } finally {
    localStorage.removeItem(key);
  }
});
