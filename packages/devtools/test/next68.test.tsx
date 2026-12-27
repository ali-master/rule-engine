import { it, expect } from "vitest";
import { observeMetrics } from "../src/observe";
import { RuleEngine } from "@usex/rule-engine";
import { rule } from "./fixture";
it("drops payloads and bounds throughput without mutation APIs", async () => {
  const m = observeMetrics({ sampleRate: 1, maxPerMinute: 1 });
  try {
    for (let i = 0; i < 2; i++)
      await RuleEngine.evaluate(rule, { total: 200, secret: "private" });
    expect(m.snapshot()).toHaveLength(1);
    expect(Object.keys(m.snapshot()[0]).sort()).toEqual([
      "cache",
      "duration",
      "error",
      "mode",
    ]);
    expect(m).not.toHaveProperty("override");
  } finally {
    m.destroy();
  }
  expect(() => observeMetrics({ sampleRate: 2 })).toThrow();
});
