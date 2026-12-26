import { vi, it, expect } from "vitest";
import { shadow } from "../src/studio/Shadow";
import { run } from "./fixture";
import { createRecorder } from "../src/runtime";
it("isolates shadow evaluation from live runs", async () => {
  const r = createRecorder({ recording: { captureInputs: true } });
  const fn = vi.fn();
  const off = shadow(r, run, run.rule, fn);
  try {
    r.append([run]);
    await vi.waitFor(() => expect(fn).toHaveBeenCalledOnce());
    expect(r.getSnapshot().runs).toHaveLength(1);
  } finally {
    off();
    r.destroy();
  }
});
