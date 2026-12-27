import { vi, it, expect } from "vitest";
import { run } from "./fixture";
import { createRecorder } from "../src/runtime";
it("expires rows during idle periods and disposes timers", () => {
  vi.useFakeTimers();
  const r = createRecorder({ recording: { maxAgeMs: 1000 } });
  try {
    r.append([{ ...run, at: Date.now() }]);
    expect(r.getSnapshot().runs).toHaveLength(1);
    vi.advanceTimersByTime(1100);
    expect(r.getSnapshot().runs).toHaveLength(0);
    expect(() => r.setRetention(-1, 5)).toThrow();
  } finally {
    r.destroy();
    vi.useRealTimers();
  }
});
