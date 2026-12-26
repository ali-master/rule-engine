import { it, expect } from "vitest";
import { frame } from "../src/studio/Machine";
import { run, rule } from "./fixture";
import { RuleEngine } from "@usex/rule-engine";
import { createRecorder } from "../src/runtime";
it("clamps the cursor and masks captured state", async () => {
  expect(frame([run], 9)).toBe(run);
  const r = createRecorder({
    recording: { captureInputs: true },
    captureState: () => ({ token: "secret" }),
  });
  try {
    await RuleEngine.evaluate(rule, { total: 5 });
    expect(r.getSnapshot().runs[0].application).toEqual({
      token: "[Redacted]",
    });
  } finally {
    r.destroy();
  }
});
