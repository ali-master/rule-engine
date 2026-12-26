import { it, expect } from "vitest";
import { createRecorder } from "../src/runtime";
import { RuleEngine } from "@usex/rule-engine";
import { rule } from "./fixture";
it("requires consent, overrides a result and restores immediately", async () => {
  const r = createRecorder();
  expect(() => r.override("ship", true)).toThrow();
  r.destroy();
  const o = createRecorder({ allowOverrides: true });
  try {
    o.register(rule, { id: "ship" });
    o.override("ship", true);
    expect((await RuleEngine.evaluate(rule, { total: 3 })).isPassed).toBe(true);
    expect(o.getSnapshot().runs[0].overridden).toBe(true);
    o.override("ship", undefined);
    expect((await RuleEngine.evaluate(rule, { total: 3 })).isPassed).toBe(
      false,
    );
  } finally {
    o.destroy();
  }
});
