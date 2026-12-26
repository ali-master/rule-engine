// @vitest-environment node
import { vi, it, expect } from "vitest";
import { ruleFrame } from "../src/frame";
import { createRecorder } from "../src/runtime";
import { receiveRuns, publishRuns, frameChannel } from "../src/bridge";
import { RuleEngine, Operators } from "@usex/rule-engine";
it("builds a Vite DevTools entry and transfers recordings across a channel once", async () => {
  const plugins = ruleFrame();
  expect(plugins[1]).toHaveProperty("devtools.setup");
  const a = createRecorder();
  const b = createRecorder({ discovery: { automatic: false } });
  const { port1, port2 } = new MessageChannel();
  port1.start();
  port2.start();
  const stop = publishRuns(a, port1);
  const rule = {
    conditions: {
      and: [{ field: "x", operator: Operators.Equals, value: 1 }],
      result: { value: true },
    },
  };
  await RuleEngine.evaluate(rule, { x: 1 });
  const off = receiveRuns(b, port2);
  try {
    await vi.waitFor(() => expect(b.getSnapshot().runs.length).toBe(1));
    port2.postMessage(frameChannel);
    await RuleEngine.evaluate(rule, { x: 2 });
    await vi.waitFor(() =>
      expect(b.getSnapshot().runs.map((r) => r.trace.result.isPassed)).toEqual([
        true,
        false,
      ]),
    );
  } finally {
    stop();
    off();
    port1.close();
    port2.close();
    a.destroy();
    b.destroy();
  }
});
