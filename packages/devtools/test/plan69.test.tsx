import { it, expect } from "vitest";
import { createRecorder } from "../src/runtime";
import { run } from "./fixture";
it("bounds activity, excludes payloads and clears it on destroy", () => {
  const r = createRecorder();
  r.append([run]);
  r.pause();
  r.clear();
  expect(r.getSnapshot().audit?.map((x) => x.action)).toEqual([
    "Session appended",
    "Paused",
    "Cleared",
  ]);
  for (let i = 0; i < 320; i++) r.audit("Simulation");
  expect(r.getSnapshot().audit).toHaveLength(300);
  expect(JSON.stringify(r.getSnapshot().audit)).not.toContain("total");
  r.destroy();
  expect(r.getSnapshot().audit).toEqual([]);
});
