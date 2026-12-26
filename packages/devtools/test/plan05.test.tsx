import { it, expect } from "vitest";
import { snapshots, saveSnapshot } from "../src/snapshots";
import { createRecorder } from "../src/runtime";
import { run } from "./fixture";
it("keeps a bounded deep copy of playback state", () => {
  const r = createRecorder({ enabled: false });
  for (let i = 0; i < 22; i++)
    saveSnapshot(r, {
      run,
      index: i,
      speed: 2,
      point: "x",
      when: "fail",
      graph: false,
    });
  expect(snapshots.get(r)).toHaveLength(20);
  expect(snapshots.get(r)?.[0].run).not.toBe(run);
  expect(snapshots.get(r)?.[0].index).toBe(21);
  r.destroy();
});
